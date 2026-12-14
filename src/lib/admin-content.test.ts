import { describe, expect, it } from "vitest";
import { contentStatus, normalizeSlug } from "./admin-content";

describe("admin content helpers", () => {
  it("turns a human event label into a URL-safe slug", () => {
    expect(normalizeSlug(" Community Prayer Test ")).toBe("community-prayer-test");
    expect(normalizeSlug("Diwali & Annakut 2027")).toBe("diwali-and-annakut-2027");
  });

  it("rejects unusable slug content by returning an empty value", () => {
    expect(normalizeSlug("---")).toBe("");
  });

  it("maps visibility to the stored content status", () => {
    expect(contentStatus(true, "archived")).toBe("published");
    expect(contentStatus(false, "draft")).toBe("draft");
    expect(contentStatus(false, "archived")).toBe("archived");
  });
});
