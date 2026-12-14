import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { DonationComingSoon } from "@/components/donation-coming-soon";
import { isLocale } from "@/lib/content";

export default async function DonatePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en";
  return <main id="main"><PageHero eyebrow={isEn ? "Giving" : "दान"} title={isEn ? "Support the Mandir" : "मन्दिरलाई सहयोग गर्नुहोस्"} body={isEn ? "A secure online giving experience is being prepared with care for our temple community." : "हाम्रो मन्दिर समुदायका लागि सुरक्षित अनलाइन दान सुविधा सावधानीपूर्वक तयार हुँदैछ।"} /><section className="section donation-coming-section"><div className="shell"><DonationComingSoon locale={locale} /></div></section></main>;
}
