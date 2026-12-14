import "server-only";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "./supabase-admin";
import { areas, can, type Access } from "./staff";
export const reviews = new WeakMap<FormData, string>();
export function area(kind: string) {
  return kind === "schedule_exception"
    ? "schedule"
    : kind.startsWith("gallery_")
      ? "gallery"
      : kind;
}
export async function gate(
  admin: Access & { id: string },
  form: FormData,
  action: string,
) {
  const raw = Object.fromEntries(form);
  const kind = action.includes("Gallery")
    ? action.endsWith("Photo")
      ? "gallery_photo"
      : "gallery_collection"
    : action === "updatePoojaRequest"
      ? "requests"
      : String(raw.entity);
  const key = area(kind);
  if (!can(admin, key)) notFound();
  if (action === "updatePoojaRequest") return;
  if (!areas.includes(key)) notFound();
  if (action.startsWith("delete")) {
    if (!can(admin, "publish") || !can(admin, "delete")) notFound();
    return;
  }
  if (
    raw.visible !== "on" &&
    raw.hidden_status === "archived" &&
    !can(admin, "archive")
  )
    redirect("/admin?status=invalid");
  if (can(admin, "publish")) return;
  if (
    action === "saveMediaContent"
      ? kind !== "team"
      : action === "saveAdminContent" &&
        ![
          "schedule",
          "schedule_exception",
          "announcement",
          "service",
          "event",
          "settings",
        ].includes(kind)
  )
    notFound();
  const fields = Object.fromEntries(
    Object.entries(raw).filter(
      ([k, v]) =>
        /^[a-z_]{1,60}$/.test(k) &&
        typeof v === "string" &&
        !/password|secret|token|image/.test(k),
    ),
  );
  if (JSON.stringify(fields).length > 64000) redirect("/admin/drafts?error=1");
  const id = crypto.randomUUID(),
    db = createAdminClient();
  const image = raw.image;
  if (image instanceof File && image.size) {
    if (
      !["team", "gallery_photo"].includes(kind) ||
      image.size > 6291456 ||
      !["image/png", "image/webp", "image/jpeg"].includes(image.type)
    )
      redirect("/admin/drafts?error=1");
    if (
      (
        await db.storage
          .from("staff-drafts")
          .upload(id, image, { contentType: image.type })
      ).error
    )
      redirect("/admin/drafts?error=1");
    fields.image = "yes";
  }
  if (
    (
      await db
        .from("staff_drafts")
        .insert({ author: admin.id, kind, fields, id })
    ).error
  ) {
    if (fields.image) await db.storage.from("staff-drafts").remove([id]);
    redirect("/admin/drafts?error=1");
  }
  redirect("/admin/drafts");
}
export async function finishReview(form: FormData) {
  const id = reviews.get(form);
  if (!id) return;
  const db = createAdminClient();
  await db.from("staff_drafts").delete().eq("id", id);
  await db.storage.from("staff-drafts").remove([id]);
}
