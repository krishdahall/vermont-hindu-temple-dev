"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { contentStatus } from "@/lib/admin-content";
import { requireAdmin } from "@/lib/admin-auth";
import {gate,finishReview} from "@/lib/staff-drafts";
import { createServerSupabaseClient } from "@/lib/supabase-server";

const MAX_IMAGE_SIZE = 6 * 1024 * 1024;
const IMAGE_TYPES = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"]]);
const requiredLocalized = z.object({ en: z.string().trim().min(1).max(1200), ne: z.string().trim().min(1).max(1200) });
const optionalLocalized = z.object({ en: z.string().trim().max(1200), ne: z.string().trim().max(1200) }).refine((value) => (!value.en && !value.ne) || (Boolean(value.en) && Boolean(value.ne)), "Complete both languages or leave both blank");

function record(formData: FormData) { return Object.fromEntries(formData.entries()); }
function localized(raw: Record<string, FormDataEntryValue>, name: string) { return { en: String(raw[`${name}_en`] ?? ""), ne: String(raw[`${name}_ne`] ?? "") }; }
function imageFrom(raw: Record<string, FormDataEntryValue>) {
  const file = raw.image;
  if (!(file instanceof File) || file.size === 0) return null;
  const extension = IMAGE_TYPES.get(file.type);
  if (!extension || file.size > MAX_IMAGE_SIZE) return "invalid" as const;
  return { file, extension };
}
function refreshGallery() {
  revalidatePath("/admin");
  revalidatePath("/admin/gallery");
  for (const locale of ["en", "ne"]) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/gallery`);
  }
}


export async function saveGalleryCollection(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"saveGalleryCollection");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const raw = record(formData);
  const parsed = z.object({
    id: z.string().uuid().optional(),
    visible: z.string().optional(),
    hidden_status: z.enum(["draft", "archived"]),
    display_order: z.coerce.number().int().min(0).max(999),
    celebration_date: z.union([z.string().date(), z.literal("")]),
    title: requiredLocalized,
    caption: optionalLocalized,
  }).safeParse({
    ...raw,
    id: raw.id || undefined,
    title: localized(raw, "title"),
    caption: localized(raw, "caption"),
  });
  if (!parsed.success) redirect("/admin/gallery?status=invalid");
  const { id, visible, hidden_status, ...content } = parsed.data;
  const status = contentStatus(visible === "on", hidden_status);
  const supabase = await createServerSupabaseClient();
  const result = id
    ? await supabase.from("gallery_collections").update({ ...content, status, created_by: admin.id }).eq("id", id).select("id").single()
    : await supabase.from("gallery_collections").insert({ ...content, status, created_by: admin.id }).select("id").single();
  if (result.error || !result.data) redirect("/admin/gallery?status=error");
  refreshGallery();
  await finishReview(formData);
  redirect("/admin/gallery?status=saved");
}

export async function saveGalleryPhoto(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"saveGalleryPhoto");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const raw = record(formData);
  const parsed = z.object({
    id: z.string().uuid().optional(),
    collection_id: z.string().uuid(),
    display_order: z.coerce.number().int().min(0).max(999),
    alt_text: requiredLocalized,
  }).safeParse({ ...raw, id: raw.id || undefined, alt_text: localized(raw, "alt_text") });
  if (!parsed.success) redirect("/admin/gallery?status=invalid");
  const image = imageFrom(raw);
  if (image === "invalid") redirect("/admin/gallery?status=invalid-image");
  const supabase = await createServerSupabaseClient();
  const existing = parsed.data.id
    ? await supabase.from("gallery_items").select("image_path,collection_id").eq("id", parsed.data.id).single()
    : { data: null, error: null };
  if (existing.error || (existing.data && existing.data.collection_id !== parsed.data.collection_id)) redirect("/admin/gallery?status=error");
  if (!image && !existing.data?.image_path) redirect("/admin/gallery?status=invalid-image");

  let uploadedPath: string | null = null;
  if (image) {
    uploadedPath = `gallery/${randomUUID()}.${image.extension}`;
    const { error } = await supabase.storage.from("temple-media").upload(uploadedPath, image.file, { contentType: image.file.type, upsert: false });
    if (error) redirect("/admin/gallery?status=upload-error");
  }
  const payload = {
    collection_id: parsed.data.collection_id,
    image_path: (uploadedPath ?? existing.data?.image_path)!,
    alt_text: parsed.data.alt_text,
    display_order: parsed.data.display_order,
    created_by: admin.id,
  };
  const result = parsed.data.id
    ? await supabase.from("gallery_items").update(payload).eq("id", parsed.data.id).select("id").single()
    : await supabase.from("gallery_items").insert(payload).select("id").single();
  if (result.error || !result.data) {
    if (uploadedPath) await supabase.storage.from("temple-media").remove([uploadedPath]);
    redirect("/admin/gallery?status=error");
  }
  if (uploadedPath && existing.data?.image_path && existing.data.image_path !== uploadedPath) {
    await supabase.storage.from("temple-media").remove([existing.data.image_path]);
  }
  refreshGallery();
  await finishReview(formData);
  redirect("/admin/gallery?status=saved");
}

export async function deleteGalleryPhoto(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"deleteGalleryPhoto");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const parsed = z.object({ id: z.string().uuid() }).safeParse(record(formData));
  if (!parsed.success) redirect("/admin/gallery?status=invalid");
  const supabase = await createServerSupabaseClient();
  const existing = await supabase.from("gallery_items").select("image_path").eq("id", parsed.data.id).single();
  if (existing.error) redirect("/admin/gallery?status=error");
  const { error } = await supabase.from("gallery_items").delete().eq("id", parsed.data.id);
  if (error) redirect("/admin/gallery?status=error");
  await supabase.storage.from("temple-media").remove([existing.data.image_path]);
  refreshGallery();
  redirect("/admin/gallery?status=deleted");
}

export async function deleteGalleryCollection(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"deleteGalleryCollection");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const parsed = z.object({ id: z.string().uuid() }).safeParse(record(formData));
  if (!parsed.success) redirect("/admin/gallery?status=invalid");
  const supabase = await createServerSupabaseClient();
  const photos = await supabase.from("gallery_items").select("image_path").eq("collection_id", parsed.data.id);
  if (photos.error) redirect("/admin/gallery?status=error");
  const { error } = await supabase.from("gallery_collections").delete().eq("id", parsed.data.id);
  if (error) redirect("/admin/gallery?status=error");
  const paths = (photos.data ?? []).map((photo) => photo.image_path);
  if (paths.length) await supabase.storage.from("temple-media").remove(paths);
  refreshGallery();
  redirect("/admin/gallery?status=deleted");
}
