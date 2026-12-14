import { describe, expect, it } from "vitest";
import { donationSchema, poojaRequestSchema } from "./validation";

describe("pooja request validation", () => {
  const valid = { name: "Asha Patel", email: "asha@example.com", phone: "", service: "temple-pooja", preferredDate: "2099-10-12", notes: "Family pooja", locale: "en", consent: true, website: "" };
  it("accepts a minimal valid request", () => expect(poojaRequestSchema.safeParse(valid).success).toBe(true));
  it("rejects missing consent", () => expect(poojaRequestSchema.safeParse({ ...valid, consent: false }).success).toBe(false));
  it("rejects honeypot content", () => expect(poojaRequestSchema.safeParse({ ...valid, website: "spam.example" }).success).toBe(false));
  it("rejects past dates", () => expect(poojaRequestSchema.safeParse({ ...valid, preferredDate: "2020-01-01" }).success).toBe(false));
});

describe("donation validation", () => {
  it("accepts supported donation values", () => expect(donationSchema.safeParse({ amount: "51", frequency: "monthly", locale: "ne" }).success).toBe(true));
  it("rejects unsafe amounts", () => expect(donationSchema.safeParse({ amount: "10001", frequency: "once", locale: "en" }).success).toBe(false));
});
