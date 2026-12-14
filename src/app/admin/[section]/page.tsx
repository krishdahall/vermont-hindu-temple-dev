import {sectionAllowed,can} from "@/lib/staff";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ContentEditor, FutureSection, ScheduleEditor, SettingsEditor } from "@/components/admin-editors";
import { PoojaRequestInbox, type PoojaRequest } from "@/components/pooja-request-inbox";
import { GalleryEditor, TeamEditor, type GalleryAdminCollection, type GalleryAdminPhoto, type TeamAdminMember } from "@/components/media-admin-editors";
import type { Localized } from "@/lib/content";
import { requireAdmin } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase-server";

const sections = {
  schedule: ["Schedule", "Manage weekly worship times and date-specific closures or changes."],
  content: ["Events, notices & services", "Publish bilingual events, announcements, and temple services."],
  gallery: ["Gallery", "Publish and organize photos from temple celebrations and community life."],
  team: ["Our Team", "Create and organize bilingual profiles for temple leaders and volunteers."],
  requests: ["Service requests", "Review and respond to pooja requests."],
  donations: ["Donations", "Review payment records after online giving launches."],
  settings: ["Temple settings", "Update contact details, visitor information, and the official address."],
} as const;

type Props = { params: Promise<{ section: string }>; searchParams: Promise<{ status?: string }> };

export default async function AdminSectionPage({ params, searchParams }: Props) {
  const { section } = await params;
  const { status } = await searchParams;
  if (!(section in sections)) notFound();
  const admin = await requireAdmin();
  if(!sectionAllowed(admin,section)) notFound();
  const [title, body] = sections[section as keyof typeof sections];
  const supabase = await createServerSupabaseClient();
  let editor: React.ReactNode;

  if (section === "schedule") {
    const [schedules, exceptions] = await Promise.all([
      supabase.from("schedules").select("*").order("weekday").order("display_order"),
      supabase.from("schedule_exceptions").select("*").order("exception_date"),
    ]);
    editor = <ScheduleEditor schedules={schedules.data ?? []} exceptions={exceptions.data ?? []} />;
  } else if (section === "content") {
    const [events, announcements, services] = await Promise.all([
      supabase.from("events").select("*").order("starts_at"),
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
      supabase.from("services").select("*").order("display_order"),
    ]);
    editor = <ContentEditor permissions={admin.permissions} events={events.data ?? []} announcements={announcements.data ?? []} services={services.data ?? []} />;
  } else if (section === "settings") {
    const { data } = await supabase.from("temple_settings").select("*").maybeSingle();
    editor = <SettingsEditor settings={data} />;
  } else if (section === "gallery") {
    const [collectionsResult, photosResult] = await Promise.all([
      supabase.from("gallery_collections").select("*").order("display_order").order("celebration_date", { ascending: false }),
      supabase.from("gallery_items").select("id,collection_id,image_path,alt_text,display_order").order("display_order").order("created_at"),
    ]);
    const photos = (photosResult.data ?? []).map((photo) => ({ ...photo, image_url: supabase.storage.from("temple-media").getPublicUrl(photo.image_path).data.publicUrl }));
    const photosByCollection = new Map<string, GalleryAdminPhoto[]>();
    for (const photo of photos) {
      const group = photosByCollection.get(photo.collection_id) ?? [];
      group.push(photo as GalleryAdminPhoto);
      photosByCollection.set(photo.collection_id, group);
    }
    const collections = (collectionsResult.data ?? []).map((collection) => ({
      ...collection,
      photos: photosByCollection.get(collection.id) ?? [],
    })) as GalleryAdminCollection[];
    editor = <GalleryEditor collections={collections} />;
  } else if (section === "team") {
    const { data } = await supabase.from("team_members").select("*").order("display_order").order("created_at");
    const members = (data ?? []).map((member) => ({ ...member, image_url: member.image_path ? supabase.storage.from("temple-media").getPublicUrl(member.image_path).data.publicUrl : null })) as TeamAdminMember[];
    editor = <TeamEditor members={members} />;
  } else if (section === "requests") {
    const [requests, services] = await Promise.all([
      supabase.from("pooja_requests").select("id,requester_name,requester_email,requester_phone,service_slug,preferred_date,notes,locale,status,admin_response,resolved_at,created_at").order("created_at", { ascending: false }),
      supabase.from("services").select("slug,title"),
    ]);
    const serviceTitles = Object.fromEntries((services.data ?? []).map((service) => [service.slug, service.title as Localized]));
    editor = <PoojaRequestInbox requests={(requests.data ?? []) as PoojaRequest[]} services={serviceTitles} now={new Date().toISOString()} />;
  } else {
    editor = <FutureSection section={section as "donations" | "users"} />;
  }

  const failed = status === "error" || status === "invalid";
  return <AdminShell admin={admin}><div className="eyebrow">Content management</div><h1 className="serif admin-title">{title}</h1><p className="muted">{body}</p>{status && <div className={failed || status.includes("error") || status === "invalid-image" ? "notice error" : "notice success"} role="status">{status === "saved" ? "Changes saved and the public website was refreshed." : status === "deleted" ? "Item deleted and the public website was refreshed." : status === "invalid-image" ? "Choose a JPEG, PNG, or WebP image no larger than 6 MB." : status === "upload-error" ? "The photo could not be uploaded. Confirm the Storage migration and try again." : status === "invalid" ? "Check the highlighted fields and try again. Complete required fields in both languages." : "The change could not be saved. Check the fields and try again."}</div>}{!can(admin,"publish")&&section!=="requests"&&<p className="notice">Saving sends a private draft for review. Only a publisher can apply it to the website.</p>}<div data-delete={can(admin,"delete")&&can(admin,"publish")} data-archive={can(admin,"archive")} className="admin-editor-stack">{editor}</div></AdminShell>;
}
