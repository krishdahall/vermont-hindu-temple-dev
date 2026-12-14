import Stripe from "stripe";
import { env, hasStripe, hasSupabase } from "@/lib/env";
import { isSameOrigin, requestFingerprint } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase-admin";
import { donationSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const parsed = donationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Choose an amount between $5 and $10,000." }, { status: 400 });
  if (!hasStripe || !env.STRIPE_SECRET_KEY) return Response.json({ error: "Stripe test checkout is not configured yet." }, { status: 503 });
  if (!hasSupabase) return Response.json({ error: "Donation protection is not configured yet." }, { status: 503 });

  let fingerprint: string;
  try { fingerprint = requestFingerprint(request); }
  catch { return Response.json({ error: "Donation protection is not configured." }, { status: 503 }); }
  const supabase = createAdminClient();
  const { data: allowed, error: rateError } = await supabase.rpc("consume_rate_limit", { p_bucket: "stripe-checkout", p_fingerprint: fingerprint, p_limit: 10, p_window_seconds: 600 });
  if (rateError) return Response.json({ error: "Please try again shortly." }, { status: 503 });
  if (!allowed) return Response.json({ error: "Too many checkout attempts. Please try again later." }, { status: 429 });
  const { data: globallyAllowed, error: globalRateError } = await supabase.rpc("consume_rate_limit", { p_bucket: "stripe-checkout-global", p_fingerprint: "all-clients", p_limit: 100, p_window_seconds: 600 });
  if (globalRateError) return Response.json({ error: "Please try again shortly." }, { status: 503 });
  if (!globallyAllowed) return Response.json({ error: "Donation checkout is temporarily busy." }, { status: 429 });

  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  const base = env.NEXT_PUBLIC_SITE_URL;
  const recurring = parsed.data.frequency === "monthly";
  const session = await stripe.checkout.sessions.create({
    mode: recurring ? "subscription" : "payment",
    submit_type: "donate",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: parsed.data.amount * 100, recurring: recurring ? { interval: "month" } : undefined, product_data: { name: recurring ? "Monthly temple support" : "Temple donation" } } }],
    success_url: `${base}/${parsed.data.locale}/donate/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/${parsed.data.locale}/donate`,
    metadata: { purpose: "general-temple-support", locale: parsed.data.locale },
  });
  return Response.json({ url: session.url });
}
