import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { can } from "@/lib/staff";
import { createAdminClient } from "@/lib/supabase-admin";
import { notFound } from "next/navigation";
export default async function Logs({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const admin = await requireAdmin();
  if (!can(admin, "logs")) notFound();
  const db = createAdminClient(),
    q = (await searchParams).q?.toLowerCase() ?? "";
  const { data, error } = await db
    .from("audit_log")
    .select("actor_id,action,entity_type,entity_id,created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  const { data: people } = await db
    .from("admin_profiles")
    .select("user_id,display_name");
  const names = new Map(people?.map((p) => [p.user_id, p.display_name]));
  return (
    <AdminShell admin={admin}>
      <h1 className="serif admin-title">Activity log</h1>
      <form>
        <input
          type="search"
          aria-label="Search recent activity"
          placeholder="Name or action"
          defaultValue={q}
          name="q"
        />
        <button className="button">Search latest 1,000</button>
      </form>
      {error && <p>History unavailable.</p>}
      <ol>
        {data?.map((r, i) => {
          const label = [
            names.get(r.actor_id) ?? "System",
            r.action,
            r.entity_type,
            r.entity_type === "staff" ? names.get(r.entity_id) : null,
          ]
            .filter(Boolean)
            .join(" · ")
            .replaceAll("_", " ");
          return label.toLowerCase().includes(q) ? (
            <li className="admin-content-section" key={i}>
              <strong>{label}</strong>
              <br />
              {new Date(r.created_at).toUTCString()}
            </li>
          ) : null;
        })}
      </ol>
    </AdminShell>
  );
}
