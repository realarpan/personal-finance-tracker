import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, CircleHelp, LockKeyhole, ReceiptText, Target, ShieldCheck, RefreshCw, Globe2, WalletCards } from "lucide-react";

type Monitor = {
  name: string;
  status: "up" | "down" | "paused" | "pending" | "unknown";
  statusLabel: string;
  uptime7d: string | null;
  uptime30d: string | null;
};
type StatusData = {
  configured: boolean;
  updatedAt: string | null;
  monitors: Monitor[];
  error?: string;
};

const serviceRows = [
  { name: "Transactions", detail: "Income and expense records", icon: ReceiptText },
  { name: "Budgets", detail: "Monthly spending plans", icon: WalletCards },
  { name: "Savings goals", detail: "Progress towards your targets", icon: Target },
];

function statusTone(status: Monitor["status"]) {
  if (status === "up") return "good";
  if (status === "down") return "bad";
  return "muted";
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
      setData({
        configured: false,
        updatedAt: null,
        monitors: [],
        error: "Couldn't reach the status service. Please try again.",
      });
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
    if (!data?.configured || !data.monitors.length) return { label: "Monitoring unavailable", tone: "muted" };
    if (data.monitors.some((item) => item.status === "down")) return { label: "Service disruption detected", tone: "bad" };
    if (data.monitors.every((item) => item.status === "up")) return { label: "All monitored services operational", tone: "good" };
    return { label: "Some checks need attention", tone: "muted" };
  }, [data]);

  const refreshedLabel = lastRefresh
    ? lastRefresh.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "Not yet";

  return (
    <main className="ft-status-page">
      <header className="ft-status-header">
        <nav className="ft-status-nav">
          <Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link>
          <div className="ft-status-navlinks">
            <Link href="/#features">Features</Link>
            <Link href="/#faq">FAQs</Link>
            <Link href="/uptime" aria-current="page" className="active">Status</Link>
          </div>
          <Link href="/auth" className="ft-status-account">Sign in <ArrowUpRight size={15}/></Link>
        </nav>
      </header>

      <section className="ft-status-main">
        <div className="ft-status-heading">
          <div>
            <div className="ft-status-eyebrow"><Activity size={14}/> FINTRACK SERVICE STATUS</div>
            <h1>Service <em>health.</em></h1>
            <p>Live availability updates for FinTrack, powered by independent monitoring.</p>
          </div>
          <div className="ft-status-refresh">
            <span>LAST REFRESHED · {refreshedLabel}</span>
            <button onClick={() => { setLoading(true); void loadStatus(); }} disabled={loading} aria-label="Refresh status"><RefreshCw size={15} className={loading ? "ft-status-spinning" : ""}/> Refresh</button>
          </div>
        </div>

        <section className="ft-status-overview">
          <div className="ft-status-overview-top">
            <div className="ft-status-pulse"><Activity size={19}/></div>
            <div className="ft-status-overview-copy">
              <span className="ft-status-label">CURRENT SERVICE STATE</span>
              <h2>{loading && !data ? "Checking FinTrack services…" : overall.label}</h2>
              <p>{data?.error ?? (data?.configured ? "Status is retrieved directly from UptimeRobot. Checks refresh automatically every minute." : "Live monitoring is waiting for its private API credentials to be added in Vercel.")}</p>
            </div>
            <span className={"ft-status-pill " + overall.tone}><span/>{loading && !data ? "Checking" : overall.label}</span>
          </div>
          <div className="ft-status-history">
            <div className="ft-status-history-line"><span className={overall.tone}/></div>
            <div className="ft-status-history-meta"><span>Live monitor connection</span><span>{data?.configured ? "Connected to UptimeRobot" : "Waiting for configuration"}</span></div>
          </div>
        </section>

        <div className="ft-status-section-head">
          <div><span className="ft-status-kicker">MONITORED ENDPOINTS</span><h2>Live service checks</h2></div>
          <p>Each status below comes from its own monitor-specific, read-only API key.</p>
        </div>

        <div className="ft-status-services">
          {data?.monitors?.length ? data.monitors.map((monitor) => (
            <article className="ft-status-service" key={monitor.name}>
              <div className="ft-status-service-icon">{monitor.name.includes("Sign-in") ? <LockKeyhole size={18}/> : <Globe2 size={18}/>}</div>
              <div className="ft-status-service-copy"><h3>{monitor.name}</h3><p>{monitor.uptime7d ? monitor.uptime7d + "% uptime over 7 days" : "Uptime history not returned" }{monitor.uptime30d ? " · " + monitor.uptime30d + "% over 30 days" : ""}</p></div>
              <span className={"ft-status-untracked " + statusTone(monitor.status)}><span/>{monitor.statusLabel}</span>
            </article>
          )) : (
            <div className="ft-status-empty">
              <div className="ft-status-service-icon"><Activity size={18}/></div>
              <div><h3>{loading ? "Connecting to monitors" : "No live monitor data yet"}</h3><p>{data?.error ?? "Add both private API keys to Vercel to start displaying verified status."}</p></div>
            </div>
          )}
        </div>

        <div className="ft-status-section-head ft-status-subhead">
          <div><span className="ft-status-kicker">PRODUCT AREAS</span><h2>Inside FinTrack</h2></div>
          <p>These features are part of the product and are not individually monitored by the current setup.</p>
        </div>
        <div className="ft-status-services ft-status-product-services">
          {serviceRows.map((service) => {
            const Icon = service.icon;
            return <article className="ft-status-service" key={service.name}><div className="ft-status-service-icon"><Icon size={18}/></div><div className="ft-status-service-copy"><h3>{service.name}</h3><p>{service.detail}</p></div><span className="ft-status-untracked"><span/> Not monitored</span></article>;
          })}
        </div>

        <section className="ft-status-transparency">
          <div className="ft-status-transparency-icon"><ShieldCheck size={19}/></div>
          <div><h3>Honest by design</h3><p>Uptime percentages and service states are shown only when returned by UptimeRobot. If a monitor can't be reached, FinTrack will say so instead of guessing.</p></div>
        </section>

        <div className="ft-status-bottom-cta">
          <div><span className="ft-status-kicker">YOUR FINANCES, IN FOCUS</span><h2>Back to your finances.</h2><p>Open your private FinTrack workspace.</p></div>
          <Link href="/auth" className="ft-status-primary">Open FinTrack <ArrowUpRight size={16}/></Link>
        </div>
      </section>

      <footer className="ft-status-footer">
        <Link href="/" className="ft-status-brand"><span className="ft-status-mark">F</span><span>FinTrack<span className="ft-status-dot">.</span></span></Link>
        <span>© {new Date().getFullYear()} FINTRACK</span>
        <span>Made with <b>♥</b> by Arpan.</span>
      </footer>
    </main>
  );
}
