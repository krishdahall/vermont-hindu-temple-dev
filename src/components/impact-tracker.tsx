"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { publicPath } from "@/lib/impact";

export function ImpactTracker() {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    const route = publicPath(path);
    if (!route || navigator.doNotTrack === "1" || navigator.webdriver ||
      ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)) return;
    function count(action: string) {
      void fetch("/api/analytics", {method:"POST", keepalive:true, referrerPolicy:"origin",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({...route,action})}).catch(()=>{});
    }
    function view() {
      if (document.visibilityState !== "visible" || last.current === path) return;
      last.current = path;
      count("view");
      try {
        const now = Date.now();
        if (now - Number(sessionStorage.getItem("temple-last-view")) >= 1800000) count("session");
        sessionStorage.setItem("temple-last-view",String(now));
      } catch { /* Storage disabled. Views still count. */ }
    }
    function click(e: MouseEvent) {
      if (!e.isTrusted || !(e.target instanceof Element)) return;
      const el = e.target;
      if (el.closest(".gallery-collection-summary") && !el.closest("details")?.open) return count("album");
      const link = el.closest("a");
      if (!link) return;
      if (link.classList.contains("locale-switch")) return count("language");
      if (link.hostname === "github.com") return count("github");
      if (link.origin !== location.origin) {
        if (route?.page === "visit" && link.protocol === "https:") count("directions");
        return;
      }
      const dest = publicPath(link.pathname);
      if (dest && !link.classList.contains("skip-link")) count(link.hash === "#request" ? "pooja" : dest.page);
    }
    view();
    document.addEventListener("visibilitychange",view);
    document.addEventListener("click",click,true);
    return () => {
      document.removeEventListener("visibilitychange",view);
      document.removeEventListener("click",click,true);
    };
  },[path]);
  return null;
}
