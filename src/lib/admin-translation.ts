import { z } from "zod";

export const translationFieldSchema = z.object({
  name: z.string().regex(/^[a-z][a-z0-9_]{0,49}$/),
  label: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(5000),
});

export const translationRequestSchema = z.object({
  fields: z.array(translationFieldSchema).min(1).max(8),
}).superRefine(({ fields }, context) => {
  const names = new Set<string>();
  let totalCharacters = 0;
  for (const field of fields) {
    if (names.has(field.name)) {
      context.addIssue({ code: "custom", message: "Duplicate translation field", path: ["fields"] });
    }
    names.add(field.name);
    totalCharacters += field.text.length;
  }
  if (totalCharacters > 12000) {
    context.addIssue({ code: "custom", message: "Translation request is too large", path: ["fields"] });
  }
});

const providerResponseSchema = z.object({
  translations: z.record(z.string(), z.string().trim().min(1).max(5000)),
});

export function parseTranslationResponse(raw: string, expectedNames: string[]) {
  const parsed = providerResponseSchema.parse(JSON.parse(raw));
  const expected = new Set(expectedNames);
  const received = Object.keys(parsed.translations);
  if (received.length !== expected.size || received.some((name) => !expected.has(name))) {
    throw new Error("Translation response fields did not match the request");
  }
  return parsed.translations;
}

export type TranslationRequest = z.infer<typeof translationRequestSchema>;
