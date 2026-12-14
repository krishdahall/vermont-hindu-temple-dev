import { z } from "zod";

const serverSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),
  SUPABASE_SECRET_KEY: z.string().min(20).optional(),
  ADMIN_LOGIN_USERNAME: z.string().min(3).max(64).optional(),
  ADMIN_LOGIN_EMAIL: z.string().email().optional(),
  STRIPE_SECRET_KEY: z.string().startsWith("sk_").optional(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  EMAIL_FROM: z.string().optional(),
  ADMIN_NOTIFICATION_EMAIL: z.string().email().optional(),
  RATE_LIMIT_HMAC_KEY: z.string().min(32).optional(),
  GEMINI_API_KEY: z.string().min(20).optional(),
  GEMINI_TRANSLATION_MODEL: z.string().regex(/^[a-z0-9.-]+$/).max(80).default("gemini-3.5-flash-lite"),
});

export const env = serverSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  ADMIN_LOGIN_USERNAME: process.env.ADMIN_LOGIN_USERNAME,
  ADMIN_LOGIN_EMAIL: process.env.ADMIN_LOGIN_EMAIL,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL,
  RATE_LIMIT_HMAC_KEY: process.env.RATE_LIMIT_HMAC_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_TRANSLATION_MODEL: process.env.GEMINI_TRANSLATION_MODEL,
});

export const hasSupabase = Boolean(env.SUPABASE_URL && env.SUPABASE_SECRET_KEY);
export const hasSupabaseAuth = Boolean(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
export const hasStripe = Boolean(env.STRIPE_SECRET_KEY);
export const hasEmail = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
