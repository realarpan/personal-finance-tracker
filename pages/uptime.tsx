import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, RefreshCw, Globe2, LockKeyhole, ShieldCheck } from "lucide-react";

type Monitor = {
  name: string;
  status: "up" | "down" | "paused" | "pending" | "unknown";
  statusLabel: string;
  uptime7d: string | null;
  uptime30d: string | null;
};
type StatusData = { configured: boolean; updatedAt: string | null; monitors: Monitor[]; error?: string };

function tone(status: Monitor["status"]) {
  return status === "up" ? "good" : status === "down" ? "bad" : "muted";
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
    if (!data?.configured || !data.monitors.length) return { title: "Status unavailable", detail: "Waiting for monitor data", tone: "muted" };
    if (data.monitors.some((m) => m.status === "down")) return { title: "Service disruption", detail: "We're detecting an issue with a monitored service.", tone: "bad" };
    if (data.monitors.every((m) => m.status === "up")) return { title: "All systems operational", detail: "FinTrack is running normally.", tone: "good" };
    return { title: "Checking services", detail: "Some monitors have not reported a healthy check yet.", tone: "muted" };
  }, [data]);

  const updated = lastRefresh ? lastRefresh.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <main className="ft-status-page ft-status-premium">
      <header className="ft-status-header">
        <nav className="ft-status-nav">
          <Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link>
          <div className="ft-status-navlinks"><Link href="/#features">Features</Link><Link href="/#faq">FAQs</Link><Link href="/uptime" className="active">Status</Link></div>
          <Link href="/auth" className="ft-status-account">Open app <ArrowUpRight size={14}/></Link>
        </nav>
      </header>

      <section className="ft-status-premium-main">
        <div className="ft-status-premium-heading">
          <div><span className="ft-status-eyebrow"><Activity size={13}/> FINTRACK SYSTEM STATUS</span><h1>Everything in <em>balance.</em></h1><p>A clear view of FinTrack service health.</p></div>
          <button className="ft-status-refresh-button" onClick={() => { setLoading(true); void loadStatus(); }} disabled={loading}><RefreshCw size={14} className={loading ? "ft-status-spinning" : ""}/> Refresh</button>
        </div>

        <section className={"ft-status-hero-card " + overall.tone}>
          <div className="ft-status-hero-orb"/>
          <div className="ft-status-hero-content">
            <div className={"ft-status-live-indicator " + overall.tone}><span/>{loading && !data ? "CHECKING" : overall.tone === "good" ? "LIVE STATUS" : overall.tone === "bad" ? "ATTENTION" : "STATUS CHECK"}</div>
            <h2>{loading && !data ? "Checking services…" : overall.title}</h2>
            <p>{data?.error ?? overall.detail}</p>
          </div>
          <div className="ft-status-hero-symbol"><Activity size={34}/></div>
          <div className="ft-status-hero-bottom"><span><i/> Auto-refresh every 60 seconds</span><span>Updated {updated}</span></div>
        </section>

        <div className="ft-status-list-heading"><div><span>MONITORING</span><h2>Services</h2></div><span className="ft-status-count">{data?.monitors?.length ?? 0} MONITORS</span></div>

        <section className="ft-status-monitor-list">
          {data?.monitors?.length ? data.monitors.map((monitor) => (
            <article className="ft-status-monitor-row" key={monitor.name}>
              <div className="ft-status-monitor-icon">{monitor.name.toLowerCase().includes("auth") || monitor.name.toLowerCase().includes("sign") ? <LockKeyhole size={17}/> : <Globe2 size={17}/>}</div>
              <div className="ft-status-monitor-name"><h3>{monitor.name}</h3><span>{monitor.uptime7d ? monitor.uptime7d + "% uptime · 7 days" : "Uptime history unavailable"}</span></div>
              <div className="ft-status-monitor-uptime"><span>30 DAY</span><strong>{monitor.uptime30d ? monitor.uptime30d + "%" : "—"}</strong></div>
              <div className={"ft-status-monitor-state " + tone(monitor.status)}><i/>{monitor.statusLabel}</div>
            </article>
          )) : (
            <div className="ft-status-monitor-empty"><Activity size={19}/><span>{loading ? "Connecting to monitors…" : data?.error ?? "Monitor data is not available yet."}</span></div>
          )}
        </section>

        <div className="ft-status-footnote"><ShieldCheck size={15}/><span>Live status supplied by UptimeRobot</span><span className="ft-status-footnote-sep">·</span><span>Last checked {updated}</span></div>
      </section>

      <footer className="ft-status-premium-footer"><Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link><span>Made with <b>♥</b> by Arpan.</span></footer>
    </main>
  );
}
