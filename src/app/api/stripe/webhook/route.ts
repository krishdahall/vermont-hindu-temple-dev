import Stripe from "stripe";
import { env, hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET || !hasSupabase) return Response.json({ error: "Webhook is not configured" }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 });
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  let event: Stripe.Event;
  try { event = stripe.webhooks.constructEvent(await request.text(), signature, env.STRIPE_WEBHOOK_SECRET); }
  catch { return Response.json({ error: "Invalid signature" }, { status: 400 }); }

  const supabase = createAdminClient();
  const { data: seen } = await supabase.from("stripe_webhook_events").select("event_id").eq("event_id", event.id).maybeSingle();
  if (seen) return Response.json({ received: true, duplicate: true });

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { error: donationError } = await supabase.from("donations").upsert({
      stripe_checkout_session_id: session.id,
      stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      stripe_subscription_id: typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null,
      stripe_customer_id: typeof session.customer === "string" ? session.customer : session.customer?.id ?? null,
      donor_email: session.customer_details?.email ?? session.customer_email,
      amount_cents: session.amount_total ?? 0,
      currency: session.currency ?? "usd",
      frequency: session.mode === "subscription" ? "monthly" : "once",
      payment_status: session.payment_status,
    }, { onConflict: "stripe_checkout_session_id" });
    if (donationError) return Response.json({ error: "Webhook persistence failed" }, { status: 503 });
  }

  const { error: eventError } = await supabase.from("stripe_webhook_events").insert({ event_id: event.id, event_type: event.type });
  if (eventError?.code === "23505") return Response.json({ received: true, duplicate: true });
  if (eventError) return Response.json({ error: "Webhook persistence failed" }, { status: 503 });
  return Response.json({ received: true });
}
