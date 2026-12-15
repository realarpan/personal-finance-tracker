import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, RefreshCw, Globe2, LockKeyhole, ShieldCheck, AlertCircle, CheckCircle2, Clock3 } from "lucide-react";

type Point = { time: number; value: number };
type Incident = { time: number; duration: number; title: string; detail: string };
type Monitor = {
  name: string;
  status: "up" | "down" | "paused" | "pending" | "unknown";
  statusLabel: string;
  uptime7d: string | null;
  uptime30d: string | null;
  averageResponse: number | null;
  responseTimes: Point[];
  incidents: Incident[];
};
type StatusData = { configured: boolean; updatedAt: string | null; monitors: Monitor[]; error?: string };

function tone(status: Monitor["status"]) {
  return status === "up" ? "good" : status === "down" ? "bad" : "muted";
}
function formatTime(unix: number) {
  return new Date(unix * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function ResponseChart({ points }: { points: Point[] }) {
  const valid = points.filter((p) => Number.isFinite(p.value));
  if (valid.length < 2) return <div className="ft-status-chart-empty">Response-time history will appear as checks are collected.</div>;
  const values = valid.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const coords = valid.map((p, i) => {
    const x = 8 + (i / (valid.length - 1)) * 484;
    const y = 104 - ((p.value - min) / span) * 82;
    return [x, y] as const;
  });
  const line = coords.map(([x, y]) => x + "," + y).join(" ");
  const area = "8,112 " + line + " 492,112";
  return (
    <div className="ft-status-chart-wrap">
      <svg className="ft-status-chart" viewBox="0 0 500 120" preserveAspectRatio="none" role="img" aria-label="Response time history over the last 24 hours">
        <defs><linearGradient id="ftStatusArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#91d5a1" stopOpacity=".28"/><stop offset="100%" stopColor="#91d5a1" stopOpacity="0"/></linearGradient></defs>
        <path d={"M " + area.replaceAll(" ", " L ") + " Z"} fill="url(#ftStatusArea)"/>
        {[28, 56, 84, 112].map((y) => <line key={y} x1="0" x2="500" y1={y} y2={y} stroke="rgba(255,255,255,.07)" strokeDasharray="3 5"/>)}
        <polyline points={line} fill="none" stroke="#91d5a1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        {coords.length > 0 && <circle cx={coords[coords.length - 1][0]} cy={coords[coords.length - 1][1]} r="3.5" fill="#b7e8c0" stroke="#284a32" strokeWidth="2"/>}
      </svg>
      <div className="ft-status-chart-axis"><span>24 hours ago</span><span>Now</span></div>
    </div>
  );
}

export default function Uptime() {
  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  async function loadStatus() {
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      const result = await response.json();
      setData(result);
      setLastRefresh(new Date());
    } catch {
      setData({ configured: false, updatedAt: null, monitors: [], error: "Status service is temporarily unreachable." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
    const timer = window.setInterval(() => void loadStatus(), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const overall = useMemo(() => {
    if (!data?.configured || !data.monitors.length) return { title: "Status unavailable", detail: "Waiting for live monitor data", tone: "muted" };
    if (data.monitors.some((m) => m.status === "down")) return { title: "Service disruption detected", detail: "A monitored FinTrack service needs attention.", tone: "bad" };
    if (data.monitors.every((m) => m.status === "up")) return { title: "All systems operational", detail: "FinTrack is running smoothly.", tone: "good" };
    return { title: "Some checks need attention", detail: "One or more monitors have not reported a healthy check.", tone: "muted" };
  }, [data]);

  const incidents = data?.monitors.flatMap((monitor) => monitor.incidents.map((incident) => ({ ...incident, monitor: monitor.name }))) ?? [];
  const updated = lastRefresh ? lastRefresh.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
  const avgValues = data?.monitors.map((m) => m.averageResponse).filter((v): v is number => v !== null) ?? [];
  const avgResponse = avgValues.length ? Math.round(avgValues.reduce((a, b) => a + b, 0) / avgValues.length) : null;

  return (
    <main className="ft-status-page ft-status-premium ft-status-dashboard">
      <header className="ft-status-header">
        <nav className="ft-status-nav">
          <Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link>
          <div className="ft-status-navlinks"><Link href="/#features">Features</Link><Link href="/#faq">FAQs</Link><Link href="/uptime" className="active">Status</Link></div>
          <Link href="/auth" className="ft-status-account">Open app <ArrowUpRight size={14}/></Link>
        </nav>
      </header>

      <section className="ft-status-premium-main ft-status-dashboard-main">
        <section className={"ft-status-overview-card " + overall.tone}>
          <div className="ft-status-overview-glow"/>
          <span className={"ft-status-overview-kicker " + overall.tone}><i/>{loading && !data ? "CHECKING LIVE SERVICES" : "FINTRACK SERVICE STATUS"}</span>
          <h1>{loading && !data ? "Checking your services…" : overall.title}</h1>
          <p>{data?.error ?? overall.detail}</p>
          <div className="ft-status-overview-status"><span className="ft-status-overview-status-icon">{overall.tone === "good" ? <CheckCircle2 size={17}/> : overall.tone === "bad" ? <AlertCircle size={17}/> : <Activity size={17}/>}</span><div><strong>{overall.title}</strong><small>{data?.monitors.length ?? 0} monitored services · Updated {updated}</small></div><button onClick={() => { setLoading(true); void loadStatus(); }} disabled={loading} aria-label="Refresh status"><RefreshCw size={15} className={loading ? "ft-status-spinning" : ""}/></button></div>
        </section>
<section className="ft-status-services-section">
          <div className="ft-status-section-title"><h2>Monitored services</h2><span>{data?.monitors.length ?? 0} SERVICES</span></div>
          <div className="ft-status-service-grid">
            {data?.monitors.length ? data.monitors.map((monitor) => (
              <article className="ft-status-service-card" key={monitor.name}>
                <div className="ft-status-service-top"><span className="ft-status-service-icon">{monitor.name.toLowerCase().includes("auth") || monitor.name.toLowerCase().includes("sign") ? <LockKeyhole size={17}/> : <Globe2 size={17}/>}</span><span className={"ft-status-service-state " + tone(monitor.status)}><i/>{monitor.statusLabel}</span></div>
                <h3>{monitor.name}</h3>
                <div className="ft-status-service-stats"><div><small>7 DAY UPTIME</small><strong>{monitor.uptime7d ? monitor.uptime7d + "%" : "—"}</strong></div><div><small>30 DAY UPTIME</small><strong>{monitor.uptime30d ? monitor.uptime30d + "%" : "—"}</strong></div><div><small>AVG. RESPONSE</small><strong>{monitor.averageResponse ? monitor.averageResponse + " ms" : "—"}</strong></div></div>
                <div className="ft-status-uptime-track"><span style={{ width: Math.max(0, Math.min(100, Number(monitor.uptime7d) || 0)) + "%" }}/></div>
              </article>
            )) : <div className="ft-status-monitor-empty"><Activity size={19}/><span>{loading ? "Connecting to monitors…" : data?.error ?? "Monitor data is not available yet."}</span></div>}
          </div>
        </section>
<section className="ft-status-performance">
          <div className="ft-status-section-title"><div><h2>Performance</h2><p>Response time · Last 24 hours</p></div><span><Clock3 size={12}/> LIVE DATA</span></div>
          <div className="ft-status-performance-grid">
            {(data?.monitors ?? []).map((monitor) => (
              <article className="ft-status-performance-card" key={monitor.name}>
                <div className="ft-status-performance-card-head"><div><span>{monitor.name}</span><small>Response time</small></div><strong>{monitor.averageResponse ? monitor.averageResponse + " ms" : "—"}</strong></div>
                <ResponseChart points={monitor.responseTimes}/>
              </article>
            ))}
            {!data?.monitors.length && <div className="ft-status-chart-empty">Performance history will appear when live monitor data is available.</div>}
          </div>
        </section>
<section className="ft-status-incidents">
          <div className="ft-status-section-title"><h2>Active incidents</h2><span>{incidents.length ? incidents.length + " RECENT" : "CLEAR"}</span></div>
          {incidents.length ? incidents.slice(0, 4).map((incident, index) => (
            <article className="ft-status-incident-row" key={incident.monitor + incident.time + index}>
              <AlertCircle size={17}/><div><strong>{incident.title} · {incident.monitor}</strong><span>{incident.detail} · {formatTime(incident.time)}</span></div>
            </article>
          )) : (
            <div className="ft-status-no-incidents"><CheckCircle2 size={18}/><div><strong>{data?.configured ? "No active incidents" : "Incident data unavailable"}</strong><span>{data?.configured ? "No downtime events are currently reported by the monitors." : data?.error ?? "Waiting for monitor connection."}</span></div></div>
          )}
        </section>

        __BLOCK_<section className="ft-status-incidents">__

        __BLOCK_<section className="ft-status-services-section">__

        __BLOCK_<section className="ft-status-performance">__

        <div className="ft-status-data-note"><ShieldCheck size={14}/><span>Live monitoring by UptimeRobot</span><span>·</span><span>Auto-refreshes every minute</span><span className="ft-status-data-refresh">Last checked {updated}</span></div>
      </section>

      <footer className="ft-status-premium-footer"><Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link><span>Made with <b>♥</b> by Arpan.</span></footer>
    </main>
  );
}
