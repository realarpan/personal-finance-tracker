import type { NextApiRequest, NextApiResponse } from "next";

type MonitorStatus = "up" | "down" | "paused" | "pending" | "unknown";
type Point = { time: number; value: number };
type Incident = { time: number; duration: number; title: string; detail: string };
type PublicMonitor = {
  name: string;
  status: MonitorStatus;
  statusLabel: string;
  uptime7d: string | null;
  uptime30d: string | null;
  averageResponse: number | null;
  responseTimes: Point[];
  incidents: Incident[];
};
type StatusResponse = { configured: boolean; updatedAt: string | null; monitors: PublicMonitor[]; error?: string };

function normalizeStatus(value: unknown): { status: MonitorStatus; label: string } {
  switch (Number(value)) {
    case 2: return { status: "up", label: "Operational" };
    case 8: return { status: "down", label: "Seems down" };
    case 9: return { status: "down", label: "Down" };
    case 0: return { status: "paused", label: "Paused" };
    case 1: return { status: "pending", label: "Awaiting first check" };
    default: return { status: "unknown", label: "Unknown" };
  }
}

async function readMonitor(apiKey: string, name: string): Promise<PublicMonitor> {
  const body = new URLSearchParams({
    api_key: apiKey,
    format: "json",
    custom_uptime_ratios: "7-30",
    response_times: "1",
    response_times_average: "30",
    logs: "1",
    logs_limit: "8",
  });
  const response = await fetch("https://api.uptimerobot.com/v2/getMonitors", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Cache-Control": "no-cache" },
    body,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Monitoring provider request failed.");
  const data = await response.json();
  if (data?.stat !== "ok" || !Array.isArray(data?.monitors) || !data.monitors[0]) {
    throw new Error("Invalid monitor response.");
  }
  const monitor = data.monitors[0];
  const state = normalizeStatus(monitor.status);
  const ratios = typeof monitor.custom_uptime_ratio === "string"
    ? monitor.custom_uptime_ratio.split("-")
    : typeof monitor.customuptimeratio === "string" ? monitor.customuptimeratio.split("-") : [];
  const rawPoints = Array.isArray(monitor.response_times) ? monitor.response_times : Array.isArray(monitor.responsetime) ? monitor.responsetime : [];
  const responseTimes = rawPoints
    .map((point: any) => ({ time: Number(point.datetime), value: Number(point.value) }))
    .filter((point: Point) => Number.isFinite(point.time) && Number.isFinite(point.value) && point.value >= 0)
    .sort((a: Point, b: Point) => a.time - b.time)
    .slice(-48);
  const rawLogs = Array.isArray(monitor.logs) ? monitor.logs : Array.isArray(monitor.log) ? monitor.log : [];
  const incidents = rawLogs
    .filter((log: any) => Number(log.type) === 1)
    .map((log: any) => ({
      time: Number(log.datetime),
      duration: Number(log.duration) || 0,
      title: "Service interruption",
      detail: log.reason?.detail || log.reason?.code || "Monitor reported downtime",
    }))
    .filter((item: Incident) => Number.isFinite(item.time))
    .slice(0, 5);
  const avg = Number(monitor.average_response_time);
  return {
    name,
    status: state.status,
    statusLabel: state.label,
    uptime7d: ratios[0] ?? null,
    uptime30d: ratios[1] ?? null,
    averageResponse: Number.isFinite(avg) && avg > 0 ? avg : null,
    responseTimes,
    incidents,
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<StatusResponse | { error: string }>) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const siteKey = process.env.UPTIMEROBOT_SITE_API_KEY;
  const authKey = process.env.UPTIMEROBOT_AUTH_API_KEY;
  if (!siteKey || !authKey) {
    return res.status(503).json({ configured: false, updatedAt: null, monitors: [], error: "Monitoring credentials are not configured." });
  }
  try {
    const [site, auth] = await Promise.all([
      readMonitor(siteKey, "FinTrack website"),
      readMonitor(authKey, "Sign-in & authentication"),
    ]);
    return res.status(200).json({ configured: true, updatedAt: new Date().toISOString(), monitors: [site, auth] });
  } catch {
    return res.status(502).json({ configured: true, updatedAt: new Date().toISOString(), monitors: [], error: "Live monitoring data is temporarily unavailable." });
  }
}
