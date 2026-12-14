"use server";
import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { can, delegate, roles, rights } from "@/lib/staff";
import { createAdminClient } from "@/lib/supabase-admin";
import { env } from "@/lib/env";

const invalid = {
  message:
    "Unable to make this change. Check the username, permissions and account status.",
  password: "",
};
export async function manageStaff(_: typeof invalid, f: FormData) {
  const a = await requireAdmin();
  if (!can(a, "staff")) return invalid;
  const db = createAdminClient();
  const op = String(f.get("op"));
  const target = op === "create" ? randomUUID() : String(f.get("id"));
  if (!z.uuid().safeParse(target).success || target === a.id) return invalid;
  const password = randomBytes(20).toString("base64url") + "!a9A";
  const payload: Record<string, unknown> = {};
  if (op === "create" || op === "edit") {
    const role = z.enum(roles).safeParse(f.get("preset"));
    const permissions = f.getAll("permissions").map(String);
    const name = String(f.get("name") ?? "").trim();
    const username = String(f.get("username") ?? "")
      .trim()
      .toLowerCase();
    const date = String(f.get("expires") ?? "");
    if (
      !name ||
      name.length > 90 ||
      !role.success ||
      !delegate(a, role.data, permissions) ||
      (date && !z.iso.date().safeParse(date).success)
    )
      return invalid;
    Object.assign(payload, {
      preset: role.data,
      permissions,
      name,
      username,
      expires_at: date ? date + "T23:59:59Z" : null,
    });
    if (op === "create") {
      if (
        !/^[a-z0-9_-]{3,48}$/.test(username) ||
        username === env.ADMIN_LOGIN_USERNAME?.toLowerCase()
      )
        return invalid;
      const email = target + "@staff.example.com";
      if ((await db.rpc("reserve_staff_email", { address: email })).error)
        return invalid;
      const result = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (!result.data.user) return invalid;
      return commit(result.data.user.id);
    }
  } else if (op === "transfer" && a.role === "Owner")
    payload.permissions = rights;
  else if (!["active", "former", "suspended", "reset"].includes(op))
    return invalid;
  return commit(target);

  async function commit(id: string): Promise<typeof invalid> {
    const result = await db.rpc("staff_change", {
      actor: a.id,
      target: id,
      op,
      payload,
    });
    if (result.error) {
      if (op === "create" && result.status >= 400 && result.status < 500)
        await db.auth.admin.deleteUser(id);
      return invalid;
    }
    if (op === "reset") {
      const update = await db.auth.admin.updateUserById(id, { password });
      if (
        update.error ||
        (
          await db
            .from("admin_profiles")
            .update({ valid_after: new Date().toISOString() })
            .eq("user_id", id)
            .eq("must_change", true)
            .eq("valid_after", "infinity")
            .select("user_id")
            .single()
        ).error
      )
        return {
          message: "Reset incomplete. Access is locked. Retry the reset.",
          password: "",
        };
    }
    revalidatePath("/admin", "layout");
    if (op === "transfer") redirect("/admin/login");
    return ["create", "reset"].includes(op)
      ? {
          message:
            "Copy this temporary password now and share privately. A change is required at sign-in.",
          password,
        }
      : { message: "Staff account updated.", password: "" };
  }
}
