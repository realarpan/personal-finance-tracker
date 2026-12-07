"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, CalendarDays, Check,
  ChevronDown, CircleHelp, Command, CreditCard, Download, FileUp, Filter, Gauge,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck,
  Sparkles, Target, TrendingDown, TrendingUp, Wallet, X, Zap
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Tx = { id: string; amount: number; type: "income" | "expense"; category: string; note: string; payment_method: string; occurred_on: string };
type Budget = { id: string; category: string; monthly_limit: number; month_start: string };
type Goal = { id: string; name: string; target_amount: number; current_amount: number; target_date: string | null; color: string };
type Profile = { display_name: string | null; currency: string };

const categories = ["Food & Dining", "Transport", "Shopping", "Bills & Utilities", "Health", "Entertainment", "Education", "Salary", "Freelance", "Other"];
const money = (n: number, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n || 0);
const dateLabel = (value: string) => new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const monthKey = () => new Date().toISOString().slice(0, 7) + "-01";

function Sparkline({ values, positive = true }: { values: number[]; positive?: boolean }) {
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const points = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${36 - ((v - min) / Math.max(max - min, 1)) * 30}`).join(" ");
  return <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="sparkline"><polyline points={points} fill="none" stroke={positive ? "#8b9cff" : "#f39a9a"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function LoginScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const db = supabase();
      const result = mode === "signin"
        ? await db.auth.signInWithPassword({ email, password })
        : await db.auth.signUp({ email, password, options: { data: { name } } });
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) setMessage("Account created. Check your email to confirm, then sign in.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  return <main className="auth-shell">
    <div className="auth-glow" />
    <div className="auth-brand"><div className="brand-mark"><Wallet size={19} /></div><span>moneta</span><span className="brand-dot">.</span></div>
    <section className="auth-card glass">
      <div className="eyebrow"><Sparkles size={13} /> YOUR MONEY, IN FOCUS</div>
      <h1>{mode === "signin" ? "Welcome back." : "Make room for better."}</h1>
      <p className="muted">{mode === "signin" ? "A clearer picture of your finances starts here." : "Create your private space to track what matters."}</p>
      <form onSubmit={submit} className="auth-form">
        {mode === "signup" && <label>Your name<input value={name} onChange={e => setName(e.target.value)} placeholder="How should we call you?" required /></label>}
        <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} required /></label>
        <button className="primary-btn full" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"} <ArrowUpRight size={16} /></button>
      </form>
      {message && <div className="notice">{message}</div>}
      <div className="auth-switch">{mode === "signin" ? "New to Moneta?" : "Already have an account?"} <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>{mode === "signin" ? "Create an account" : "Sign in"}</button></div>
      <div className="auth-safe"><ShieldCheck size={14} /> Private by design · Your data stays yours</div>
    </section>
    <div className="auth-foot">A little more clarity. Every day.</div>
  </main>;
}

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("Overview");
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [profile, setProfile] = useState<Profile>({ display_name: null, currency: "INR" });
  const [showAdd, setShowAdd] = useState(false);
  const [showGoal, setShowGoal] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ type: "expense" as "income" | "expense", amount: "", category: "Food & Dining", note: "", occurred_on: new Date().toISOString().slice(0, 10), payment_method: "UPI" });
  const [goalForm, setGoalForm] = useState({ name: "", target_amount: "", current_amount: "0", target_date: "" });
  const [toast, setToast] = useState("");
  const [sound, setSound] = useState(false);

  const refresh = useCallback(async () => {
    const db = supabase();
    const { data: tx } = await db.from("transactions").select("*").order("occurred_on", { ascending: false }).order("created_at", { ascending: false });
    const { data: bs } = await db.from("budgets").select("*").order("category");
    const { data: gs } = await db.from("savings_goals").select("*").order("created_at", { ascending: false });
    const { data: pr } = await db.from("profiles").select("display_name,currency").maybeSingle();
    setTransactions((tx || []) as Tx[]); setBudgets((bs || []) as Budget[]); setGoals((gs || []) as Goal[]);
    if (pr) setProfile(pr as Profile);
  }, []);

  useEffect(() => {
    let channel: ReturnType<ReturnType<typeof supabase>["channel"]> | null = null;
    const db = supabase();
    db.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); if (data.session) refresh(); });
    const { data: listener } = db.auth.onAuthStateChange((_event, next) => {
      setSession(next); setLoading(false);
      if (next) setTimeout(() => refresh(), 0);
    });
    channel = db.channel("finance-live").on("postgres_changes", { event: "*", schema: "public", table: "transactions" }, () => refresh()).subscribe();
    return () => { listener.subscription.unsubscribe(); if (channel) db.removeChannel(channel); };
  }, [refresh]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthTx = transactions.filter(t => t.occurred_on.slice(0, 7) === currentMonth);
  const income = monthTx.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expenses = monthTx.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expenses;
  const spentByCategory = useMemo(() => categories.map(category => ({ category, amount: monthTx.filter(t => t.type === "expense" && t.category === category).reduce((s, t) => s + Number(t.amount), 0) })).filter(x => x.amount > 0).sort((a, b) => b.amount - a.amount), [monthTx]);
  const maxCategory = Math.max(...spentByCategory.map(x => x.amount), 1);
  const filteredTx = transactions.filter(t => (filter === "all" || t.type === filter) && (t.note + t.category + t.payment_method).toLowerCase().includes(search.toLowerCase()));
  const recent = transactions.slice(0, 5);
  const nav = [
    { name: "Overview", icon: LayoutDashboard, group: "WORKSPACE" },
    { name: "Transactions", icon: ArrowLeftRight, group: "WORKSPACE" },
    { name: "Budgets", icon: Gauge, group: "PLAN" },
    { name: "Goals", icon: Target, group: "PLAN" }
  ];

  const notify = (text: string) => { setToast(text); window.setTimeout(() => setToast(""), 2600); if (sound) { try { const ctx = new AudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = 660; gain.gain.value = .035; osc.start(); osc.stop(ctx.currentTime + .07); } catch {} } };
  const addTransaction = async (e: React.FormEvent) => {
    e.preventDefault(); const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return notify("Enter an amount greater than zero.");
    const { error } = await supabase().from("transactions").insert({ amount, type: form.type, category: form.category, note: form.note.trim(), occurred_on: form.occurred_on, payment_method: form.payment_method, user_id: session.user.id });
    if (error) return notify(error.message);
    setShowAdd(false); setForm({ ...form, amount: "", note: "" }); await refresh(); notify("Transaction added.");
  };
  const deleteTransaction = async (id: string) => {
    const { error } = await supabase().from("transactions").delete().eq("id", id);
    if (error) return notify(error.message); await refresh(); notify("Transaction removed.");
  };
  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase().from("savings_goals").insert({ name: goalForm.name, target_amount: Number(goalForm.target_amount), current_amount: Number(goalForm.current_amount || 0), target_date: goalForm.target_date || null, user_id: session.user.id });
    if (error) return notify(error.message); setShowGoal(false); setGoalForm({ name: "", target_amount: "", current_amount: "0", target_date: "" }); await refresh(); notify("Goal created.");
  };
  const signOut = async () => { await supabase().auth.signOut(); setTransactions([]); };

  if (loading) return <div className="boot-screen"><div className="brand-mark"><Wallet size={19} /></div><span>Preparing your space…</span></div>;
  if (!session) return <LoginScreen />;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <div className="side-brand"><div className="brand-mark"><Wallet size={18} /></div><span>moneta</span><span className="brand-dot">.</span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={17}/></button></div>
      <div className="workspace-pill"><div className="avatar">{(profile.display_name || session.user.email || "M").slice(0,1).toUpperCase()}</div><div><strong>Personal space</strong><small>Free workspace</small></div><ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.slice(0,2).map(item => <button key={item.name} className={`nav-item ${tab === item.name ? "active" : ""}`} onClick={() => { setTab(item.name); setMobileNav(false); }}><item.icon size={17}/>{item.name}{item.name === "Transactions" && <span className="nav-count">{transactions.length}</span>}</button>)}
      <div className="nav-label plan-label">PLAN YOUR MONEY</div>
      {nav.slice(2).map(item => <button key={item.name} className={`nav-item ${tab === item.name ? "active" : ""}`} onClick={() => { setTab(item.name); setMobileNav(false); }}><item.icon size={17}/>{item.name}</button>)}
      <div className="side-bottom">
        <div className="side-tip"><div className="tip-icon"><Sparkles size={15}/></div><strong>A little progress adds up.</strong><p>Small, consistent habits make money feel simpler.</p></div>
        <button className="nav-item" onClick={() => setSound(v => !v)}><Zap size={16}/>{sound ? "Sound effects on" : "Sound effects off"}<span className={`toggle-dot ${sound ? "on" : ""}`}/></button>
        <button className="nav-item" onClick={signOut}><LogOut size={16}/>Sign out</button>
        <div className="user-row"><div className="avatar">{(profile.display_name || session.user.email || "M").slice(0,1).toUpperCase()}</div><div className="user-meta"><strong>{profile.display_name || "Your account"}</strong><small>{session.user.email}</small></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>
    {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu size={19}/></button><span className="crumb">Workspace</span><span className="crumb-slash">/</span><strong>{tab}</strong></div><div className="top-actions"><div className="live-pill"><span/> LIVE SYNC</div><button className="icon-btn" title="Notifications"><Bell size={17}/></button><button className="profile-chip" onClick={signOut}><span className="avatar tiny">{(profile.display_name || session.user.email || "M").slice(0,1).toUpperCase()}</span><ChevronDown size={14}/></button></div></header>
      <div className="content-wrap">
        <div className="page-heading"><div><div className="eyebrow">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase()}</div><h1>{tab === "Overview" ? `Good to see you, ${(profile.display_name || "there").split(" ")[0]}.` : tab}</h1><p>{tab === "Overview" ? "Here’s how your money is moving this month." : tab === "Transactions" ? "Every little detail, in one clear timeline." : tab === "Budgets" ? "Keep your spending intentional, not restrictive." : "Give the things you care about a place to grow."}</p></div><div className="heading-actions"><button className="secondary-btn" onClick={() => { const csv = ["date,type,amount,category,note", ...transactions.map(t => [t.occurred_on,t.type,t.amount,t.category,'"' + t.note.replaceAll('"','""') + '"'].join(","))].join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"})); a.download = "moneta-transactions.csv"; a.click(); URL.revokeObjectURL(a.href); }}><Download size={15}/> Export</button><button className="primary-btn" onClick={() => setShowAdd(true)}><Plus size={16}/> Add transaction</button></div></div>

        {tab === "Overview" && <>
          <div className="hero-grid">
            <motion.section className="balance-card glass" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}>
              <div className="balance-top"><span className="card-kicker"><span className="pulse-dot"/> TOTAL CASH FLOW · THIS MONTH</span><button className="subtle-icon"><MoreHorizontal size={18}/></button></div>
              <div className="balance-value">{money(balance, profile.currency)}<span className="balance-caption">net</span></div>
              <div className="balance-bottom"><div><span className="balance-label">Income</span><strong><ArrowDownLeft size={14}/>{money(income, profile.currency)}</strong></div><div><span className="balance-label">Expenses</span><strong><ArrowUpRight size={14}/>{money(expenses, profile.currency)}</strong></div><div className="balance-trend"><Activity size={14}/><span>{monthTx.length} entries<br/>this month</span></div></div>
              <div className="balance-orb orb-one"/><div className="balance-orb orb-two"/>
            </motion.section>
            <div className="stat-stack">
              <motion.div className="metric-card glass" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:.06}}><div className="metric-head"><span>INCOME</span><span className="metric-icon green"><TrendingUp size={16}/></span></div><strong>{money(income, profile.currency)}</strong><div className="metric-foot"><span className="positive-text">↗ Money in</span><span>This month</span></div><Sparkline values={[12,18,15,23,21,30,27,36]}/></motion.div>
              <motion.div className="metric-card glass" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:.12}}><div className="metric-head"><span>EXPENSES</span><span className="metric-icon coral"><TrendingDown size={16}/></span></div><strong>{money(expenses, profile.currency)}</strong><div className="metric-foot"><span className="negative-text">↗ Money out</span><span>This month</span></div><Sparkline values={[32,24,29,19,23,15,18,11]} positive={false}/></motion.div>
            </div>
          </div>
          <div className="section-grid">
            <section className="panel glass"><div className="panel-head"><div><h3>Spending breakdown</h3><p>Where this month is going</p></div><button className="text-btn" onClick={() => setTab("Transactions")}>View activity <ArrowUpRight size={14}/></button></div>
              {spentByCategory.length ? <div className="category-list">{spentByCategory.slice(0,6).map((item,i)=><div className="category-row" key={item.category}><div className="category-meta"><span className={`category-dot c${i%6}`}/><span>{item.category}</span><strong>{money(item.amount,profile.currency)}</strong></div><div className="bar-track"><motion.div className={`bar-fill c${i%6}`} initial={{width:0}} animate={{width:`${item.amount/maxCategory*100}%`}} transition={{duration:.7,delay:i*.06}}/></div></div>)}</div> : <Empty icon={<Activity size={20}/>} title="Your spending story starts here" text="Add an expense and your categories will appear here."/>}
            </section>
            <section className="panel glass"><div className="panel-head"><div><h3>Recent activity</h3><p>Your latest money moves</p></div><button className="text-btn" onClick={() => setTab("Transactions")}>See all <ArrowUpRight size={14}/></button></div>
              {recent.length ? <div className="activity-list">{recent.map(t=><div className="activity-row" key={t.id}><div className={`activity-icon ${t.type}`}>{t.type === "income" ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}</div><div className="activity-desc"><strong>{t.note || t.category}</strong><small>{t.category} · {dateLabel(t.occurred_on)}</small></div><strong className={t.type === "income" ? "positive-text" : ""}>{t.type === "income" ? "+" : "−"}{money(Number(t.amount),profile.currency)}</strong></div>)}</div> : <Empty icon={<ArrowLeftRight size={20}/>} title="Nothing on the books yet" text="Add your first transaction to see it here."/>}
            </section>
          </div>
          <section className="panel glass goals-preview"><div className="panel-head"><div><h3>Your goals</h3><p>Progress worth celebrating</p></div><button className="text-btn" onClick={() => setTab("Goals")}>All goals <ArrowUpRight size={14}/></button></div>
            {goals.length ? <div className="goal-grid">{goals.slice(0,3).map(g=><GoalCard key={g.id} goal={g} currency={profile.currency}/>)}</div> : <Empty icon={<Target size={20}/>} title="Give your next milestone a name" text="Create a savings goal and watch your progress take shape." action={<button className="secondary-btn" onClick={() => setShowGoal(true)}><Plus size={14}/> Create a goal</button>}/>}</section>
        </>}

        {tab === "Transactions" && <section className="panel glass transaction-panel"><div className="panel-head"><div><h3>All transactions</h3><p>{transactions.length} records · live updates enabled</p></div><button className="secondary-btn" onClick={() => setShowAdd(true)}><Plus size={15}/> Add new</button></div><div className="table-tools"><div className="search-box"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search transactions…"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All activity</option><option value="income">Income</option><option value="expense">Expenses</option></select></div>
          <div className="table-scroll"><table><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>DATE</th><th>METHOD</th><th className="align-right">AMOUNT</th><th/></tr></thead><tbody>{filteredTx.map(t=><tr key={t.id}><td><div className="table-title"><span className={`mini-type ${t.type}`}>{t.type==="income"?<ArrowDownLeft size={13}/>:<ArrowUpRight size={13}/>}</span><span><strong>{t.note || t.category}</strong><small>{t.type === "income" ? "Income" : "Expense"}</small></span></div></td><td><span className="category-tag">{t.category}</span></td><td>{dateLabel(t.occurred_on)}</td><td>{t.payment_method}</td><td className={`align-right amount-cell ${t.type === "income" ? "positive-text" : ""}`}>{t.type==="income"?"+":"−"}{money(Number(t.amount),profile.currency)}</td><td><button className="row-delete" title="Delete transaction" onClick={()=>deleteTransaction(t.id)}><X size={15}/></button></td></tr>)}</tbody></table>{!filteredTx.length && <Empty icon={<Search size={20}/>} title="No matching transactions" text="Try another search or add a new entry."/>}</div></section>}

        {tab === "Budgets" && <section className="panel glass"><div className="panel-head"><div><h3>Monthly budgets</h3><p>A gentle guardrail for the categories you choose</p></div><button className="primary-btn" onClick={()=>notify("Budget editor is coming in the next update.")}><Plus size={15}/> Create budget</button></div>{budgets.length ? <div className="budget-grid">{budgets.map(b=>{const used=monthTx.filter(t=>t.type==="expense"&&t.category===b.category).reduce((s,t)=>s+Number(t.amount),0);const pct=Math.min(100,used/Number(b.monthly_limit)*100);return <div className="budget-card" key={b.id}><div className="budget-head"><span>{b.category}</span><span>{Math.round(pct)}%</span></div><div className="bar-track"><div className="bar-fill c2" style={{width:pct+"%"}}/></div><div className="budget-foot"><strong>{money(used,profile.currency)}</strong><span>of {money(Number(b.monthly_limit),profile.currency)}</span></div></div>})}</div>:<Empty icon={<Gauge size={20}/>} title="A budget that fits your life" text="Add category budgets to keep an eye on your monthly spending."/>}</section>}

        {tab === "Goals" && <section className="panel glass"><div className="panel-head"><div><h3>Savings goals</h3><p>Small steps toward something meaningful</p></div><button className="primary-btn" onClick={()=>setShowGoal(true)}><Plus size={15}/> New goal</button></div>{goals.length ? <div className="goal-grid">{goals.map(g=><GoalCard key={g.id} goal={g} currency={profile.currency}/>)}</div>:<Empty icon={<Target size={20}/>} title="What are you saving for?" text="Create a goal to give your savings a direction." action={<button className="primary-btn" onClick={()=>setShowGoal(true)}><Plus size={15}/> Create your first goal</button>}/>}</section>}
        <footer className="footer-note"><span><ShieldCheck size={13}/> Your data is encrypted and private</span><span>MONETA · MADE FOR CLARITY</span></footer>
      </div>
    </main>
    <AnimatePresence>{showAdd && <Modal title="Add a transaction" subtitle="Capture the little details." onClose={()=>setShowAdd(false)}><form className="modal-form" onSubmit={addTransaction}><div className="type-switch"><button type="button" className={form.type==="expense"?"selected expense":" "} onClick={()=>setForm({...form,type:"expense"})}><ArrowUpRight size={15}/> Expense</button><button type="button" className={form.type==="income"?"selected income":" "} onClick={()=>setForm({...form,type:"income"})}><ArrowDownLeft size={15}/> Income</button></div><label>Amount<input type="number" min="0.01" step="0.01" required placeholder="0.00" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Description<input value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="What was this for?"/></label><div className="form-two"><label>Date<input type="date" value={form.occurred_on} onChange={e=>setForm({...form,occurred_on:e.target.value})} required/></label><label>Payment method<select value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}>{["UPI","Card","Cash","Bank transfer","Other"].map(x=><option key={x}>{x}</option>)}</select></label></div><button className="primary-btn full">Save transaction <ArrowUpRight size={15}/></button></form></Modal>}
    {showGoal && <Modal title="Create a savings goal" subtitle="Make your next milestone feel real." onClose={()=>setShowGoal(false)}><form className="modal-form" onSubmit={addGoal}><label>Goal name<input required placeholder="e.g. New laptop" value={goalForm.name} onChange={e=>setGoalForm({...goalForm,name:e.target.value})}/></label><div className="form-two"><label>Target amount<input type="number" min="1" required value={goalForm.target_amount} onChange={e=>setGoalForm({...goalForm,target_amount:e.target.value})}/></label><label>Already saved<input type="number" min="0" value={goalForm.current_amount} onChange={e=>setGoalForm({...goalForm,current_amount:e.target.value})}/></label></div><label>Target date (optional)<input type="date" value={goalForm.target_date} onChange={e=>setGoalForm({...goalForm,target_date:e.target.value})}/></label><button className="primary-btn full">Create goal <ArrowUpRight size={15}/></button></form></Modal>}</AnimatePresence>
    <AnimatePresence>{toast && <motion.div className="toast" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><Check size={15}/>{toast}</motion.div>}</AnimatePresence>
  </div>;
}

function Empty({icon,title,text,action}:{icon:React.ReactNode;title:string;text:string;action?:React.ReactNode}) { return <div className="empty-state"><div className="empty-icon">{icon}</div><strong>{title}</strong><p>{text}</p>{action}</div>; }
function GoalCard({goal,currency}:{goal:Goal;currency:string}) { const pct=Math.min(100,Number(goal.current_amount)/Number(goal.target_amount)*100); return <div className="goal-card"><div className="goal-top"><div className="goal-icon"><Target size={17}/></div><span>{Math.round(pct)}% there</span></div><strong>{goal.name}</strong><div className="bar-track"><div className="bar-fill c4" style={{width:pct+"%"}}/></div><div className="goal-foot"><strong>{money(Number(goal.current_amount),currency)}</strong><span>of {money(Number(goal.target_amount),currency)}</span></div></div>; }
function Modal({title,subtitle,onClose,children}:{title:string;subtitle:string;onClose:()=>void;children:React.ReactNode}) { return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><motion.section className="modal-card glass" initial={{opacity:0,y:18,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10,scale:.98}}><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-btn" onClick={onClose}><X size={17}/></button></div>{children}</motion.section></motion.div>; }
