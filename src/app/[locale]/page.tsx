import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BellRing, CalendarDays, Clock3, HandHeart, MapPin, Sparkles, Sun, Users } from "lucide-react";
import hero from "../../../public/temple-vermont-hero.png";
import { isLocale, text, ui } from "@/lib/content";
import { formatTime, getPublicContent } from "@/lib/temple-data";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: locale === "ne" ? "गृहपृष्ठ" : "Home" };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const isEn = locale === "en";
  const content = await getPublicContent();
  const dayNames = isEn ? ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"] : ["आइतबार","सोमबार","मङ्गलबार","बुधबार","बिहीबार","शुक्रबार","शनिबार"];
  return <main id="main">
    <section className="hero">
      <div className="hero-image"><Image src={hero} alt="Illustration of Vermont mountains at sunrise with a diya and non-specific temple silhouette" fill priority sizes="100vw" /></div>
      <div className="shell"><div className="hero-copy">
        <div className="eyebrow">{text(ui.heroEyebrow, locale)}</div>
        <h1 lang={locale}>{text(ui.heroTitle, locale)}</h1>
        <p>{text(ui.heroBody, locale)}</p>
        <div className="hero-actions"><Link className="button" href={`/${locale}/schedule`}><Clock3 size={18} />{isEn ? "View worship schedule" : "पूजा तालिका हेर्नुहोस्"}</Link><Link className="button secondary" href={`/${locale}/visit`}><MapPin size={18} />{text(ui.nav.visit, locale)}</Link></div>
      </div></div>
    </section>

    <div className="quick-strip"><div className="shell quick-grid">
      <div className="quick-card"><span className="quick-icon"><Sun size={22} /></span><div><strong>{isEn ? "Mandir hours" : "मन्दिर खुल्ने समय"}</strong><span>{isEn ? "To be announced" : "समय पछि घोषणा गरिनेछ"}</span></div></div>
      <div className="quick-card"><span className="quick-icon"><Sparkles size={22} /></span><div><strong>{isEn ? "Upcoming events" : "आगामी कार्यक्रम"}</strong><span><Link href={`/${locale}/events`}>{content.events.length ? (isEn ? "View events" : "कार्यक्रम हेर्नुहोस्") : (isEn ? "Dates to be announced" : "मिति पछि घोषणा गरिनेछ")}</Link></span></div></div>
      <div className="quick-card"><span className="quick-icon"><MapPin size={22} /></span><div><strong>{isEn ? "Temple location" : "मन्दिरको स्थान"}</strong><span>{text(content.settings.address, locale)}</span></div></div>
    </div></div>

    <section className="home-announcements" aria-labelledby="home-announcements-title"><div className="shell">
      <div className="home-announcements-head"><div><div className="eyebrow">{isEn ? "Temple updates" : "मन्दिरका अपडेटहरू"}</div><h2 id="home-announcements-title"><Link href={`/${locale}/announcements`}>{isEn ? "Announcements" : "सूचनाहरू"}</Link></h2></div><Link className="card-link" href={`/${locale}/announcements`}>{isEn ? "View all announcements" : "सबै सूचना हेर्नुहोस्"}</Link></div>
      <div className={`home-announcement-grid${content.announcements.length === 1 ? " single" : ""}`}>
        {content.announcements.length > 0 ? content.announcements.slice(0, 3).map((announcement) => <Link href={`/${locale}/announcements`} className={`home-announcement ${announcement.severity}`} key={announcement.id}>
          <span className="home-announcement-icon"><BellRing size={20} aria-hidden="true" /></span>
          <div><span className="home-announcement-label">{announcement.severity === "emergency" ? (isEn ? "Urgent" : "अत्यावश्यक") : announcement.severity === "important" ? (isEn ? "Important" : "महत्त्वपूर्ण") : (isEn ? "Temple notice" : "मन्दिर सूचना")}</span><h3>{text(announcement.title, locale)}</h3><p>{text(announcement.body, locale)}</p></div>
        </Link>) : <article className="home-announcement empty"><span className="home-announcement-icon"><BellRing size={20} aria-hidden="true" /></span><div><span className="home-announcement-label">{isEn ? "All caught up" : "सबै जानकारी प्राप्त भयो"}</span><h3>{isEn ? "No current announcements" : "हाल कुनै सूचना छैन"}</h3><p>{isEn ? "New temple notices and important updates will appear here." : "मन्दिरका नयाँ सूचना र महत्त्वपूर्ण अपडेटहरू यहाँ देखिनेछन्।"}</p></div></article>}
      </div>
    </div></section>

    <section className="section"><div className="shell">
      <div className="section-head"><div><div className="eyebrow">{text(ui.today, locale)}</div><h2>{text(ui.weekly, locale)}</h2></div><p className="section-intro">{text(ui.weeklyBody, locale)}</p></div>
      <div className="home-schedule-layout has-special-dates">
        <div className="schedule-list">{!content.schedules.length && <p className="card muted">{text(ui.waitingSchedule, locale)}</p>}{content.schedules.slice(0, 4).map((item) => <div className="schedule-row" key={item.id}><strong>{dayNames[item.weekday]}</strong><span>{text(item.title, locale)}</span><b>{formatTime(item.starts_at)}</b></div>)}</div>
        <aside className="home-special-dates" aria-labelledby="home-special-dates-title">
          <div className="home-special-dates-head"><span className="quick-icon"><CalendarDays size={21} aria-hidden="true" /></span><div><div className="eyebrow">{isEn ? "Plan ahead" : "अग्रिम योजना"}</div><h3 id="home-special-dates-title">{isEn ? "Special dates" : "विशेष मितिहरू"}</h3></div></div>
          {content.exceptions.length > 0 ? <div className="home-special-date-list">{content.exceptions.slice(0, 2).map((exception) => {
            const date = new Intl.DateTimeFormat(isEn ? "en-US" : "ne-NP", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${exception.exception_date}T12:00:00Z`));
            return <div className="home-special-date" key={exception.id}><time dateTime={exception.exception_date}>{date}</time><strong>{text(exception.title, locale)}</strong><p>{text(exception.details, locale)}</p><span>{exception.closed ? (isEn ? "Temple closed" : "मन्दिर बन्द") : exception.starts_at ? `${isEn ? "Starts" : "सुरु"} ${formatTime(exception.starts_at)}` : (isEn ? "Schedule change" : "तालिका परिवर्तन")}</span></div>;
          })}</div> : <p className="home-special-dates-empty">{isEn ? "No special schedule changes are posted right now." : "हाल कुनै विशेष तालिका परिवर्तन प्रकाशित गरिएको छैन।"}</p>}
        </aside>
      </div>
      <Link className="card-link" href={`/${locale}/schedule`}>{isEn ? "See the complete schedule" : "पूर्ण तालिका हेर्नुहोस्"}</Link>
    </div></section>

    <section className="section white"><div className="shell">
      <div className="section-head"><div><div className="eyebrow">{text(ui.offerings, locale)}</div><h2>{text(ui.offeringsBody, locale)}</h2></div></div>
      <div className="cards">{content.services.slice(0, 6).map((service, i) => { const Icon = [Sparkles, Users, HandHeart][i % 3]; return <article className="card" key={service.slug}><div className="card-icon"><Icon size={23} /></div><h3>{text(service.title, locale)}</h3><p>{text(service.summary, locale)}</p><Link className="card-link" href={`/${locale}/services#request`}>{isEn ? "Request this service" : "यो सेवा अनुरोध गर्नुहोस्"}</Link></article>; })}</div>
    </div></section>

    <section className="section"><div className="shell">
      <div className="section-head"><div><div className="eyebrow">{text(ui.events, locale)}</div><h2>{isEn ? "Gather with the community" : "समुदायसँग भेला हुनुहोस्"}</h2></div><Link className="button secondary" href={`/${locale}/events`}><CalendarDays size={18} />{isEn ? "All events" : "सबै कार्यक्रम"}</Link></div>
      {!content.events.length && <p className="card muted">{text(ui.waitingEvents, locale)}</p>}<div className="cards">{content.events.slice(0, 3).map((event) => { const date = new Date(event.starts_at); return <article className="card event-row" key={event.id}><div className="event-date"><small>{date.toLocaleString(isEn ? "en-US" : "ne-NP", {month:"short"})}</small><b>{date.getDate()}</b></div><div><h3>{text(event.title, locale)}</h3><p>{text(event.summary, locale)}</p></div></article>; })}</div>
    </div></section>

    <section className="section white"><div className="shell"><div className="cta-band"><div><h2>{text(ui.support, locale)}</h2><p>{text(ui.supportBody, locale)}</p></div><div className="cta-actions"><Link className="button gold" href={`/${locale}/donate`}><HandHeart size={18} />{isEn ? "Donation updates" : "दानसम्बन्धी जानकारी"}</Link><Link className="button secondary" style={{color:"white",borderColor:"rgb(255 255 255 / .45)"}} href={`/${locale}/services`}>{isEn ? "Request a pooja" : "पूजा अनुरोध"}</Link></div></div></div></section>
  </main>;
}
