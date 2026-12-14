import { z } from "zod";
import { env, hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase-admin";
import { isSameOrigin, requestFingerprint } from "@/lib/request-security";
import { clicks, liveSite, pages } from "@/lib/impact";

const event = z.strictObject({
  locale: z.enum(["en","ne"]), page: z.enum(pages),
  action: z.enum(["view","session", ...clicks]),
});

export async function POST(request: Request) {
  const h = request.headers;
  if (!isSameOrigin(request)) return new Response(null,{status:403});
  if (!hasSupabase || !liveSite(request.url, env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_ENV)
    || h.get("dnt")==="1" || h.get("sec-gpc")==="1" || /bot|crawler|spider|headless|lighthouse/i.test(h.get("user-agent") || "")
    || /sb-[^=]*-auth-token/.test(h.get("cookie") || "")) return new Response(null,{status:204});
  if (!h.get("content-length") || Number(h.get("content-length"))>512) return new Response(null,{status:413});
  const parsed = event.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return new Response(null,{status:400});
  try {
    const db = createAdminClient();
    const limit = await db.rpc("consume_rate_limit", {p_bucket:"impact",p_fingerprint:requestFingerprint(request),p_limit:90,p_window_seconds:60});
    if (!limit.data) return new Response(null,{status:limit.error ? 503 : 429});
    const {locale,page,action} = parsed.data;
    const {error} = await db.rpc("record_impact",{p_locale:locale,p_page:page,p_action:action});
    return new Response(null,{status:error ? 503 : 204});
  } catch { return new Response(null,{status:503}); }
}
