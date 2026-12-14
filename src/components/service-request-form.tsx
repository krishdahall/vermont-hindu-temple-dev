"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import type { Locale } from "@/lib/content";

export function ServiceRequestForm({ locale }: { locale: Locale }) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const isEn = locale === "en";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus("sending");
    const form = event.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    const response = await fetch("/api/pooja-requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...raw, locale, consent: raw.consent === "on" }) });
    setStatus(response.ok ? "success" : "error");
    if (response.ok) form.reset();
  }
  return <form className="form-card" onSubmit={submit} id="request">
    <div className="form-grid">
      <div className="field"><label htmlFor="name">{isEn ? "Your name" : "तपाईंको नाम"}</label><input id="name" name="name" autoComplete="name" required maxLength={100} /></div>
      <div className="field"><label htmlFor="email">{isEn ? "Email" : "इमेल"}</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      <div className="field"><label htmlFor="phone">{isEn ? "Phone (optional)" : "फोन (वैकल्पिक)"}</label><input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} /></div>
      <div className="field"><label htmlFor="service">{isEn ? "Service" : "सेवा"}</label><select id="service" name="service" required defaultValue=""><option value="" disabled>{isEn ? "Choose a service" : "सेवा छान्नुहोस्"}</option><option value="temple-pooja">{isEn ? "Pooja at the Temple" : "मन्दिरमा पूजा"}</option><option value="home-ceremony">{isEn ? "Home Ceremony" : "घरमा धार्मिक विधि"}</option><option value="life-event">{isEn ? "Life Event Blessing" : "जीवन संस्कार आशीर्वाद"}</option><option value="other">{isEn ? "Other" : "अन्य"}</option></select></div>
      <div className="field full"><label htmlFor="preferredDate">{isEn ? "Preferred date" : "रोजेको मिति"}</label><input id="preferredDate" name="preferredDate" type="date" required /></div>
      <div className="field full"><label htmlFor="notes">{isEn ? "How can we help?" : "हामी कसरी सहयोग गर्न सक्छौँ?"}</label><textarea id="notes" name="notes" maxLength={1500} /></div>
      <div className="field full" aria-hidden="true" style={{position:"absolute",left:"-9999px"}}><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
      <div className="field full"><label style={{display:"flex",alignItems:"flex-start",gap:8,fontWeight:500}}><input name="consent" type="checkbox" required style={{width:18,minHeight:18,marginTop:4}} />{isEn ? "I agree that the temple may use these details to respond to this request." : "मन्दिरले यो अनुरोधको जवाफ दिन यी विवरण प्रयोग गर्न सक्छ भन्नेमा म सहमत छु।"}</label></div>
    </div>
    <div style={{display:"flex",alignItems:"center",gap:"1rem",marginTop:"1.3rem",flexWrap:"wrap"}}><button className="button" type="submit" disabled={status === "sending"}><Send size={17} />{status === "sending" ? (isEn ? "Sending…" : "पठाउँदै…") : (isEn ? "Send request" : "अनुरोध पठाउनुहोस्")}</button><span role="status" className={status === "error" ? "notice" : "muted"}>{status === "success" ? (isEn ? "Request received. We’ll be in touch." : "अनुरोध प्राप्त भयो। हामी सम्पर्क गर्नेछौँ।") : status === "error" ? (isEn ? "We couldn’t send this yet. Please try again." : "अहिले पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।") : ""}</span></div>
  </form>;
}
