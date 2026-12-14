import Link from "next/link";
import { Activity, ArrowLeft, ArrowUpRight, CheckCircle2, CircleHelp, Clock3, LockKeyhole, ReceiptText, WalletCards, Target, ShieldCheck, BellRing } from "lucide-react";

const services = [
  { name: "FinTrack application", detail: "Dashboard and account experience", icon: Activity },
  { name: "Sign-in & authentication", detail: "Secure account access", icon: LockKeyhole },
  { name: "Transactions", detail: "Income and expense records", icon: ReceiptText },
  { name: "Budgets & savings goals", detail: "Planning tools and progress", icon: Target },
];

export default function Uptime() {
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
            <p>Updates about FinTrack availability, maintenance, and service monitoring.</p>
          </div>
          <Link href="/#faq" className="ft-status-help"><CircleHelp size={16}/> Help & FAQs</Link>
        </div>

        <section className="ft-status-overview">
          <div className="ft-status-overview-top">
            <div className="ft-status-pulse"><Activity size={19}/></div>
            <div className="ft-status-overview-copy">
              <span className="ft-status-label">CURRENT MONITORING</span>
              <h2>Live monitoring is not connected yet</h2>
              <p>FinTrack is not currently publishing automated health checks. We’ll show verified availability here once monitoring is configured.</p>
            </div>
            <span className="ft-status-pill"><span/> Monitoring pending</span>
          </div>
          <div className="ft-status-history">
            <div className="ft-status-history-line"><span/></div>
            <div className="ft-status-history-meta"><span>Availability history</span><span>Not available yet</span></div>
          </div>
        </section>

        <div className="ft-status-section-head">
          <div><span className="ft-status-kicker">SERVICE DIRECTORY</span><h2>What makes up FinTrack</h2></div>
          <p>These are the core areas of the product. They are listed for transparency, not as live-tested checks.</p>
        </div>

        <div className="ft-status-services">
          {services.map((service) => {
            const Icon = service.icon;
            return <article className="ft-status-service" key={service.name}>
              <div className="ft-status-service-icon"><Icon size={18}/></div>
              <div className="ft-status-service-copy"><h3>{service.name}</h3><p>{service.detail}</p></div>
              <span className="ft-status-untracked"><span/> Not monitored</span>
            </article>;
          })}
        </div>

        <section className="ft-status-transparency">
          <div className="ft-status-transparency-icon"><ShieldCheck size={19}/></div>
          <div><h3>Honest by design</h3><p>No invented uptime percentages, incident counts, or “all systems operational” claims. This page will only display metrics backed by real monitoring data.</p></div>
        </section>

        <div className="ft-status-bottom-cta">
          <div><span className="ft-status-kicker">NEED TO GET SOMETHING DONE?</span><h2>Back to your finances.</h2><p>Open your private FinTrack workspace.</p></div>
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
