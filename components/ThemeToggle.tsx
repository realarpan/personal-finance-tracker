import {useEffect,useState} from "react";
import {Moon,Sun} from "lucide-react";

export default function ThemeToggle(){
  const [theme,setTheme]=useState("dark");
  useEffect(()=>{const current=window.localStorage.getItem("moneta-theme")||"dark";setTheme(current);document.documentElement.dataset.theme=current;},[]);
  function toggle(){const next=theme==="dark"?"light":"dark";setTheme(next);document.documentElement.dataset.theme=next;window.localStorage.setItem("moneta-theme",next);}
  return <button className="icon-btn" title={theme==="dark"?"Switch to light mode":"Switch to dark mode"} aria-label="Toggle theme" onClick={toggle}>{theme==="dark"?<Sun size={17}/>:<Moon size={17}/>}</button>;
}