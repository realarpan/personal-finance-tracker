import type { AppProps } from "next/app";
import { useEffect } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabase";
import "../styles/globals.css";
import CommandPalette from "../components/CommandPalette";
const publicRoutes=["/","/auth","/uptime"];
export default function App({Component,pageProps}:AppProps){
 const router=useRouter();
 useEffect(()=>{const theme=window.localStorage.getItem("moneta-theme")||"dark";document.documentElement.dataset.theme=theme;
 const onClick=(event:MouseEvent)=>{if(window.localStorage.getItem("moneta-sound")!=="on")return;const target=event.target;if(!(target instanceof Element)||!target.closest("button,a,[role=button]"))return;try{const c=new window.AudioContext(),o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(640,c.currentTime);o.frequency.exponentialRampToValueAtTime(920,c.currentTime+.045);g.gain.setValueAtTime(.025,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.07);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.075);o.onended=()=>c.close();}catch{}};
 document.addEventListener("click",onClick,true);return()=>document.removeEventListener("click",onClick,true);},[]);
 useEffect(()=>{const {data:{subscription}}=supabase().auth.onAuthStateChange((_event,session)=>{const isPublic=publicRoutes.includes(router.pathname);if(!session&&!isPublic)router.replace("/auth");if(session&&router.pathname==="/auth")router.replace("/dashboard");});return()=>subscription.unsubscribe();},[router]);
 return <><Component {...pageProps}/><CommandPalette/></>;
}