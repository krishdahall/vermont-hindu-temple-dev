import { describe, it, expect } from "vitest";
import {
  can,
  delegate,
  current,
  sectionAllowed,
  roles,
  presets,
  type Role,
} from "./staff";
const account = (role: Role) => ({
  role,
  permissions: presets[role],
  demo: false,
});
describe("staff", () => {
  it.each(roles)("limits %s", (role) => {
    const a = account(role);
    expect(can(a, "analytics")).toBe(true);
    expect(can(a, "publish")).toBe(role !== "Viewer");
    expect(sectionAllowed(a, "requests")).toBe(
      !["Viewer", "Editor"].includes(role),
    );
    expect(can(a, "delete")).toBe(!["Viewer", "Editor"].includes(role));
    expect(sectionAllowed(a, "users")).toBe(
      ["Owner", "Trusted Admin"].includes(role),
    );
    expect(delegate(a, "Trusted Admin", presets["Trusted Admin"])).toBe(
      role === "Owner",
    );
    expect(delegate(a, "Owner", [])).toBe(false);
  });
  it("limits custom delegation and draft access", () => {
    const a = {
      ...account("Trusted Admin"),
      permissions: ["staff", "gallery"],
    };
    expect(delegate(a, "Editor", ["publish"])).toBe(false);
    expect(delegate(a, "Editor", ["gallery"])).toBe(true);
    expect(sectionAllowed(a, "content")).toBe(false);
    expect(sectionAllowed(a, "drafts")).toBe(true);
    expect(can(a, "publish")).toBe(false);
    expect(can({ ...a, demo: true }, "staff")).toBe(false);
  });
  it("blocks former, suspended and expired profiles", () => {
    const p = { active: true, staff_status: "active", expires_at: null };
    expect(current(p)).toBe(true);
    for (const staff_status of ["former", "suspended"])
      expect(current({ ...p, staff_status })).toBe(false);
    expect(current({ ...p, expires_at: "2000-01-01" })).toBe(false);
  });
});
