import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text, ui } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function EventsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en"; const content = await getPublicContent();
  return <main id="main"><PageHero eyebrow={isEn ? "Calendar" : "पात्रो"} title={isEn ? "Festivals and community events" : "पर्व र सामुदायिक कार्यक्रम"} body={isEn ? "Come together for worship, cultural celebrations, learning, and seva." : "पूजा, सांस्कृतिक उत्सव, शिक्षा र सेवाका लागि एकसाथ आउनुहोस्।"} /><section className="section"><div className="shell">{!content.events.length && <p className="card muted">{text(ui.waitingEvents, locale)}</p>}<div className="cards">{content.events.map((event) => { const date = new Date(event.starts_at); return <article className="card event-row" key={event.id}><div className="event-date"><small>{date.toLocaleString(isEn ? "en-US" : "ne-NP", {month:"short"})}</small><b>{date.getDate()}</b></div><div><h3>{text(event.title, locale)}</h3><p>{text(event.summary, locale)}</p><small className="muted">{date.toLocaleString(isEn ? "en-US" : "ne-NP", {dateStyle:"medium",timeStyle:"short"})} · {text(event.location, locale)}</small></div></article>; })}</div></div></section></main>;
}
