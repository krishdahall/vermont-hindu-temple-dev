import { env } from "@/lib/env";
export default function robots() {
  const url = new URL(env.NEXT_PUBLIC_SITE_URL);
  return {rules:{userAgent:"*",disallow:url.protocol==="https:"?["/api/"]:["/"]},sitemap:url.origin+"/sitemap.xml"};
}
