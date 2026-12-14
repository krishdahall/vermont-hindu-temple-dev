"use server";

import {sectionAllowed} from "@/lib/staff";
import { requireAdmin } from "@/lib/admin-auth";
import { parseTranslationResponse, translationRequestSchema } from "@/lib/admin-translation";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase-admin";

export type TranslationActionResult =
  | { ok: true; translations: Record<string, string> }
  | { ok: false; code: "invalid" | "not_configured" | "rate_limited" | "unavailable"; message: string };

export async function translateAdminContent(input: unknown): Promise<TranslationActionResult> {
  const admin = await requireAdmin();
  if (!sectionAllowed(admin,"drafts") || !env.GEMINI_API_KEY) {
    return { ok: false, code: "not_configured", message: "Translation is not configured yet. Add the server-only Gemini API key first." };
  }

  const request = translationRequestSchema.safeParse(input);
  if (!request.success) {
    return { ok: false, code: "invalid", message: "Add English text before requesting a translation." };
  }

  const limiter = createAdminClient();
  const { data: allowed, error: limitError } = await limiter.rpc("consume_rate_limit", {
    p_bucket: "admin-nepali-translation",
    p_fingerprint: admin.id,
    p_limit: 30,
    p_window_seconds: 3600,
  });
  if (limitError) {
    return { ok: false, code: "unavailable", message: "Translation is temporarily unavailable. Your content has not been changed." };
  }
  if (!allowed) {
    return { ok: false, code: "rate_limited", message: "Translation limit reached. Please wait before trying again." };
  }

  const fields = request.data.fields;
  const prompt = [
    "Translate the following public Vermont Hindu Temple website copy from English into natural, respectful Nepali (Devanagari).",
    "Preserve names, URLs, dates, numbers, and Hindu religious terms accurately. Do not add facts, commentary, Markdown, or HTML.",
    "Return one JSON object with a translations property. Its keys must exactly match the supplied name values and its values must be only the Nepali translations.",
    JSON.stringify(fields),
  ].join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_TRANSLATION_MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.15, maxOutputTokens: 4096 },
      }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (response.status === 429) {
      return { ok: false, code: "rate_limited", message: "Google's translation quota is temporarily full. Please try again later." };
    }
    if (response.status === 404) {
      return { ok: false, code: "unavailable", message: "The configured Gemini translation model is no longer available. Update the model setting and restart the website." };
    }
    if (!response.ok) {
      return { ok: false, code: "unavailable", message: "The translation service could not complete this request. Your content has not been changed." };
    }
    const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const raw = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) throw new Error("Missing translation response");
    const translations = parseTranslationResponse(raw, fields.map((field) => field.name));
    return { ok: true, translations };
  } catch {
    return { ok: false, code: "unavailable", message: "The translation service could not complete this request. Your content has not been changed." };
  } finally {
    clearTimeout(timeout);
  }
}
