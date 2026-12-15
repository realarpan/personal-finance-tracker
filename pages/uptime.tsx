import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, RefreshCw, Globe2, LockKeyhole, ShieldCheck, AlertCircle, CheckCircle2, Clock3, Zap, Gauge, TrendingUp, CalendarClock } from "lucide-react";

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
function formatAxisTime(unix: number) {
  return new Date(unix * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function ResponseChart({ points, id }: { points: Point[]; id: string }) {
  const [hovered, setHovered] = useState<{ index: number; x: number; y: number } | null>(null);
  const valid = points.filter((p) => Number.isFinite(p.value) && p.value >= 0).sort((a, b) => a.time - b.time);
  if (valid.length < 2) return <div className="ft-status-chart-empty"><Activity size={19}/><span>Response history is building. New measurements will appear here as checks arrive.</span></div>;
  const values = valid.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  const latest = valid[valid.length - 1];
  const floor = Math.max(0, Math.floor(min / 50) * 50);
  const ceiling = Math.max(floor + 100, Math.ceil(max / 50) * 50);
  const range = ceiling - floor;
  const coords = valid.map((p, i) => ({
    x: 58 + (i / (valid.length - 1)) * 906,
    y: 20 + (1 - (p.value - floor) / range) * 150,
    point: p,
  }));
  const line = coords.map((p, i) => (i === 0 ? "M" : "L") + " " + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ");
  const area = line + " L " + coords[coords.length - 1].x.toFixed(1) + " 180 L " + coords[0].x.toFixed(1) + " 180 Z";
  const gradientId = "latency-fill-" + id.replace(/[^a-z0-9]/gi, "");
  const last = coords[coords.length - 1];
  return (
    <div className="ft-status-chart-wrap">
      <div className="ft-status-chart-legend"><span><i/> Response time</span><span>Latest sample · {formatTime(latest.time)}</span></div>
      <div className="ft-status-chart-interactive" onMouseLeave={() => setHovered(null)}>
      <svg className="ft-status-chart" viewBox="0 0 1000 220" preserveAspectRatio="none" role="img" aria-label={"Interactive response time chart for " + id + " over the last 24 hours"} onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const viewX = ((event.clientX - rect.left) / rect.width) * 1000;
        let nearest = 0;
        let distance = Infinity;
        coords.forEach((point, index) => { const next = Math.abs(point.x - viewX); if (next < distance) { distance = next; nearest = index; } });
        const point = coords[nearest];
        setHovered({ index: nearest, x: (point.x / 1000) * 100, y: (point.y / 220) * 100 });
      }}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#91d5a1" stopOpacity=".34"/><stop offset="72%" stopColor="#69bd82" stopOpacity=".08"/><stop offset="100%" stopColor="#69bd82" stopOpacity="0"/></linearGradient>
          <filter id={gradientId + "-glow"} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        {[0,1,2,3].map((i) => {
          const y = 20 + i * 50;
          const value = Math.round(ceiling - (range / 3) * i);
          return <g key={i}><line x1="58" x2="970" y1={y} y2={y} stroke="rgba(226,239,228,.10)" strokeDasharray="4 8"/><text x="42" y={y + 4} textAnchor="end" fill="#78877d" fontSize="12">{value}</text></g>;
        })}
        <path d={area} fill={"url(#" + gradientId + ")"} />
        <path d={line} fill="none" stroke="#8ed69e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter={"url(#" + gradientId + "-glow)"}/>
        {hovered && <line x1={coords[hovered.index].x} x2={coords[hovered.index].x} y1="12" y2="182" stroke="rgba(190,235,196,.65)" strokeDasharray="4 5"/>}
        {coords.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={hovered?.index === i ? 7 : i === coords.length - 1 ? 5 : 2.1} fill={hovered?.index === i ? "#effff0" : i === coords.length - 1 ? "#d4f5d8" : "#8ed69e"} opacity={hovered?.index === i || i === coords.length - 1 ? 1 : .48}><title>{formatTime(p.point.time)} · {Math.round(p.point.value)} ms</title></circle>)}
        <text x="58" y="207" fill="#78877d" fontSize="12">{formatAxisTime(valid[0].time)}</text>
        <text x="514" y="207" fill="#78877d" fontSize="12" textAnchor="middle">{formatAxisTime(valid[Math.floor(valid.length / 2)].time)}</text>
        <text x="970" y="207" fill="#a8b7ac" fontSize="12" textAnchor="end">Latest</text>
      </svg>
      {hovered && <div className="ft-status-chart-tooltip" style={{ left: Math.min(82, Math.max(4, hovered.x)) + "%", top: Math.max(2, hovered.y - 5) + "%" }}><strong>{Math.round(valid[hovered.index].value)} ms</strong><span>{formatTime(valid[hovered.index].time)}</span></div>}
      </div>
      <div className="ft-status-chart-summary">
        <div><small>LOWEST</small><strong>{Math.round(min)} <em>ms</em></strong></div>
        <div><small>AVERAGE SAMPLE</small><strong>{avg} <em>ms</em></strong></div>
        <div><small>HIGHEST</small><strong>{Math.round(max)} <em>ms</em></strong></div>
      </div>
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
      if (!response.ok) throw new Error(result?.error || "Status service is temporarily unreachable.");
      setData(result);
      setLastRefresh(new Date());
    } catch (error) {
      setData({ configured: false, updatedAt: null, monitors: [], error: error instanceof Error ? error.message : "Status service is temporarily unreachable." });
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
    if (!data?.configured || !data.monitors.length) return { title: "Monitoring data unavailable", detail: "Live service checks are temporarily unavailable.", tone: "muted" };
    if (data.monitors.some((m) => m.status === "down")) return { title: "Service disruption detected", detail: "A monitored FinTrack service needs attention.", tone: "bad" };
    if (data.monitors.every((m) => m.status === "up")) return { title: "All systems operational", detail: "All monitored FinTrack services are responding normally.", tone: "good" };
    return { title: "Some checks need attention", detail: "One or more monitors have not reported a healthy check.", tone: "muted" };
  }, [data]);

  const incidents = data?.monitors.flatMap((monitor) => monitor.incidents.map((incident) => ({ ...incident, monitor: monitor.name }))) ?? [];
  const updated = lastRefresh ? lastRefresh.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
  const avgValues = data?.monitors.map((m) => m.averageResponse).filter((v): v is number => v !== null) ?? [];
  const avgResponse = avgValues.length ? Math.round(avgValues.reduce((a, b) => a + b, 0) / avgValues.length) : null;
  const healthyCount = data?.monitors.filter((m) => m.status === "up").length ?? 0;

  return (
    <main className="ft-status-page ft-status-premium ft-status-dashboard ft-status-next">
      <header className="ft-status-header">
        <nav className="ft-status-nav">
          <Link href="/" className="ft-status-brand" aria-label="FinTrack home"><span className="ft-status-wordmark">FinTrack<span className="ft-status-dot">.</span></span></Link>
          <div className="ft-status-navlinks"><Link href="/#features">Features</Link><Link href="/#faq">FAQs</Link><Link href="/uptime" className="active">Status</Link></div>
          <Link href="/auth" className="ft-status-account">Open app <ArrowUpRight size={15}/></Link>
        </nav>
      </header>

      <section className="ft-status-premium-main ft-status-dashboard-main">
        <div className="ft-status-page-intro">
          <div><span className="ft-status-overline"><i/> FINTRACK SYSTEMS</span><h1>System status</h1><p>A live look at the services that keep your finances in sync.</p></div>
          <button className="ft-status-refresh" onClick={() => { setLoading(true); void loadStatus(); }} disabled={loading}><RefreshCw size={15} className={loading ? "ft-status-spinning" : ""}/><span>{loading ? "Refreshing" : "Refresh"}</span></button>
        </div>

        <section className={"ft-status-overview-card " + overall.tone}>
          <div className="ft-status-overview-glow"/>
          <div className="ft-status-overview-copy"><span className={"ft-status-overview-kicker " + overall.tone}><i/>{loading && !data ? "CHECKING LIVE SERVICES" : "CURRENT SYSTEM STATUS"}</span><h2>{loading && !data ? "Checking your services…" : overall.title}</h2><p>{data?.error ?? overall.detail}</p></div>
          <div className="ft-status-overview-metrics">
            <div><span>HEALTHY SERVICES</span><strong>{data?.monitors.length ? `${healthyCount} / ${data.monitors.length}` : "—"}</strong></div>
            <div><span>AVG. RESPONSE</span><strong>{avgResponse !== null ? `${avgResponse} ms` : "—"}</strong></div>
            <div className="ft-status-overview-updated"><span><Clock3 size={13}/> LAST CHECK</span><strong>{updated}</strong></div>
          </div>
        </section>

        <section className="ft-status-services-section">
          <div className="ft-status-section-title"><div><span className="ft-status-section-kicker">SERVICE HEALTH</span><h2>Monitored services</h2></div><span className="ft-status-section-count">{data?.monitors.length ?? 0} MONITORS</span></div>
          <div className="ft-status-service-grid">
            {data?.monitors.length ? data.monitors.map((monitor) => (
              <article className="ft-status-service-card" key={monitor.name}>
                <div className="ft-status-service-top"><span className="ft-status-service-icon">{monitor.name.toLowerCase().includes("auth") || monitor.name.toLowerCase().includes("sign") ? <LockKeyhole size={20}/> : <Globe2 size={20}/>}</span><span className={"ft-status-service-state " + tone(monitor.status)}><i/>{monitor.statusLabel}</span></div>
                <h3>{monitor.name}</h3>
                <div className="ft-status-service-stats"><div><small>7 DAY UPTIME</small><strong>{monitor.uptime7d ? monitor.uptime7d + "%" : "—"}</strong></div><div><small>30 DAY UPTIME</small><strong>{monitor.uptime30d ? monitor.uptime30d + "%" : "—"}</strong></div></div>
                <div className="ft-status-service-bottom"><span>Availability</span><strong>{monitor.uptime7d ? `${monitor.uptime7d}%` : "No history"}</strong></div>
                <div className="ft-status-uptime-track"><span style={{ width: Math.max(0, Math.min(100, Number(monitor.uptime7d) || 0)) + "%" }}/></div>
                <div className="ft-status-service-latency"><Zap size={14}/><span>Average response</span><strong>{monitor.averageResponse !== null ? `${monitor.averageResponse} ms` : "—"}</strong></div>
              </article>
            )) : <div className="ft-status-monitor-empty"><Activity size={20}/><span>{loading ? "Connecting to monitors…" : data?.error ?? "Monitor data is not available yet."}</span></div>}
          </div>
        </section>

        <section className="ft-status-performance">
          <div className="ft-status-section-title ft-status-performance-heading"><div><span className="ft-status-section-kicker">LIVE TELEMETRY</span><h2>Performance</h2><p>Response-time measurements across the last 24 hours.</p></div><span className="ft-status-live-tag"><i/> AUTO-UPDATED</span></div>
          <div className="ft-status-performance-grid">
            {(data?.monitors ?? []).map((monitor, index) => (
              <article className="ft-status-performance-card" key={monitor.name}>
                <div className="ft-status-performance-card-head"><div><span className="ft-status-performance-index">0{index + 1}</span><div><strong>{monitor.name}</strong><small>Response time · 24 hours</small></div></div><div className="ft-status-performance-current"><small>CURRENT AVG.</small><strong>{monitor.averageResponse !== null ? `${monitor.averageResponse} ms` : "—"}</strong></div></div>
                <ResponseChart points={monitor.responseTimes} id={monitor.name}/>
              </article>
            ))}
            {!data?.monitors.length && <div className="ft-status-chart-empty"><Activity size={20}/><span>{loading ? "Loading performance history…" : data?.error ?? "Performance history will appear when live monitor data is available."}</span></div>}
          </div>
        </section>

        <section className="ft-status-incidents">
          <div className="ft-status-section-title"><div><span className="ft-status-section-kicker">SERVICE EVENTS</span><h2>Recent incidents</h2></div><span className="ft-status-section-count">{incidents.length ? incidents.length + " EVENTS" : "NO EVENTS"}</span></div>
          {incidents.length ? incidents.slice(0, 5).map((incident, index) => (
            <article className="ft-status-incident-row" key={incident.monitor + incident.time + index}>
              <span className="ft-status-incident-icon"><AlertCircle size={18}/></span><div><strong>{incident.title} · {incident.monitor}</strong><span>{incident.detail}</span></div><time>{formatTime(incident.time)}</time>
            </article>
          )) : (
            <div className="ft-status-no-incidents"><span className="ft-status-incident-icon good"><CheckCircle2 size={18}/></span><div><strong>{data?.configured ? "No recent incidents reported" : "Incident data unavailable"}</strong><span>{data?.configured ? "No downtime events are currently reported by the monitors." : data?.error ?? "Waiting for monitor connection."}</span></div></div>
          )}
        </section>

        <div className="ft-status-data-note"><ShieldCheck size={15}/><span>Monitoring provided by UptimeRobot</span><span className="ft-status-note-separator">·</span><span>Refreshes automatically every 60 seconds</span><span className="ft-status-data-refresh">Last updated {updated}</span></div>
      </section>

      <footer className="ft-status-premium-footer"><Link href="/" className="ft-status-brand"><span className="ft-status-wordmark">FinTrack<span className="ft-status-dot">.</span></span></Link><span>Made with <b>♥</b> by Arpan.</span></footer>
    </main>
  );
}
