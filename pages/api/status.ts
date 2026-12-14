import type { NextApiRequest, NextApiResponse } from "next";

type MonitorStatus = "up" | "down" | "paused" | "pending" | "unknown";
type PublicMonitor = {
  name: string;
  status: MonitorStatus;
  statusLabel: string;
  uptime7d: string | null;
  uptime30d: string | null;
};
type StatusResponse = {
  configured: boolean;
  updatedAt: string | null;
  monitors: PublicMonitor[];
  error?: string;
};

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
  });

  const response = await fetch("https://api.uptimerobot.com/v2/getMonitors", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cache-Control": "no-cache",
    },
    body,
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error("The monitoring provider could not be reached.");
  const data = await response.json();
  if (data?.stat !== "ok" || !Array.isArray(data?.monitors) || !data.monitors[0]) {
    throw new Error("A monitor returned an invalid response. Check its API key configuration.");
  }

  const monitor = data.monitors[0];
  const state = normalizeStatus(monitor.status);
  const ratios = typeof monitor.customuptimeratio === "string"
    ? monitor.customuptimeratio.split("-")
    : [];

  return {
    name,
    status: state.status,
    statusLabel: state.label,
    uptime7d: ratios[0] ?? null,
    uptime30d: ratios[1] ?? null,
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<StatusResponse | { error: string }>
) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const siteKey = process.env.UPTIMEROBOT_SITE_API_KEY;
  const authKey = process.env.UPTIMEROBOT_AUTH_API_KEY;

  if (!siteKey || !authKey) {
    return res.status(503).json({
      configured: false,
      updatedAt: null,
      monitors: [],
      error: "Monitoring credentials have not been configured yet.",
    });
  }

  try {
    const [site, auth] = await Promise.all([
      readMonitor(siteKey, "FinTrack website"),
      readMonitor(authKey, "Sign-in & authentication"),
    ]);

    return res.status(200).json({
      configured: true,
      updatedAt: new Date().toISOString(),
      monitors: [site, auth],
    });
  } catch {
    return res.status(502).json({
      configured: true,
      updatedAt: new Date().toISOString(),
      monitors: [],
      error: "Live monitoring data is temporarily unavailable. Please try again shortly.",
    });
  }
}
