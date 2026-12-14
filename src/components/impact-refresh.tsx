"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function ImpactRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => { if (!document.hidden) router.refresh(); };
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange",refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[router]);
  return <button type="button" className="button small secondary" onClick={() => router.refresh()}>Refresh</button>;
}
