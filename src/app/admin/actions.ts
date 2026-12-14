"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import {gate,finishReview} from "@/lib/staff-drafts";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { contentStatus, normalizeSlug } from "@/lib/admin-content";

const idSchema = z.string().uuid().optional();
const localized = z.object({ en: z.string().trim().min(1).max(5000), ne: z.string().trim().min(1).max(5000) });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal(""));
const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const dateTime = z.string().min(1).transform((value, context) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) { context.addIssue({ code: "custom", message: "Invalid date and time" }); return z.NEVER; }
  return parsed.toISOString();
});

function values(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

function translated(raw: Record<string, FormDataEntryValue>, prefix: string) {
  return { en: String(raw[`${prefix}_en`] ?? ""), ne: String(raw[`${prefix}_ne`] ?? "") };
}

function parseOrRedirect<T>(schema: z.ZodType<T>, input: unknown, target: string): T {
  const result = schema.safeParse(input);
  if (!result.success) redirect(`${target}?status=invalid`);
  return result.data;
}

function localizedValue(raw: Record<string, FormDataEntryValue>, prefix: string, target: string) {
  return parseOrRedirect(localized, translated(raw, prefix), target);
}

function targetFor(entity: string) {
  if (entity === "schedule" || entity === "schedule_exception") return "/admin/schedule";
  if (["event", "announcement", "service"].includes(entity)) return "/admin/content";
  return "/admin/settings";
}

function refreshPublic() {
  revalidatePath("/admin");
  for (const locale of ["en", "ne"]) {
    for (const path of ["", "/schedule", "/events", "/announcements", "/services", "/visit", "/gallery", "/team"]) revalidatePath(`/${locale}${path}`);
  }
}



export async function saveAdminContent(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"saveAdminContent");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const raw = values(formData);
  const entityResult = z.enum(["schedule", "schedule_exception", "event", "announcement", "service", "settings"]).safeParse(raw.entity);
  if (!entityResult.success) redirect("/admin?status=invalid");
  const entity = entityResult.data;
  const target = targetFor(entity);
  const id = parseOrRedirect(idSchema, raw.id || undefined, target);
  const supabase = await createServerSupabaseClient();

  let error: { message: string } | null = null;

  if (entity === "schedule") {
    const parsed = parseOrRedirect(z.object({ weekday: z.coerce.number().int().min(0).max(6), starts_at: time.refine(Boolean), ends_at: time, display_order: z.coerce.number().int().min(0).max(999), active: z.string().optional() }), raw, target);
    const payload = { weekday: parsed.weekday, title: localizedValue(raw, "title", target), starts_at: parsed.starts_at, ends_at: parsed.ends_at || null, display_order: parsed.display_order, active: parsed.active === "on", created_by: admin.id };
    const result = id ? await supabase.from("schedules").update(payload).eq("id", id).select("id").single() : await supabase.from("schedules").insert(payload).select("id").single();
    error = result.error;
  } else if (entity === "schedule_exception") {
    const parsed = parseOrRedirect(z.object({ exception_date: z.string().date(), closed: z.string().optional(), starts_at: time, ends_at: time }), raw, target);
    const payload = { exception_date: parsed.exception_date, title: localizedValue(raw, "title", target), details: localizedValue(raw, "details", target), closed: parsed.closed === "on", starts_at: parsed.starts_at || null, ends_at: parsed.ends_at || null, created_by: admin.id };
    const result = id ? await supabase.from("schedule_exceptions").update(payload).eq("id", id).select("id").single() : await supabase.from("schedule_exceptions").insert(payload).select("id").single();
    error = result.error;
  } else if (entity === "event") {
    const parsed = parseOrRedirect(z.object({ slug, starts_at: dateTime, ends_at: z.union([dateTime, z.literal("")]), visible: z.string().optional(), hidden_status: z.enum(["draft", "archived"]) }), { ...raw, slug: normalizeSlug(String(raw.slug ?? "")) }, target);
    const status = contentStatus(parsed.visible === "on", parsed.hidden_status);
    const payload = { slug: parsed.slug, title: localizedValue(raw, "title", target), summary: localizedValue(raw, "summary", target), details: localizedValue(raw, "details", target), location: localizedValue(raw, "location", target), starts_at: parsed.starts_at, ends_at: parsed.ends_at || null, status, published_at: status === "published" ? new Date().toISOString() : null, created_by: admin.id };
    const result = id ? await supabase.from("events").update(payload).eq("id", id).select("id").single() : await supabase.from("events").insert(payload).select("id").single();
    error = result.error;
  } else if (entity === "announcement") {
    const optionalDate = z.union([dateTime, z.literal("")]);
    const parsed = parseOrRedirect(z.object({ severity: z.enum(["info", "important", "emergency"]), visible: z.string().optional(), hidden_status: z.enum(["draft", "archived"]), visible_from: optionalDate, visible_until: optionalDate }), raw, target);
    const status = contentStatus(parsed.visible === "on", parsed.hidden_status);
    const payload = { title: localizedValue(raw, "title", target), body: localizedValue(raw, "body", target), severity: parsed.severity, status, visible_from: parsed.visible_from || null, visible_until: parsed.visible_until || null, created_by: admin.id };
    const result = id ? await supabase.from("announcements").update(payload).eq("id", id).select("id").single() : await supabase.from("announcements").insert(payload).select("id").single();
    error = result.error;
  } else if (entity === "service") {
    const parsed = parseOrRedirect(z.object({ slug, active: z.string().optional(), display_order: z.coerce.number().int().min(0).max(999) }), { ...raw, slug: normalizeSlug(String(raw.slug ?? "")) }, target);
    const payload = { slug: parsed.slug, title: localizedValue(raw, "title", target), summary: localizedValue(raw, "summary", target), active: parsed.active === "on", display_order: parsed.display_order, created_by: admin.id };
    const result = id ? await supabase.from("services").update(payload).eq("id", id).select("id").single() : await supabase.from("services").insert(payload).select("id").single();
    error = result.error;
  } else {
    const parsed = parseOrRedirect(z.object({ phone: z.string().trim().max(30), public_email: z.union([z.string().email(), z.literal("")]), map_embed_url: z.union([z.string().url(), z.literal("")]) }), raw, target);
    const payload = { temple_name: localizedValue(raw, "temple_name", target), address: localizedValue(raw, "address", target), visitor_guide: localizedValue(raw, "visitor_guide", target), phone: parsed.phone || null, public_email: parsed.public_email || null, map_embed_url: parsed.map_embed_url || null, updated_by: admin.id };
    const result = await supabase.from("temple_settings").upsert({ id: true, ...payload }).select("id").single();
    error = result.error;
  }

  if (error) redirect(`${targetFor(entity)}?status=error`);
  refreshPublic();
  revalidatePath(targetFor(entity));
  await finishReview(formData);
  redirect(`${targetFor(entity)}?status=saved`);
}

export async function deleteAdminContent(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"deleteAdminContent");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const raw = values(formData);
  const entity = z.enum(["schedule", "schedule_exception", "event", "announcement", "service"]).parse(raw.entity);
  const id = z.string().uuid().parse(raw.id);
  const table = ({ schedule: "schedules", schedule_exception: "schedule_exceptions", event: "events", announcement: "announcements", service: "services" } as const)[entity];
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) redirect(`${targetFor(entity)}?status=error`);
  refreshPublic();
  revalidatePath(targetFor(entity));
  redirect(`${targetFor(entity)}?status=deleted`);
}

export async function updatePoojaRequest(formData: FormData) {
  const admin = await requireAdmin();
  await gate(admin,formData,"updatePoojaRequest");
  if (admin.demo) redirect("/admin/login?error=not-configured");
  const parsed = z.object({
    id: z.string().uuid(),
    status: z.enum(["new", "reviewing", "accepted", "declined", "completed", "cancelled"]),
    admin_response: z.string().trim().max(2000),
  }).parse(values(formData));
  const resolved = ["declined", "completed", "cancelled"].includes(parsed.status);
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("pooja_requests").update({
    status: parsed.status,
    admin_response: parsed.admin_response || null,
    resolved_at: resolved ? new Date().toISOString() : null,
  }).eq("id", parsed.id).select("id").single();
  if (error || !data) redirect("/admin/requests?status=error");
  revalidatePath("/admin");
  revalidatePath("/admin/requests");
  await finishReview(formData);
  redirect("/admin/requests?status=saved");
}
