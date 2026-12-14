import "server-only";
import { redirect } from "next/navigation";
import { hasSupabaseAuth } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase-server";

import { current, rights, type Access } from "./staff";
export type AdminContext = Access & { id: string; name: string };

export async function requireAdmin(changing = false): Promise<AdminContext> {
  if (!hasSupabaseAuth) {
    if (process.env.NODE_ENV !== "production")
      return {
        id: "development-preview",
        name: "Development preview",
        role: "Viewer",
        permissions: [],
        demo: true,
      };
    redirect("/admin/login");
  }
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/admin/login");
  const { data: profile } = await supabase
    .from("admin_profiles")
    .select(
      "display_name,preset,permissions,active,staff_status,expires_at,must_change",
    )
    .eq("user_id", data.claims.sub)
    .single();
  if (
    !profile ||
    !current(profile) ||
    !(await supabase.rpc("staff_session_valid")).data
  )
    redirect("/admin/login?error=unauthorized");
  if (profile.must_change && !changing) redirect("/admin/password");
  return {
    id: data.claims.sub,
    name: profile.display_name,
    role: profile.preset,
    permissions: profile.preset === "Owner" ? rights : profile.permissions,
    demo: false,
  };
}
