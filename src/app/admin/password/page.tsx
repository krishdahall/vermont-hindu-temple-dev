import { requireAdmin } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { redirect } from "next/navigation";
import { logout } from "../login/actions";
async function change(f: FormData) {
  "use server";
  const a = await requireAdmin(true);
  const password = String(f.get("password") ?? "");
  if (
    a.demo ||
    password.length < 12 ||
    password.length > 72 ||
    password !== f.get("confirm")
  )
    redirect("/admin/password?error=1");
  const db = createAdminClient();
  const account = await db
    .from("admin_profiles")
    .select("valid_after,must_change")
    .eq("user_id", a.id)
    .single();
  if (!account.data?.must_change) redirect("/admin");
  const auth = (await createServerSupabaseClient()).auth;
  if ((await auth.updateUser({ password })).error)
    redirect("/admin/password?error=1");
  const result = await db
    .from("admin_profiles")
    .update({ must_change: false, valid_after: new Date().toISOString() })
    .eq("user_id", a.id)
    .eq("valid_after", account.data.valid_after)
    .eq("must_change", true)
    .select("user_id")
    .single();
  await auth.signOut();
  redirect(
    result.error ? "/admin/login?error=invalid" : "/admin/login?changed=1",
  );
}
export default async function Password({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin(true);
  return (
    <main
      className="admin-content-section"
      style={{ maxWidth: 480, margin: "10vh auto" }}
    >
      <h1 className="serif">Set your password</h1>
      <p>Choose 12–72 characters. Then sign in again.</p>
      {(await searchParams).error && (
        <p role="alert">
          Use matching passwords different from your temporary password.
        </p>
      )}
      <form action={change} className="form-grid">
        {["password", "confirm"].map((k) => (
          <label key={k}>
            {k === "confirm" ? "Repeat password" : "New password"}
            <input
              type="password"
              name={k}
              minLength={12}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </label>
        ))}
        <button className="button primary">Save password</button>
      </form>
      <form action={logout}>
        <button className="button secondary">Sign out</button>
      </form>
    </main>
  );
}
