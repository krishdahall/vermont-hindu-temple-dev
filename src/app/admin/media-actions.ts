"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import {gate,finishReview} from "@/lib/staff-drafts";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { contentStatus } from "@/lib/admin-content";

const MAX_IMAGE_SIZE = 6 * 1024 * 1024;
const IMAGE_TYPES = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"]]);
const requiredLocalized = z.object({ en: z.string().trim().min(1).max(1200), ne: z.string().trim().min(1).max(1200) });
const optionalLocalized = z.object({ en: z.string().trim().max(1200), ne: z.string().trim().max(1200) }).refine((v) => (!v.en && !v.ne) || (Boolean(v.en) && Boolean(v.ne)), "Complete both languages or leave both blank");

function record(formData: FormData) { return Object.fromEntries(formData.entries()); }
function localized(raw: Record<string, FormDataEntryValue>, name: string) { return { en: String(raw[`${name}_en`] ?? ""), ne: String(raw[`${name}_ne`] ?? "") }; }
function target(entity: string) { return entity === "gallery" ? "/admin/gallery" : "/admin/team"; }
function refresh(entity: string) {
  revalidatePath("/admin"); revalidatePath(target(entity));
  for (const locale of ["en", "ne"]) { revalidatePath(`/${locale}`); revalidatePath(`/${locale}/${entity}`); }
}

function imageFrom(raw: Record<string, FormDataEntryValue>) {
  const file = raw.image;
  if (!(file instanceof File) || file.size === 0) return null;
  const extension = IMAGE_TYPES.get(file.type);
  if (!extension || file.size > MAX_IMAGE_SIZE) return "invalid" as const;
  return { file, extension };
}

export async function saveMediaContent(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"saveMediaContent");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const raw = record(formData);
  const base = z.object({ entity: z.enum(["gallery", "team"]), id: z.string().uuid().optional(), visible: z.string().optional(), hidden_status: z.enum(["draft", "archived"]), display_order: z.coerce.number().int().min(0).max(999) }).safeParse({ ...raw, id: raw.id || undefined });
  if (!base.success) redirect("/admin?status=invalid");
  const { entity, id, display_order } = base.data;
  const destination = target(entity);
  const image = imageFrom(raw);
  if (image === "invalid") redirect(`${destination}?status=invalid-image`);
  const supabase = await createServerSupabaseClient();
  const table = entity === "gallery" ? "gallery_items" : "team_members";
  const existing = id ? await supabase.from(table).select("image_path").eq("id", id).single() : { data: null, error: null };
  if (existing.error) redirect(`${destination}?status=error`);
  if (entity === "gallery" && !image && !existing.data?.image_path) redirect(`${destination}?status=invalid-image`);

  let uploadedPath: string | null = null;
  if (image) {
    uploadedPath = `${entity}/${randomUUID()}.${image.extension}`;
    const { error } = await supabase.storage.from("temple-media").upload(uploadedPath, image.file, { contentType: image.file.type, upsert: false });
    if (error) redirect(`${destination}?status=upload-error`);
  }
  const status = contentStatus(base.data.visible === "on", base.data.hidden_status);
  const galleryInput = z.object({ celebration_date: z.union([z.string().date(), z.literal("")]), title: optionalLocalized, caption: optionalLocalized, alt_text: requiredLocalized }).safeParse({ celebration_date: raw.celebration_date ?? "", title: localized(raw, "title"), caption: localized(raw, "caption"), alt_text: localized(raw, "alt_text") });
  const teamInput = z.object({ name: z.string().trim().min(1).max(120), role: requiredLocalized, bio: requiredLocalized }).safeParse({ name: raw.name, role: localized(raw, "role"), bio: localized(raw, "bio") });
  if ((entity === "gallery" && !galleryInput.success) || (entity === "team" && !teamInput.success)) {
    if (uploadedPath) await supabase.storage.from("temple-media").remove([uploadedPath]);
    redirect(`${destination}?status=invalid`);
  }
  const result = entity === "gallery"
    ? (id
      ? await supabase.from("gallery_items").update({ ...galleryInput.data!, image_path: uploadedPath ?? existing.data?.image_path, status, display_order, created_by: admin.id }).eq("id", id).select("id").single()
      : await supabase.from("gallery_items").insert({ ...galleryInput.data!, image_path: uploadedPath!, status, display_order, created_by: admin.id }).select("id").single())
    : (id
      ? await supabase.from("team_members").update({ ...teamInput.data!, image_path: uploadedPath ?? existing.data?.image_path ?? null, status, display_order, created_by: admin.id }).eq("id", id).select("id").single()
      : await supabase.from("team_members").insert({ ...teamInput.data!, image_path: uploadedPath, status, display_order, created_by: admin.id }).select("id").single());
  if (result.error || !result.data) {
    if (uploadedPath) await supabase.storage.from("temple-media").remove([uploadedPath]);
    redirect(`${destination}?status=error`);
  }
  const oldPath = existing.data?.image_path;
  if (uploadedPath && oldPath && oldPath !== uploadedPath) await supabase.storage.from("temple-media").remove([oldPath]);
  refresh(entity);
  await finishReview(formData);
  redirect(`${destination}?status=saved`);
}

export async function deleteMediaContent(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"deleteMediaContent");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const parsed = z.object({ entity: z.enum(["gallery", "team"]), id: z.string().uuid() }).safeParse(record(formData));
  if (!parsed.success) redirect("/admin?status=invalid");
  const { entity, id } = parsed.data;
  const destination = target(entity);
  const supabase = await createServerSupabaseClient();
  const table = entity === "gallery" ? "gallery_items" : "team_members";
  const existing = await supabase.from(table).select("image_path").eq("id", id).single();
  if (existing.error) redirect(`${destination}?status=error`);
  const result = await supabase.from(table).delete().eq("id", id);
  if (result.error) redirect(`${destination}?status=error`);
  if (existing.data.image_path) await supabase.storage.from("temple-media").remove([existing.data.image_path]);
  refresh(entity);
  redirect(`${destination}?status=deleted`);
}
