import Image from "next/image";
import { Users } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const isEn = locale === "en";
  const { team } = await getPublicContent();
  return <main id="main">
    <PageHero eyebrow={isEn ? "The people who serve" : "सेवामा समर्पित व्यक्तिहरू"} title={isEn ? "Our Team" : "हाम्रो टोली"} body={isEn ? "Meet the people who help care for the temple and its community." : "मन्दिर र समुदायको सेवामा सहयोग गर्ने व्यक्तिहरूलाई चिन्नुहोस्।"} />
    <section className="section"><div className="shell">
      {team.length ? <div className="team-grid">{team.map((member) => <article className="team-card" key={member.id}>{member.image_url ? <div className="team-photo"><Image src={member.image_url} alt={member.name} fill sizes="(max-width: 700px) calc(100vw - 2rem), 360px" /></div> : <div className="team-photo placeholder"><Users aria-hidden="true" /></div>}<div><span>{text(member.role, locale)}</span><h2 className="serif">{member.name}</h2><p>{text(member.bio, locale)}</p></div></article>)}</div> : <div className="public-empty"><Users aria-hidden="true" /><h2 className="serif">{isEn ? "Team profiles are coming soon" : "टोलीका परिचयहरू चाँडै आउँदैछन्"}</h2><p>{isEn ? "Temple leadership and volunteer profiles will be shared here." : "मन्दिर नेतृत्व र स्वयंसेवकहरूको परिचय यहाँ साझा गरिनेछ।"}</p></div>}
    </div></section>
  </main>;
}
