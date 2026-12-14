import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/content";

export default async function DonationSuccess({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const isEn = locale === "en";
  return <main id="main"><section className="section"><div className="shell" style={{maxWidth:700,textAlign:"center"}}><div className="card-icon" style={{margin:"0 auto 1rem"}}><CheckCircle2 size={24} /></div><h1 className="serif" style={{fontSize:"clamp(2.4rem,6vw,4rem)"}}>{isEn ? "Thank you for your support" : "तपाईंको सहयोगका लागि धन्यवाद"}</h1><p className="muted">{isEn ? "Stripe is confirming your payment. A receipt will be sent to the email used at checkout." : "Stripe ले तपाईंको भुक्तानी पुष्टि गर्दैछ। चेकआउटमा प्रयोग गरिएको इमेलमा रसिद पठाइनेछ।"}</p><Link className="button" href={`/${locale}`}>{isEn ? "Return home" : "गृहपृष्ठमा फर्कनुहोस्"}</Link></div></section></main>;
}
