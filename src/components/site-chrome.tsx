import Image from "next/image";
import Link from "next/link";
import { Bell, Heart } from "lucide-react";
import { Locale, text, ui } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";
import { PublicNav } from "@/components/public-nav";

function GitHubMark() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.29-1.69-1.29-1.69-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.41-1.27.74-1.56-2.57-.29-5.27-1.28-5.27-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.96 10.96 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.71 5.38-5.29 5.67.42.36.79 1.06.79 2.14v3.18c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .7Z" /></svg>;
}

export function AlertBar({ locale, message }: { locale: Locale; message?: string }) {
  if (message) {
    return <div className="alert-bar"><Link href={`/${locale}/announcements`} className="shell alert-inner"><Bell size={16} aria-hidden="true" /><span>{message}</span></Link></div>;
  }

  return null;
}

export async function SiteHeader({ locale }: { locale: Locale }) {
  const other = locale === "en" ? "ne" : "en";
  const content = await getPublicContent();
  const announcement = content.announcements[0];
  return <>
    <a className="skip-link" href="#main">{locale === "en" ? "Skip to content" : "मुख्य सामग्रीमा जानुहोस्"}</a>
    <AlertBar locale={locale} message={announcement ? text(announcement.title, locale) : undefined} />
    <header className="site-header">
      <div className="shell nav-row">
        <Link className="brand" href={`/${locale}`} aria-label={text(ui.templeName, locale)}>
          <Image
            className="site-logo-mark"
            src="/temple-logo-mark-v2.png"
            alt=""
            aria-hidden="true"
            width={1024}
            height={1536}
            priority
          />
          <span className="brand-copy">
            <strong>{text(ui.templeName, locale)}</strong>
            <small>{text(ui.location, locale)}</small>
          </span>
        </Link>
        <div className="nav-actions">
          <Link className="locale-switch" href={`/${other}`} hrefLang={other}>{other === "ne" ? "नेपाली" : "English"}</Link>
          <Link className="button" href={`/${locale}/donate`}><Heart size={17} aria-hidden="true" />{text(ui.nav.donate, locale)}</Link>
        </div>
      </div>
      <div className="shell nav-links-row"><PublicNav locale={locale} /></div>
    </header>
  </>;
}

export async function SiteFooter({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const content = await getPublicContent();
  return <footer className="site-footer"><div className="shell">
    <div className="footer-grid">
      <div><div className="brand"><Image className="footer-logo-mark" src="/temple-logo-mark-v2.png" alt="" aria-hidden="true" width={1024} height={1536} /><span><strong>{text(content.settings.temple_name, locale)}</strong><small style={{color:"#d9c2b6"}}>{text(content.settings.address, locale)}</small></span></div><p style={{maxWidth:420,color:"#d9c2b6"}}>{isEn ? "A welcoming place for worship, learning, celebration, and service." : "पूजा, शिक्षा, उत्सव र सेवाका लागि स्वागतपूर्ण स्थान।"}</p></div>
      <div><strong>{isEn ? "Explore" : "अन्वेषण"}</strong><div className="footer-links"><Link href={`/${locale}/schedule`}>{text(ui.nav.schedule, locale)}</Link><Link href={`/${locale}/events`}>{text(ui.nav.events, locale)}</Link><Link href={`/${locale}/announcements`}>{isEn ? "Announcements" : "सूचनाहरू"}</Link><Link href={`/${locale}/visit`}>{text(ui.nav.visit, locale)}</Link></div></div>
      <div><strong>{isEn ? "Community" : "समुदाय"}</strong><div className="footer-links"><Link href={`/${locale}/services`}>{text(ui.nav.services, locale)}</Link><Link href={`/${locale}/gallery`}>{isEn ? "Gallery" : "तस्बिर सङ्ग्रह"}</Link><Link href={`/${locale}/team`}>{isEn ? "Our Team" : "हाम्रो टोली"}</Link><Link href={`/${locale}/donate`}>{text(ui.nav.donate, locale)}</Link><Link href="/admin/login">{isEn ? "Admin sign in" : "प्रशासक लगइन"}</Link></div></div>
      <div className="footer-credit"><strong>{isEn ? "Website" : "वेबसाइट"}</strong><span>{isEn ? "Designed & developed by" : "डिजाइन तथा विकास"}</span><b>Krish Dahal</b><a href="https://github.com/krishdahall" target="_blank" rel="noopener noreferrer" aria-label={isEn ? "View Krish Dahal’s GitHub profile" : "Krish Dahal को GitHub प्रोफाइल हेर्नुहोस्"}><GitHubMark />{isEn ? "View GitHub" : "GitHub हेर्नुहोस्"}</a></div>
    </div>
    <div className="footer-bottom"><p>{isEn ? "Privacy · We count page views and link clicks. A temporary tab timestamp helps estimate visits. Analytics excludes form answers and honors Do Not Track." : "गोपनीयता · हामी पृष्ठ हेराइ र लिङ्क क्लिक गन्छौँ। भ्रमणको अनुमानका लागि ट्याबमा अस्थायी समय राखिन्छ। फारामका उत्तर गनिँदैनन् र Do Not Track को सम्मान गरिन्छ।"}</p>© {new Date().getFullYear()} Vermont Hindu Temple · {isEn ? "All rights reserved." : "सर्वाधिकार सुरक्षित।"}</div>
  </div></footer>;
}
