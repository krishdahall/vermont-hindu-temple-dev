import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text, ui } from "@/lib/content";
import { formatTime, getPublicContent } from "@/lib/temple-data";

export default async function SchedulePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en"; const content = await getPublicContent();
  const days = isEn ? ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"] : ["आइतबार","सोमबार","मङ्गलबार","बुधबार","बिहीबार","शुक्रबार","शनिबार"];
  return <main id="main"><PageHero eyebrow={isEn ? "Worship" : "पूजा"} title={isEn ? "Mandir schedule" : "मन्दिरको तालिका"} body={isEn ? "Plan around regular worship and date-specific schedule changes." : "नियमित पूजा र मितिअनुसारका समय परिवर्तनअनुसार योजना बनाउनुहोस्।"} /><section className="section"><div className="shell two-col"><div><h2 className="serif">{isEn ? "Weekly worship" : "साप्ताहिक पूजा"}</h2><div className="schedule-list">{!content.schedules.length && <p className="card muted">{text(ui.waitingSchedule, locale)}</p>}{content.schedules.map((item) => <div className="schedule-row" key={item.id}><strong>{days[item.weekday]}</strong><span>{text(item.title, locale)}</span><b>{formatTime(item.starts_at)}</b></div>)}</div></div><aside className="form-card"><div className="eyebrow">{isEn ? "Special dates" : "विशेष मिति"}</div><h2 className="serif">{isEn ? "Schedule notices" : "तालिका सूचना"}</h2>{content.exceptions.length ? <div className="schedule-list">{content.exceptions.map((item) => <div key={item.id} className="notice"><strong>{item.exception_date}: {text(item.title, locale)}</strong><br />{text(item.details, locale)}{item.closed ? ` · ${isEn ? "Closed" : "बन्द"}` : ""}</div>)}</div> : <p className="muted">{isEn ? "No special schedule changes are posted." : "कुनै विशेष समय परिवर्तन प्रकाशित गरिएको छैन।"}</p>}</aside></div></section></main>;
}
