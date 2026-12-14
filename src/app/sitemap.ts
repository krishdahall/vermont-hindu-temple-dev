import type { MetadataRoute } from "next";
import { pages } from "@/lib/impact";
import { env } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = new URL(env.NEXT_PUBLIC_SITE_URL).origin;
  return pages.flatMap(page => {
    const suffix = page==="home" ? "" : "/"+page;
    const languages = {en:origin+"/en"+suffix,ne:origin+"/ne"+suffix};
    return Object.values(languages).map(url=>({url,alternates:{languages}}));
  });
}
