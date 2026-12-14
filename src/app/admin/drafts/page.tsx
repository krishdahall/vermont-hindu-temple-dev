import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { area, reviews, finishReview } from "@/lib/staff-drafts";
import { can, sectionAllowed } from "@/lib/staff";
import { createAdminClient } from "@/lib/supabase-admin";
import { saveAdminContent } from "../actions";
import { saveMediaContent } from "../media-actions";
import { saveGalleryPhoto, saveGalleryCollection } from "../gallery-actions";
async function review(f: FormData) {
  "use server";
  const a = await requireAdmin(),
    db = createAdminClient();
  const { data: d } = await db
    .from("staff_drafts")
    .select("*")
    .eq("id", String(f.get("id")))
    .single();
  if (!d || !can(a, area(d.kind)) || (!can(a, "publish") && a.id !== d.author))
    notFound();
  const form = new FormData();
  reviews.set(form, d.id);
  if (f.get("decision") === "discard") {
    await finishReview(form);
    redirect("/admin/drafts");
  }
  if (!can(a, "publish")) notFound();
  for (const [k, v] of Object.entries(d.fields))
    if (k !== "image") form.set(k, String(v));
  if (d.fields.image) {
    const { data } = await db.storage.from("staff-drafts").download(d.id);
    if (!data) redirect("/admin/drafts?error=1");
    form.set("image", data, "photo");
  }
  if (d.kind === "gallery_photo") return saveGalleryPhoto(form);
  if (d.kind === "gallery_collection") return saveGalleryCollection(form);
  if (d.kind === "team") return saveMediaContent(form);
  return saveAdminContent(form);
}
export default async function Drafts({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const admin = await requireAdmin(),
    db = createAdminClient();
  if (!sectionAllowed(admin, "drafts")) notFound();
  const publish = can(admin, "publish");
  const { data, error } = await db
    .from("staff_drafts")
    .select("*,admin_profiles(display_name)")
    .order("created_at", { ascending: false });
  const rows = (data ?? []).filter(
    (d) => can(admin, area(d.kind)) && (publish || d.author === admin.id),
  );
  return (
    <AdminShell admin={admin}>
      <h1 className="serif admin-title">Draft reviews</h1>
      <p>
        Private proposals. Applying a proposal replaces the entry with the
        submitted values, including its visibility.
      </p>
      {(error || (await searchParams).error) && (
        <p role="alert">
          Unable to process the draft. Check the fields and photo.
        </p>
      )}
      {!rows.length && <p>No pending drafts.</p>}
      {await Promise.all(
        rows.map(async (d) => {
          const preview = d.fields.image
            ? (await db.storage.from("staff-drafts").createSignedUrl(d.id, 300))
                .data?.signedUrl
            : null;
          return (
            <details className="admin-content-section" key={d.id}>
              <summary>
                {d.kind.replaceAll("_", " ")} · {d.admin_profiles?.display_name}{" "}
                · {new Date(d.created_at).toUTCString()}
              </summary>
              {preview && (
                <a target="_blank" rel="noreferrer" href={preview}>
                  Preview photo (5 minutes)
                </a>
              )}
              <dl style={{ overflowWrap: "anywhere" }}>
                {Object.entries(d.fields).map(([k, v]) => (
                  <div key={k}>
                    <dt>
                      <strong>{k.replaceAll("_", " ")}</strong>
                    </dt>
                    <dd>{String(v)}</dd>
                  </div>
                ))}
              </dl>
              <form action={review}>
                <input type="hidden" name="id" value={d.id} />
                <label>
                  <input type="checkbox" required /> Confirm decision
                </label>
                {publish && (
                  <button className="button" name="decision" value="apply">
                    Apply changes
                  </button>
                )}
                <button
                  className="button secondary"
                  name="decision"
                  value="discard"
                >
                  Discard proposal
                </button>
              </form>
            </details>
          );
        }),
      )}
    </AdminShell>
  );
}
