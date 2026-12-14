import { BellRing } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function AnnouncementsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const isEn = locale === "en";
  const { announcements } = await getPublicContent();
  return <main id="main">
    <PageHero eyebrow={isEn ? "Temple updates" : "मन्दिरका अपडेटहरू"} title={isEn ? "Announcements" : "सूचनाहरू"} body={isEn ? "Important notices and the latest information from Vermont Hindu Temple." : "भर्मन्ट हिन्दू मन्दिरका महत्त्वपूर्ण सूचना र नवीनतम जानकारी।"} />
    <section className="section"><div className="shell announcement-page-list">
      {announcements.length ? announcements.map((item) => <article className={`announcement-page-card ${item.severity}`} key={item.id}>
        <span className="announcement-page-icon"><BellRing aria-hidden="true" /></span>
        <div><span className="home-announcement-label">{item.severity === "emergency" ? (isEn ? "Urgent" : "अत्यावश्यक") : item.severity === "important" ? (isEn ? "Important" : "महत्त्वपूर्ण") : (isEn ? "Temple notice" : "मन्दिर सूचना")}</span><h2 className="serif">{text(item.title, locale)}</h2><p>{text(item.body, locale)}</p></div>
      </article>) : <div className="public-empty"><BellRing aria-hidden="true" /><h2 className="serif">{isEn ? "No current announcements" : "हाल कुनै सूचना छैन"}</h2><p>{isEn ? "New temple notices and important updates will appear here." : "मन्दिरका नयाँ सूचना र महत्त्वपूर्ण अपडेटहरू यहाँ देखिनेछन्।"}</p></div>}
    </div></section>
  </main>;
}
