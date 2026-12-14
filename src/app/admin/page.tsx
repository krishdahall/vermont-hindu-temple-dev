import { sectionAllowed } from "@/lib/staff";
import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import type { Localized } from "@/lib/content";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { formatTime } from "@/lib/temple-data";

type DashboardSchedule = {
  id: string;
  weekday: number;
  title: Localized;
  starts_at: string;
  active: boolean;
};

type DashboardEvent = {
  id: string;
  title: Localized;
  starts_at: string;
  status: "draft" | "published" | "archived";
};

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function eventDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(new Date(value));
}

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  if (admin.role !== "Owner")
    return (
      <AdminShell admin={admin}>
        <div className="eyebrow">{admin.role}</div>
        <h1 className="serif admin-title">Namaste, {admin.name}</h1>
        <p>Your workspace</p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))",
            gap: 16,
            marginTop: 20,
          }}
        >
          {Object.entries({
            schedule: "Schedule",
            content: "Events & notices",
            team: "Our Team",
            gallery: "Gallery",
            requests: "Service requests",
            settings: "Settings",
            drafts: "Draft reviews",
            users: "Staff & Permissions",
            logs: "Activity log",
            analytics: "Analytics & Impact",
          })
            .filter(([k]) => sectionAllowed(admin, k))
            .map(([k, label]) => (
              <Link
                key={k}
                className="admin-content-section"
                href={"/admin/" + k}
              >
                {label}
              </Link>
            ))}
        </div>
      </AdminShell>
    );
  const supabase = await createServerSupabaseClient();
  const now = new Date().toISOString();
  const [requests, notices, schedules, events, gallery, team] =
    await Promise.all([
      supabase
        .from("pooja_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
      supabase
        .from("announcements")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("schedules")
        .select("id,weekday,title,starts_at,active")
        .order("weekday")
        .order("display_order"),
      supabase
        .from("events")
        .select("id,title,starts_at,status")
        .gte("starts_at", now)
        .order("starts_at"),
      supabase
        .from("gallery_collections")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("team_members")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ]);
  const scheduleRows = (schedules.data ?? []) as DashboardSchedule[];
  const eventRows = (events.data ?? []) as DashboardEvent[];

  return (
    <AdminShell admin={admin}>
      <header className="admin-dashboard-hero">
        <div>
          <div className="eyebrow">Overview</div>
          <h1 className="serif admin-title">Namaste, {admin.name}</h1>
          <p>Here is the current state of the temple website.</p>
        </div>
        <nav className="admin-quick-actions" aria-label="Quick actions">
          <Link href="/admin/requests">Review requests</Link>
          <Link href="/admin/schedule">Edit schedule</Link>
          <Link href="/admin/content">Manage content</Link>
          <Link href="/admin/gallery">Manage gallery</Link>
          <Link href="/en">View website</Link>
        </nav>
      </header>
      <div className="stats">
        <Link className="stat admin-stat-link" href="/admin/requests">
          <span>New service requests</span>
          <b>{requests.count ?? 0}</b>
          <small>Awaiting review</small>
          <em>Open inbox</em>
        </Link>
        <Link
          className="stat admin-stat-link"
          href="/admin/content#admin-events"
        >
          <span>Upcoming events</span>
          <b>{eventRows.length}</b>
          <small>All future dates</small>
          <em>Manage events</em>
        </Link>
        <Link
          className="stat admin-stat-link"
          href="/admin/content#admin-announcements"
        >
          <span>Published notices</span>
          <b>{notices.count ?? 0}</b>
          <small>Visible when in date range</small>
          <em>Manage notices</em>
        </Link>
      </div>
      <div className="stats compact">
        <Link className="stat admin-stat-link" href="/admin/gallery">
          <span>Published gallery collections</span>
          <b>{gallery.count ?? 0}</b>
          <small>Celebrations visible to visitors</small>
          <em>Manage gallery</em>
        </Link>
        <Link className="stat admin-stat-link" href="/admin/team">
          <span>Published team profiles</span>
          <b>{team.count ?? 0}</b>
          <small>Visible to visitors</small>
          <em>Manage team</em>
        </Link>
      </div>
      <div className="admin-dashboard-section-title">
        <div>
          <span className="admin-section-kicker">Website content</span>
          <h2 className="serif">What visitors will see</h2>
        </div>
        <p>Review the current schedule and upcoming events at a glance.</p>
      </div>
      <div className="admin-overview-grid">
        <section className="form-card admin-overview-card">
          <div className="admin-overview-heading">
            <div>
              <div className="eyebrow">Recurring worship</div>
              <h2 className="serif">Weekly schedule</h2>
            </div>
            <Link className="text-link" href="/admin/schedule">
              Manage schedule
            </Link>
          </div>
          {scheduleRows.length ? (
            <div className="admin-overview-list">
              {scheduleRows.map((item) => (
                <div className="admin-overview-row" key={item.id}>
                  <div>
                    <strong>{weekdays[item.weekday]}</strong>
                    <span>{item.title.en}</span>
                  </div>
                  <div className="admin-overview-meta">
                    <b>{formatTime(item.starts_at)}</b>
                    {!item.active && (
                      <span className="admin-status muted-status">Hidden</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty">
              <p>No weekly schedule has been added yet.</p>
              <Link className="button small" href="/admin/schedule">
                Add schedule
              </Link>
            </div>
          )}
        </section>
        <section className="form-card admin-overview-card">
          <div className="admin-overview-heading">
            <div>
              <div className="eyebrow">Calendar</div>
              <h2 className="serif">Upcoming events</h2>
            </div>
            <Link className="text-link" href="/admin/content">
              Manage events
            </Link>
          </div>
          {eventRows.length ? (
            <div className="admin-overview-list">
              {eventRows.map((item) => (
                <div className="admin-overview-row" key={item.id}>
                  <div>
                    <strong>{item.title.en}</strong>
                    <span>{eventDate(item.starts_at)}</span>
                  </div>
                  <span className={`admin-status ${item.status}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty">
              <p>No upcoming events have been added yet.</p>
              <Link className="button small" href="/admin/content">
                Add event
              </Link>
            </div>
          )}
        </section>
      </div>
      <section className="form-card admin-launch-card">
        <h2 className="serif">Launch checklist</h2>
        <p className="muted">
          Replace pending address, contact details, schedules, events, and
          services with temple-approved information.
        </p>
        <div className="notice">
          Online donations remain intentionally marked coming soon.
        </div>
      </section>
    </AdminShell>
  );
}
