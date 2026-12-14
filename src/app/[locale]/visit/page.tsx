import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { isLocale, text } from "@/lib/content";
import { getPublicContent } from "@/lib/temple-data";

export default async function VisitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en"; const content = await getPublicContent();
  return <main id="main"><PageHero eyebrow={isEn ? "First visit" : "पहिलो भ्रमण"} title={isEn ? "Plan your visit" : "आफ्नो भ्रमण योजना बनाउनुहोस्"} body={isEn ? "Everyone is welcome. Here is what to know before arriving at the Mandir." : "सबैलाई स्वागत छ। मन्दिर आउनुअघि जान्नुपर्ने कुरा यहाँ छन्।"} /><section className="section"><div className="shell two-col"><div><h2 className="serif">{isEn ? "Visitor guidelines" : "आगन्तुक निर्देशन"}</h2><p className="muted">{text(content.settings.visitor_guide, locale)}</p></div><aside className="form-card"><div className="eyebrow">{isEn ? "Location" : "स्थान"}</div><h2 className="serif">{text(content.settings.address, locale)}</h2>{content.settings.phone && <p><strong>{isEn ? "Phone:" : "फोन:"}</strong> {content.settings.phone}</p>}{content.settings.public_email && <p><strong>{isEn ? "Email:" : "इमेल:"}</strong> {content.settings.public_email}</p>}{content.settings.map_embed_url ? <a className="button secondary" href={content.settings.map_embed_url} target="_blank" rel="noreferrer">{isEn ? "Open map" : "नक्सा खोल्नुहोस्"}</a> : <div className="notice">{isEn ? "Please check back for the exact venue and directions before traveling." : "यात्रा गर्नुअघि ठ्याक्कै स्थान र बाटोको जानकारी यहाँ हेर्नुहोस्।"}</div>}</aside></div></section></main>;
}
