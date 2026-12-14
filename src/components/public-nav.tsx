"use client";

import { Heart, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Locale } from "@/lib/content";

const labels = {
  en: ["Home", "Schedule", "Events", "Announcements", "Pooja Services", "Gallery", "Our Team", "Plan a Visit"],
  ne: ["गृहपृष्ठ", "तालिका", "कार्यक्रम", "सूचनाहरू", "पूजा सेवा", "तस्बिर सङ्ग्रह", "हाम्रो टोली", "भ्रमण योजना"],
};
const routes = ["", "/schedule", "/events", "/announcements", "/services", "/gallery", "/team", "/visit"];

export function PublicNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = routes.map((route, index) => ({ href: `/${locale}${route}`, label: labels[locale][index] }));
  return <>
    <button className="mobile-menu-button" type="button" aria-expanded={open} aria-controls="mobile-site-nav" onClick={() => setOpen((value) => !value)}>{open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}<span>{locale === "en" ? "Menu" : "मेनु"}</span></button>
    <nav className="desktop-nav" aria-label={locale === "en" ? "Primary navigation" : "मुख्य नेभिगेसन"}>{links.map((link) => { const active = pathname === link.href; return <Link href={link.href} key={link.href} aria-current={active ? "page" : undefined}>{link.label}</Link>; })}</nav>
    <nav id="mobile-site-nav" className={`mobile-site-nav${open ? " open" : ""}`} aria-label={locale === "en" ? "Mobile navigation" : "मोबाइल नेभिगेसन"}>{links.map((link) => { const active = pathname === link.href; return <Link href={link.href} key={link.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}</Link>; })}<Link className="mobile-donate-link" href={`/${locale}/donate`} aria-current={pathname === `/${locale}/donate` ? "page" : undefined} onClick={() => setOpen(false)}><Heart size={17} aria-hidden="true" />{locale === "en" ? "Donate" : "दान गर्नुहोस्"}</Link></nav>
  </>;
}
