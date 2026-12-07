import type { AppProps } from "next/app";
import { useEffect } from "react";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabase";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  useEffect(() => { if(typeof window!=="undefined"){const theme=window.localStorage.getItem("moneta-theme")||"dark";document.documentElement.dataset.theme=theme;} }, []);
  useEffect(() => {
    const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
      if (!session && router.pathname !== "/auth") router.replace("/auth");
      if (session && router.pathname === "/auth") router.replace("/");
    });
    return () => subscription.unsubscribe();
  }, [router]);
  return <Component {...pageProps} />;
}