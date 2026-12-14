import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { ui, type Localized } from "@/lib/content";

export type PublicSchedule = { id: string; weekday: number; title: Localized; starts_at: string; ends_at: string | null; display_order: number };
export type PublicException = { id: string; exception_date: string; title: Localized; details: Localized; closed: boolean; starts_at: string | null; ends_at: string | null };
export type PublicEvent = { id: string; slug: string; title: Localized; summary: Localized; details: Localized; starts_at: string; ends_at: string | null; location: Localized };
export type PublicAnnouncement = { id: string; title: Localized; body: Localized; severity: string };
export type PublicService = { id: string; slug: string; title: Localized; summary: Localized; display_order: number };
export type PublicGalleryPhoto = { id: string; image_path: string; image_url: string; alt_text: Localized; display_order: number };
export type PublicGalleryCollection = { id: string; title: Localized; caption: Localized; celebration_date: string | null; display_order: number; photos: PublicGalleryPhoto[] };
export type PublicTeamMember = { id: string; name: string; role: Localized; bio: Localized; image_path: string | null; image_url: string | null; display_order: number };
export type TempleSettings = { temple_name: Localized; address: Localized; phone: string | null; public_email: string | null; map_embed_url: string | null; visitor_guide: Localized };

const fallbackSettings: TempleSettings = {
  temple_name: { en: "Vermont Hindu Temple", ne: "भर्मन्ट हिन्दू मन्दिर" },
  address: ui.location,
  phone: null, public_email: null, map_embed_url: null,
  visitor_guide: { en: "Temple-approved visitor information is coming soon.", ne: "मन्दिरबाट स्वीकृत आगन्तुक जानकारी चाँडै आउँदैछ।" },
};

function publicClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

function completeLocalized(value: Partial<Localized> | null | undefined, fallback: Localized): Localized {
  return { en: value?.en || fallback.en, ne: value?.ne || fallback.ne };
}

export async function getPublicContent() {
  const supabase = publicClient();
  if (!supabase) return fallbackContent();
  try {
    const [schedule, exceptions, events, announcements, services, settings, galleryCollections, galleryPhotos, team] = await Promise.all([
      supabase.from("schedules").select("id,weekday,title,starts_at,ends_at,display_order").order("weekday").order("display_order"),
      supabase.from("schedule_exceptions").select("id,exception_date,title,details,closed,starts_at,ends_at").gte("exception_date", new Date().toISOString().slice(0, 10)).order("exception_date"),
      supabase.from("events").select("id,slug,title,summary,details,starts_at,ends_at,location").gte("starts_at", new Date().toISOString()).order("starts_at"),
      supabase.from("announcements").select("id,title,body,severity").order("visible_from", { ascending: false }),
      supabase.from("services").select("id,slug,title,summary,display_order").order("display_order"),
      supabase.from("temple_settings").select("temple_name,address,phone,public_email,map_embed_url,visitor_guide").maybeSingle(),
      supabase.from("gallery_collections").select("id,title,caption,celebration_date,display_order").order("display_order").order("celebration_date", { ascending: false }),
      supabase.from("gallery_items").select("id,collection_id,image_path,alt_text,display_order").order("display_order").order("created_at"),
      supabase.from("team_members").select("id,name,role,bio,image_path,display_order").order("display_order").order("created_at"),
    ]);
    const coreFailed = [schedule, exceptions, events, announcements, services, settings].some((result) => result.error);
    if (coreFailed) return fallbackContent();
    const hasLiveContent = Boolean(schedule.data?.length || exceptions.data?.length || events.data?.length || announcements.data?.length || services.data?.length || settings.data);
    const galleryPhotosByCollection = new Map<string, PublicGalleryPhoto[]>();
    for (const photo of galleryPhotos.data ?? []) {
      const group = galleryPhotosByCollection.get(photo.collection_id) ?? [];
      group.push({ ...photo, image_url: supabase.storage.from("temple-media").getPublicUrl(photo.image_path).data.publicUrl } as PublicGalleryPhoto);
      galleryPhotosByCollection.set(photo.collection_id, group);
    }
    return {
      live: hasLiveContent,
      schedules: (schedule.data ?? []) as PublicSchedule[],
      exceptions: (exceptions.data ?? []) as PublicException[],
      events: (events.data ?? []) as PublicEvent[],
      announcements: (announcements.data ?? []) as PublicAnnouncement[],
      services: (services.data ?? []) as PublicService[],
      gallery: (galleryCollections.data ?? []).map((collection) => ({
        ...collection,
        photos: galleryPhotosByCollection.get(collection.id) ?? [],
      })).filter((collection) => collection.photos.length > 0) as PublicGalleryCollection[],
      team: (team.data ?? []).map((member) => ({ ...member, image_url: member.image_path ? supabase.storage.from("temple-media").getPublicUrl(member.image_path).data.publicUrl : null })) as PublicTeamMember[],
      settings: settings.data ? {
        ...(settings.data as TempleSettings),
        temple_name: completeLocalized((settings.data as TempleSettings).temple_name, fallbackSettings.temple_name),
        address: completeLocalized((settings.data as TempleSettings).address, fallbackSettings.address),
        visitor_guide: completeLocalized((settings.data as TempleSettings).visitor_guide, fallbackSettings.visitor_guide),
      } : fallbackSettings,
    };
  } catch {
    return fallbackContent();
  }
}

function fallbackContent() {
  return {
    live: false,
    schedules: [] as PublicSchedule[],
    exceptions: [] as PublicException[],
    events: [] as PublicEvent[],
    announcements: [] as PublicAnnouncement[],
    services: [] as PublicService[],
    gallery: [] as PublicGalleryCollection[],
    team: [] as PublicTeamMember[],
    settings: fallbackSettings,
  };
}

export function formatTime(value: string) {
  if (/^\d{1,2}:\d{2}/.test(value)) {
    const [hours, minutes] = value.slice(0, 5).split(":").map(Number);
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(2020, 0, 1, hours, minutes));
  }
  return value;
}
