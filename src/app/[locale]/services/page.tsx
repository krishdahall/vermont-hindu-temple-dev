import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { ServiceRequestForm } from "@/components/service-request-form";
import { isLocale, text } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en"; const content = await getPublicContent();
  return <main id="main"><PageHero eyebrow={isEn ? "Priest services" : "पुजारी सेवा"} title={isEn ? "Request a pooja or blessing" : "पूजा वा आशीर्वाद अनुरोध"} body={isEn ? "Tell us what you need and your preferred date. A temple representative will confirm availability and details before anything is scheduled." : "आफ्नो आवश्यकता र रोजेको मिति बताउनुहोस्। कुनै कार्यक्रम तय हुनुअघि मन्दिर प्रतिनिधिले उपलब्धता र विवरण पुष्टि गर्नेछन्।"} /><section className="section"><div className="shell two-col"><div><div className="cards" style={{gridTemplateColumns:"1fr"}}>{content.services.map((service) => <article className="card" key={service.slug}><h3>{text(service.title, locale)}</h3><p>{text(service.summary, locale)}</p></article>)}</div><p className="notice">{isEn ? "Submitting this form is a request, not a confirmed booking. Please do not include financial, medical, or other highly sensitive information." : "यो फाराम पठाउनु अनुरोध मात्र हो, पुष्टि गरिएको बुकिङ होइन। आर्थिक, चिकित्सा वा अन्य अत्यन्त संवेदनशील जानकारी नदिनुहोस्।"}</p></div><ServiceRequestForm locale={locale} /></div></section></main>;
}
