"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import type { Locale } from "@/lib/content";

export function DonationForm({ locale }: { locale: Locale }) {
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false); const isEn = locale === "en";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/donations/checkout", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({...raw, locale}) });
    const data = await response.json();
    if (response.ok && data.url) window.location.assign(data.url); else { setError(data.error ?? (isEn ? "Checkout is not configured yet." : "चेकआउट अझै कन्फिगर गरिएको छैन।")); setLoading(false); }
  }
  return <form className="form-card" onSubmit={submit}><div className="form-grid"><div className="field full"><label htmlFor="amount">{isEn ? "Donation amount (USD)" : "दान रकम (USD)"}</label><input id="amount" name="amount" type="number" min="5" max="10000" step="1" defaultValue="51" required /></div><div className="field full"><label htmlFor="frequency">{isEn ? "Frequency" : "आवृत्ति"}</label><select id="frequency" name="frequency"><option value="once">{isEn ? "One-time gift" : "एक पटक दान"}</option><option value="monthly">{isEn ? "Monthly support" : "मासिक सहयोग"}</option></select></div></div><p className="field-help">{isEn ? "Payment is completed on Stripe’s secure hosted page. The temple never receives your card number." : "भुक्तानी Stripe को सुरक्षित पृष्ठमा पूरा हुन्छ। मन्दिरले तपाईंको कार्ड नम्बर प्राप्त गर्दैन।"}</p><button className="button" type="submit" disabled={loading}><Heart size={17} />{loading ? (isEn ? "Opening secure checkout…" : "सुरक्षित चेकआउट खोल्दै…") : (isEn ? "Continue securely" : "सुरक्षित रूपमा अगाडि बढ्नुहोस्")}</button>{error && <p className="notice" role="alert">{error}</p>}</form>;
}
