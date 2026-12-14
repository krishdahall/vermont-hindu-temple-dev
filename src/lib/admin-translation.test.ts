import { describe, expect, it } from "vitest";
import { parseTranslationResponse, translationRequestSchema } from "./admin-translation";

describe("admin translation validation", () => {
  it("accepts a bounded editorial translation batch", () => {
    expect(translationRequestSchema.safeParse({ fields: [{ name: "title", label: "Title", text: "Evening Aarti" }] }).success).toBe(true);
  });

  it("rejects duplicate fields and oversized batches", () => {
    const duplicate = { name: "title", label: "Title", text: "A" };
    expect(translationRequestSchema.safeParse({ fields: [duplicate, duplicate] }).success).toBe(false);
    expect(translationRequestSchema.safeParse({ fields: [{ name: "details", label: "Details", text: "A".repeat(5001) }] }).success).toBe(false);
  });

  it("accepts only the requested response keys", () => {
    expect(parseTranslationResponse('{"translations":{"title":"साँझको आरती"}}', ["title"])).toEqual({ title: "साँझको आरती" });
    expect(() => parseTranslationResponse('{"translations":{"other":"अन्य"}}', ["title"])).toThrow();
  });

  it("rejects empty and malformed provider output", () => {
    expect(() => parseTranslationResponse('{"translations":{"title":""}}', ["title"])).toThrow();
    expect(() => parseTranslationResponse("not-json", ["title"])).toThrow();
  });
});
