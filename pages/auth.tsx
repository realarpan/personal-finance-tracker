import { FormEvent, useState } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import { ArrowUpRight, Code2, Eye, EyeOff, Globe2, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Auth() {
  const router = useRouter();
  const [mode,setMode] = useState<"signin"|"signup">("signin");
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [name,setName] = useState(""); const [show,setShow] = useState(false);
  const [busy,setBusy] = useState(false); const [message,setMessage] = useState("");
  async function submit(e:FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const api = supabase();
      const result = mode === "signin"
        ? await api.auth.signInWithPassword({email,password})
        : await api.auth.signUp({email,password,options:{data:{name}}});
      if(result.error) throw result.error;
      if(mode === "signup" && !result.data.session) setMessage("Check your inbox to confirm your email, then sign in.");
      else await router.replace("/dashboard");
    } catch(err) { setMessage(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <main className="auth-shell">
    <div className="auth-glow glow-a"/><div className="auth-glow glow-b"/>
    <nav className="auth-nav"><a className="brand" href="#"><span className="fintrack-symbol" aria-hidden="true"></span> FinTrack<span className="brand-dot">.</span></a><span className="secure"><ShieldCheck size={14}/> Private by design</span></nav>
    <section className="auth-layout">
      <motion.div className="auth-copy" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.6}}>
        <div className="eyebrow"><Sparkles size={13}/> A calmer way to manage money</div>
        <h1>Your money,<br/><span>in better focus.</span></h1>
        <p>A thoughtful space for your everyday finances. See the whole picture, build better habits, and move with clarity.</p>
        <div className="auth-proof"><div className="proof-orbs"><i/><i/><i/></div><span>One clear view of what matters.</span></div>
        <div className="auth-visual"><div className="visual-top"><span>YOUR FINANCIAL PICTURE</span><span className="live-dot">● LIVE</span></div><div className="visual-balance">₹ 84,260<span>+12.8% this month</span></div><div className="visual-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="visual-bottom"><span>01 — 12 MONTHS</span><span>FINTRACK OVERVIEW</span></div></div>
      </motion.div>
      <motion.div className="auth-card" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:.12,duration:.6}}>
        <div className="auth-card-head"><span className="mini-label">WELCOME {mode==="signin"?"BACK":"ABOARD"}</span><h2>{mode==="signin"?"Sign in to FinTrack":"Create your space"}</h2><p>{mode==="signin"?"Your financial overview is right where you left it.":"A little more clarity starts here."}</p></div>
        <div className="auth-tabs"><button className={mode==="signin"?"selected":""} onClick={()=>setMode("signin")}>Sign in</button><button className={mode==="signup"?"selected":""} onClick={()=>setMode("signup")}>Create account</button></div>
        <form onSubmit={submit} className="auth-form">
          {mode==="signup"&&<label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="How should we call you?" required/></label>}
          <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label>
          <label>Password<div className="password-field"><input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} required/><button type="button" onClick={()=>setShow(!show)} aria-label="Toggle password visibility">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
          {message&&<div className="form-message">{message}</div>}
          <button className="primary-btn auth-submit" disabled={busy}>{busy?"Please wait…":mode==="signin"?"Continue to dashboard":"Create account"} <ArrowUpRight size={17}/></button>
        </form>
        <p className="auth-terms">Your data is private to your account and protected by database-level access policies.</p>
      </motion.div>
    </section>
    <footer className="auth-footer auth-signature">
      <a className="auth-footer-brand" href="/">
        <span className="auth-footer-wordmark"><span className="fintrack-symbol" aria-hidden="true"></span><span>FinTrack<span>.</span></span></span>
        <span className="auth-footer-tagline">Your money. In focus.</span>
      </a>
      <div className="auth-footer-credit"><span>Made with <span className="auth-footer-heart" aria-hidden="true">♥</span> by</span><strong>Arpan<span>.</span></strong></div>
      <nav className="auth-footer-links" aria-label="Creator links">
        <a className="auth-footer-action" href="https://arpan.indevs.in/" target="_blank" rel="noreferrer"><span className="auth-link-icon"><Globe2 size={18}/></span><span className="auth-link-label">Portfolio</span><span className="auth-link-arrow"><ArrowUpRight size={16}/></span></a>
        <a className="auth-footer-action" href="https://github.com/realarpan/personal-finance-tracker" target="_blank" rel="noreferrer"><span className="auth-link-icon"><Code2 size={18}/></span><span className="auth-link-label">Source code</span><span className="auth-link-arrow"><ArrowUpRight size={16}/></span></a>
      </nav>
      <div className="auth-footer-orb" aria-hidden="true"/>
    </footer>
  </main>;
}