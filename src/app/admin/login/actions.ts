"use server";

import { createAdminClient } from "@/lib/supabase-admin";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env, hasSupabaseAuth } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase-server";

const loginSchema = z.object({
  username: z.string().trim().min(3).max(64),
  password: z.string().min(1).max(200),
});

export async function login(formData: FormData) {
  if (!hasSupabaseAuth) redirect("/admin/login?error=not-configured");
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/admin/login?error=invalid");
  const username = parsed.data.username.toLowerCase();
  const db = createAdminClient();
  let email = env.ADMIN_LOGIN_EMAIL;
  if (username !== env.ADMIN_LOGIN_USERNAME?.toLowerCase()) {
    const { data: p } = await db
      .from("admin_profiles")
      .select("user_id")
      .eq("username", username)
      .maybeSingle();
    if (!p) redirect("/admin/login?error=invalid");
    email = (await db.auth.admin.getUserById(p.user_id)).data.user?.email;
  }
  if (!email) redirect("/admin/login?error=invalid");
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });
  if (
    error ||
    !data.user ||
    !(await supabase.rpc("staff_session_valid")).data
  ) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/admin/login?error=invalid");
  }
  await db
    .from("admin_profiles")
    .update({ login_at: new Date().toISOString() })
    .eq("user_id", data.user.id);
  redirect("/admin");
}

export async function logout() {
  if (hasSupabaseAuth) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/en");
}
