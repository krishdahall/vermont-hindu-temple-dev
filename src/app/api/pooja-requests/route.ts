import { Resend } from "resend";
import { env, hasEmail, hasSupabase } from "@/lib/env";
import { isSameOrigin, requestFingerprint } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase-admin";
import { poojaRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const parsed = poojaRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please check the form and try again." }, { status: 400 });
  if (parsed.data.website) return Response.json({ accepted: true }, { status: 202 });

  if (!hasSupabase) {
    if (process.env.NODE_ENV === "production") return Response.json({ error: "Request service is not configured." }, { status: 503 });
    return Response.json({ accepted: true, mode: "development" }, { status: 202 });
  }

  const supabase = createAdminClient();
  let fingerprint: string;
  try { fingerprint = requestFingerprint(request); }
  catch { return Response.json({ error: "Request protection is not configured." }, { status: 503 }); }
  const { data: allowed, error: rateError } = await supabase.rpc("consume_rate_limit", { p_bucket: "pooja-request", p_fingerprint: fingerprint, p_limit: 5, p_window_seconds: 3600 });
  if (rateError) return Response.json({ error: "Please try again shortly." }, { status: 503 });
  if (!allowed) return Response.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  const { data: globallyAllowed, error: globalRateError } = await supabase.rpc("consume_rate_limit", { p_bucket: "pooja-request-global", p_fingerprint: "all-clients", p_limit: 100, p_window_seconds: 3600 });
  if (globalRateError) return Response.json({ error: "Please try again shortly." }, { status: 503 });
  if (!globallyAllowed) return Response.json({ error: "Request service is temporarily busy." }, { status: 429 });

  const { data: saved, error } = await supabase.from("pooja_requests").insert({
    requester_name: parsed.data.name, requester_email: parsed.data.email, requester_phone: parsed.data.phone || null,
    service_slug: parsed.data.service, preferred_date: parsed.data.preferredDate, notes: parsed.data.notes || null,
    locale: parsed.data.locale, consented_at: new Date().toISOString(), source_fingerprint: fingerprint,
  }).select("id").single();
  if (error) return Response.json({ error: "We could not save your request." }, { status: 500 });

  if (hasEmail && env.ADMIN_NOTIFICATION_EMAIL && env.EMAIL_FROM) {
    const resend = new Resend(env.RESEND_API_KEY);
    await resend.emails.send({ from: env.EMAIL_FROM, to: env.ADMIN_NOTIFICATION_EMAIL, subject: "New pooja service request", text: `A new ${parsed.data.service} request was submitted for ${parsed.data.preferredDate}. Review it in the admin portal.` }, { headers: { "Idempotency-Key": `pooja-request-admin-${saved.id}` } });
  }
  return Response.json({ accepted: true, id: saved.id }, { status: 201 });
}
