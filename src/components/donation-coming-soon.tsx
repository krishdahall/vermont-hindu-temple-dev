import Link from "next/link";
import { Home, ShieldCheck, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/content";

export function DonationComingSoon({ locale }: { locale: Locale }) {
  const isEn = locale === "en";

  return (
    <article className="donation-coming-card">
      <div className="donation-coming-copy">
        <div className="donation-status">
          <Sparkles size={15} aria-hidden="true" />
          {isEn ? "Preparing with care" : "सावधानीपूर्वक तयारी हुँदैछ"}
        </div>
        <p className="eyebrow">{isEn ? "A thoughtful giving experience" : "सहयोगको सहज अनुभव"}</p>
        <h2>{isEn ? "Online donations are coming soon." : "अनलाइन दान सुविधा चाँडै आउँदैछ।"}</h2>
        <p className="donation-coming-lead">
          {isEn
            ? "We are carefully preparing a secure and transparent way to support the Mandir online. No payments are being accepted through this website yet."
            : "हामी मन्दिरलाई अनलाइन सहयोग गर्ने सुरक्षित र पारदर्शी माध्यम सावधानीपूर्वक तयार गर्दैछौँ। यस वेबसाइटमार्फत अहिले कुनै भुक्तानी स्वीकार गरिएको छैन।"}
        </p>
        <div className="donation-safety-note">
          <ShieldCheck size={20} aria-hidden="true" />
          <span>
            {isEn
              ? "We will only open online giving after the temple approves the final payment process."
              : "मन्दिरले अन्तिम भुक्तानी प्रक्रिया स्वीकृत गरेपछि मात्र अनलाइन दान खुला गरिनेछ।"}
          </span>
        </div>
        <div className="donation-coming-actions">
          <Link className="button" href={`/${locale}`}>
            <Home size={17} aria-hidden="true" />
            {isEn ? "Return home" : "गृहपृष्ठमा फर्कनुहोस्"}
          </Link>
          <Link className="button secondary" href={`/${locale}/services`}>
            {isEn ? "Explore temple services" : "मन्दिरका सेवाहरू हेर्नुहोस्"}
          </Link>
        </div>
      </div>

      <div className="donation-build-scene" aria-hidden="true">
        <div className="build-halo" />
        <span className="build-spark spark-one">✦</span>
        <span className="build-spark spark-two">✧</span>
        <span className="build-spark spark-three">✦</span>
        <div className="build-scaffold scaffold-left"><i /><i /><i /></div>
        <div className="build-scaffold scaffold-right"><i /><i /><i /></div>
        <div className="temple-build">
          <div className="temple-finial" />
          <div className="temple-roof roof-top" />
          <div className="temple-roof roof-middle" />
          <div className="temple-pillars">
            <span /><span /><span /><span />
          </div>
          <div className="temple-base" />
        </div>
        <div className="build-brick brick-one" />
        <div className="build-brick brick-two" />
        <div className="build-brick brick-three" />
        <div className="diya">
          <div className="diya-flame" />
          <div className="diya-bowl" />
        </div>
        <p className="build-caption">{isEn ? "Building a secure path for giving" : "सुरक्षित दानको बाटो तयार हुँदैछ"}</p>
      </div>
    </article>
  );
}
