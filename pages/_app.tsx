import type { AppProps } from "next/app";
import { useEffect } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabase";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  useEffect(() => {
    const theme=window.localStorage.getItem("moneta-theme")||"dark";
    document.documentElement.dataset.theme=theme;
    const onClick=(event:MouseEvent)=>{
      if(window.localStorage.getItem("moneta-sound")!=="on")return;
      const target=event.target;
      if(!(target instanceof Element)||!target.closest("button,a,[role=button]"))return;
      try{
        const context=new window.AudioContext();
        const oscillator=context.createOscillator();
        const gain=context.createGain();
        oscillator.type="sine";
        oscillator.frequency.setValueAtTime(640,context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(920,context.currentTime+.045);
        gain.gain.setValueAtTime(.025,context.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.07);
        oscillator.connect(gain);gain.connect(context.destination);
        oscillator.start();oscillator.stop(context.currentTime+.075);
        oscillator.onended=()=>context.close();
      }catch{}
    };
    document.addEventListener("click",onClick,true);
    return ()=>document.removeEventListener("click",onClick,true);
  }, []);
  useEffect(() => {
    const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
      if (!session && router.pathname !== "/auth") router.replace("/auth");
      if (session && router.pathname === "/auth") router.replace("/");
    });
    return () => subscription.unsubscribe();
  }, [router]);
  return <Component {...pageProps} />;
}