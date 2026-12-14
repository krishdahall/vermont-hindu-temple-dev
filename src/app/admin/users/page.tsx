import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { can } from "@/lib/staff";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase-admin";
import { notFound } from "next/navigation";
import Directory from "./directory";
import "./staff.css";
export default async function Staff() {
  const admin = await requireAdmin();
  if (!can(admin, "staff")) notFound();
  const { data, error } = await createAdminClient()
    .from("admin_profiles")
    .select(
      "user_id,display_name,username,preset,permissions,staff_status,active,expires_at,login_at,must_change",
    )
    .order("display_name");
  return (
    <AdminShell admin={admin}>
      <div className="eyebrow">Administration</div>
      <h1 className="serif admin-title">Staff & Permissions</h1>
      {error ? (
        <p role="alert">Directory unavailable.</p>
      ) : (
        <Directory
          admin={admin}
          people={data.map((p) => ({
            ...p,
            username: p.username ?? env.ADMIN_LOGIN_USERNAME,
          }))}
        />
      )}
    </AdminShell>
  );
}
