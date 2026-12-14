import { ImpactTracker } from "@/components/impact-tracker";
import { liveSite } from "@/lib/impact";
import { env } from "@/lib/env";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { isLocale, locales } from "@/lib/content";

export async function generateMetadata({params}: LayoutProps<"/[locale]">) {
  const {locale}=await params;
  return locale==="ne" ? {title:{default:"भर्मन्ट हिन्दू मन्दिर",template:"%s | भर्मन्ट हिन्दू मन्दिर"},description:"बर्लिङ्टन र आसपासको क्षेत्रमा भर्मन्ट हिन्दू मन्दिरको पूजा तालिका, कार्यक्रम, पूजा अनुरोध र भ्रमणसम्बन्धी जानकारी हेर्नुहोस्।"} : {};
}

export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  await connection();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const tracking = liveSite(env.NEXT_PUBLIC_SITE_URL, env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_ENV)
    && (await headers()).get("host") === new URL(env.NEXT_PUBLIC_SITE_URL).host;
  return <>{tracking && <ImpactTracker />}<SiteHeader locale={locale} />{children}<SiteFooter locale={locale} /></>;
}
