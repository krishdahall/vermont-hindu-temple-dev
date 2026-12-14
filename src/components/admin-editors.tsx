import { deleteAdminContent, saveAdminContent } from "@/app/admin/actions";
import { DeleteSubmitButton } from "@/components/delete-submit-button";
import { BilingualFields, TranslationAssistant } from "@/components/translation-assistant";
import type { Localized } from "@/lib/content";

type Schedule = { id: string; weekday: number; title: Localized; starts_at: string; ends_at: string | null; display_order: number; active: boolean };
type Exception = { id: string; exception_date: string; title: Localized; details: Localized; closed: boolean; starts_at: string | null; ends_at: string | null };
type Event = { id: string; slug: string; title: Localized; summary: Localized; details: Localized; starts_at: string; ends_at: string | null; location: Localized; status: string };
type Announcement = { id: string; title: Localized; body: Localized; severity: string; status: string; visible_from: string | null; visible_until: string | null };
type Service = { id: string; slug: string; title: Localized; summary: Localized; active: boolean; display_order: number };
type Settings = { temple_name: Localized; address: Localized; phone: string | null; public_email: string | null; map_embed_url: string | null; visitor_guide: Localized } | null;

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dateTimeLocal = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  const part = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}T${part(date.getHours())}:${part(date.getMinutes())}`;
};

function DeleteForm({ entity, id }: { entity: string; id: string }) {
  return <form action={deleteAdminContent}><input type="hidden" name="entity" value={entity} /><input type="hidden" name="id" value={id} /><DeleteSubmitButton /></form>;
}

function EditorCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <details className="admin-editor-card"><summary>{title}</summary><div className="admin-editor-body">{children}</div></details>;
}

type ContentStatus = "published" | "draft" | "archived";
type ContentGroupTone = ContentStatus | "visible" | "hidden";

const statusSections: Array<{ status: ContentStatus; title: string; description: string; emptyText: string }> = [
  { status: "published", title: "Published", description: "Visible on the public website", emptyText: "Nothing is published yet." },
  { status: "draft", title: "Drafts", description: "Hidden while you finish editing", emptyText: "No drafts right now." },
  { status: "archived", title: "Archived", description: "Hidden items kept for reference", emptyText: "No archived items." },
];

function StatusGroup({ tone, title, description, count, children, emptyText, defaultOpen = true }: { tone: ContentGroupTone; title: string; description: string; count: number; children: React.ReactNode; emptyText: string; defaultOpen?: boolean }) {
  return <details className={`admin-content-group ${tone}`} open={defaultOpen}>
    <summary>
      <span className="admin-content-group-copy"><strong>{title}</strong><small>{description}</small></span>
      <span className={`admin-status ${tone}`}>{count}</span>
    </summary>
    <div className="admin-content-group-items">
      {count > 0 ? children : <p className="admin-content-group-empty">{emptyText}</p>}
    </div>
  </details>;
}

function ScheduleForm({ item }: { item?: Schedule }) {
  return <form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="schedule" />{item && <input type="hidden" name="id" value={item.id} />}<TranslationAssistant fields={[{ name: "title", label: "Worship title" }]} /><div className="field"><label>Weekday</label><select name="weekday" defaultValue={item?.weekday ?? 0}>{days.map((day, index) => <option value={index} key={day}>{day}</option>)}</select></div><div className="field"><label>Display order</label><input name="display_order" type="number" min="0" max="999" defaultValue={item?.display_order ?? 0} required /></div><BilingualFields name="title" label="Worship title" value={item?.title} /><div className="field"><label>Starts</label><input name="starts_at" type="time" defaultValue={item?.starts_at?.slice(0,5) ?? ""} required /></div><div className="field"><label>Ends (optional)</label><input name="ends_at" type="time" defaultValue={item?.ends_at?.slice(0,5) ?? ""} /></div><label className="check-field"><input name="active" type="checkbox" defaultChecked={item?.active ?? true} /> Visible on public site</label><div className="field full"><button className="button" type="submit">{item ? "Save schedule" : "Add schedule"}</button></div></form>;
}

function ExceptionForm({ item }: { item?: Exception }) {
  return <form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="schedule_exception" />{item && <input type="hidden" name="id" value={item.id} />}<TranslationAssistant fields={[{ name: "title", label: "Notice title" }, { name: "details", label: "Details" }]} /><div className="field full"><label>Date</label><input name="exception_date" type="date" defaultValue={item?.exception_date ?? ""} required /></div><BilingualFields name="title" label="Notice title" value={item?.title} /><BilingualFields name="details" label="Details" value={item?.details} multiline /><div className="field"><label>Starts (optional)</label><input name="starts_at" type="time" defaultValue={item?.starts_at?.slice(0,5) ?? ""} /></div><div className="field"><label>Ends (optional)</label><input name="ends_at" type="time" defaultValue={item?.ends_at?.slice(0,5) ?? ""} /></div><label className="check-field"><input name="closed" type="checkbox" defaultChecked={item?.closed ?? false} /> Temple closed</label><div className="field full"><button className="button" type="submit">{item ? "Save exception" : "Add exception"}</button></div></form>;
}

export function ScheduleEditor({ schedules, exceptions }: { schedules: Schedule[]; exceptions: Exception[] }) {
  const activeSchedules = schedules.filter((item) => item.active);
  const hiddenSchedules = schedules.filter((item) => !item.active);
  const today = new Date().toISOString().slice(0, 10);
  const upcomingExceptions = exceptions.filter((item) => item.exception_date >= today);
  const pastExceptions = exceptions.filter((item) => item.exception_date < today);

  return <>
    <nav className="admin-content-jump" aria-label="Schedule sections">
      <span>Jump to</span>
      <a href="#admin-weekly-schedule">Weekly schedule <b>{schedules.length}</b></a>
      <a href="#admin-special-dates">Special dates <b>{exceptions.length}</b></a>
    </nav>
    <section className="admin-content-section" id="admin-weekly-schedule">
      <div className="admin-content-section-head">
        <div><span className="admin-section-kicker">01 · Recurring worship</span><h2 className="serif">Weekly schedule</h2><p>Set the temple’s regular weekly worship times and choose what appears publicly.</p></div>
        <span className="admin-section-total">{schedules.length} saved</span>
      </div>
      <div className="admin-create-card"><EditorCard title="＋ Add a weekly time"><ScheduleForm /></EditorCard></div>
      <div className="admin-saved-heading"><strong>Saved weekly times</strong><span>Visible and hidden entries are kept separate.</span></div>
      <div className="admin-content-groups">
        <StatusGroup tone="visible" title="Visible" description="Shown on the public schedule page" emptyText="No visible weekly times yet." count={activeSchedules.length}>
          {activeSchedules.map((item) => <EditorCard key={item.id} title={`${days[item.weekday]} · ${item.title.en}`}><ScheduleForm item={item} /><DeleteForm entity="schedule" id={item.id} /></EditorCard>)}
        </StatusGroup>
        <StatusGroup tone="hidden" title="Hidden" description="Saved without showing publicly" emptyText="No hidden weekly times." defaultOpen={false} count={hiddenSchedules.length}>
          {hiddenSchedules.map((item) => <EditorCard key={item.id} title={`${days[item.weekday]} · ${item.title.en}`}><ScheduleForm item={item} /><DeleteForm entity="schedule" id={item.id} /></EditorCard>)}
        </StatusGroup>
      </div>
    </section>
    <section className="admin-content-section" id="admin-special-dates">
      <div className="admin-content-section-head">
        <div><span className="admin-section-kicker">02 · One-time changes</span><h2 className="serif">Special dates</h2><p>Add closures, holiday hours, or one-day changes to the regular schedule.</p></div>
        <span className="admin-section-total">{exceptions.length} saved</span>
      </div>
      <div className="admin-create-card"><EditorCard title="＋ Add a special date"><ExceptionForm /></EditorCard></div>
      <div className="admin-saved-heading"><strong>Saved date changes</strong><span>Past entries remain available for reference.</span></div>
      <div className="admin-content-groups">
        <StatusGroup tone="visible" title="Current & upcoming" description="Today and future schedule changes" emptyText="No upcoming schedule changes." count={upcomingExceptions.length}>
          {upcomingExceptions.map((item) => <EditorCard key={item.id} title={`${item.exception_date} · ${item.title.en}`}><ExceptionForm item={item} /><DeleteForm entity="schedule_exception" id={item.id} /></EditorCard>)}
        </StatusGroup>
        <StatusGroup tone="hidden" title="Past dates" description="Previous changes kept for reference" emptyText="No past schedule changes." defaultOpen={false} count={pastExceptions.length}>
          {pastExceptions.map((item) => <EditorCard key={item.id} title={`${item.exception_date} · ${item.title.en}`}><ExceptionForm item={item} /><DeleteForm entity="schedule_exception" id={item.id} /></EditorCard>)}
        </StatusGroup>
      </div>
    </section>
  </>;
}

function EventForm({ item }: { item?: Event }) {
  const visible = item?.status === "published";
  const hiddenStatus = item?.status === "archived" ? "archived" : "draft";
  return <form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="event" />{item && <input type="hidden" name="id" value={item.id} />}<TranslationAssistant fields={[{ name: "title", label: "Title" }, { name: "summary", label: "Summary" }, { name: "details", label: "Details" }, { name: "location", label: "Location" }]} /><div className="field"><label>Web address</label><input name="slug" defaultValue={item?.slug ?? ""} placeholder="community-prayer-evening" maxLength={100} required /><span className="field-help">A short name for this event’s link. Spaces and capitals are fixed automatically.</span></div><div className="field"><label>When hidden</label><select name="hidden_status" defaultValue={hiddenStatus}><option value="draft">Keep as draft</option><option value="archived">Archive</option></select><span className="field-help">Applies when “Visible on public site” is unchecked.</span></div><label className="check-field full"><input name="visible" type="checkbox" defaultChecked={visible} /> Visible on public site</label><BilingualFields name="title" label="Title" value={item?.title} /><BilingualFields name="summary" label="Summary" value={item?.summary} multiline /><BilingualFields name="details" label="Details" value={item?.details} multiline /><BilingualFields name="location" label="Location" value={item?.location} /><div className="field"><label>Starts</label><input name="starts_at" type="datetime-local" defaultValue={dateTimeLocal(item?.starts_at ?? null)} required /></div><div className="field"><label>Ends (optional)</label><input name="ends_at" type="datetime-local" defaultValue={dateTimeLocal(item?.ends_at ?? null)} /></div><div className="field full"><button className="button" type="submit">{item ? "Save event" : "Add event"}</button></div></form>;
}

function AnnouncementForm({ item }: { item?: Announcement }) {
  const visible = item?.status === "published";
  const hiddenStatus = item?.status === "archived" ? "archived" : "draft";
  return <form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="announcement" />{item && <input type="hidden" name="id" value={item.id} />}<TranslationAssistant fields={[{ name: "title", label: "Title" }, { name: "body", label: "Message" }]} /><div className="field"><label>Severity</label><select name="severity" defaultValue={item?.severity ?? "info"}><option value="info">Information</option><option value="important">Important</option><option value="emergency">Emergency</option></select></div><div className="field"><label>When hidden</label><select name="hidden_status" defaultValue={hiddenStatus}><option value="draft">Keep as draft</option><option value="archived">Archive</option></select><span className="field-help">Applies when “Visible on public site” is unchecked.</span></div><label className="check-field full"><input name="visible" type="checkbox" defaultChecked={visible} /> Visible on public site</label><BilingualFields name="title" label="Title" value={item?.title} /><BilingualFields name="body" label="Message" value={item?.body} multiline /><div className="field"><label>Visible from (optional)</label><input name="visible_from" type="datetime-local" defaultValue={dateTimeLocal(item?.visible_from ?? null)} /><span className="field-help">Published notices remain hidden until this time.</span></div><div className="field"><label>Visible until (optional)</label><input name="visible_until" type="datetime-local" defaultValue={dateTimeLocal(item?.visible_until ?? null)} /><span className="field-help">Leave blank to keep the published notice visible.</span></div><div className="field full"><button className="button" type="submit">{item ? "Save announcement" : "Add announcement"}</button></div></form>;
}

function ServiceForm({ item }: { item?: Service }) {
  return <form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="service" />{item && <input type="hidden" name="id" value={item.id} />}<TranslationAssistant fields={[{ name: "title", label: "Title" }, { name: "summary", label: "Description" }]} /><div className="field"><label>Web address</label><input name="slug" defaultValue={item?.slug ?? ""} placeholder="home-pooja" required /><span className="field-help">A short name for this service’s link. Spaces and capitals are fixed automatically.</span></div><div className="field"><label>Display order</label><input name="display_order" type="number" min="0" max="999" defaultValue={item?.display_order ?? 0} required /></div><BilingualFields name="title" label="Title" value={item?.title} /><BilingualFields name="summary" label="Description" value={item?.summary} multiline /><label className="check-field"><input name="active" type="checkbox" defaultChecked={item?.active ?? true} /> Visible on public site</label><div className="field full"><button className="button" type="submit">{item ? "Save service" : "Add service"}</button></div></form>;
}

export function ContentEditor({ events, announcements, services,permissions }: {permissions:string[]; events: Event[]; announcements: Announcement[]; services: Service[] }) {
  return <>
    <nav className="admin-content-jump" aria-label="Content sections">
      <span>Jump to</span>
      {permissions.includes("event")&&<a href="#admin-events">Events <b>{events.length}</b></a>}
      {permissions.includes("announcement")&&<a href="#admin-announcements">Announcements <b>{announcements.length}</b></a>}
      {permissions.includes("service")&&<a href="#admin-services">Temple services <b>{services.length}</b></a>}
    </nav>
    {permissions.includes("event")&&<section className="admin-content-section" id="admin-events">
      <div className="admin-content-section-head">
        <div><span className="admin-section-kicker">01 · Calendar</span><h2 className="serif">Events</h2><p>Plan and publish upcoming celebrations, gatherings, and programs.</p></div>
        <span className="admin-section-total">{events.length} saved</span>
      </div>
      <div className="admin-create-card"><EditorCard title="＋ Create a new event"><EventForm /></EditorCard></div>
      <div className="admin-saved-heading"><strong>Saved events</strong><span>Choose a status to view and edit its items.</span></div>
      <div className="admin-content-groups">
        {statusSections.map((section) => {
          const matchingEvents = events.filter((item) => item.status === section.status);
          return <StatusGroup key={section.status} tone={section.status} title={section.title} description={section.description} emptyText={section.emptyText} defaultOpen={section.status !== "archived"} count={matchingEvents.length}>
            {matchingEvents.map((item) => <EditorCard key={item.id} title={item.title.en}><EventForm item={item} /><DeleteForm entity="event" id={item.id} /></EditorCard>)}
          </StatusGroup>;
        })}
      </div>
    </section>}
    {permissions.includes("announcement")&&<section className="admin-content-section" id="admin-announcements">
      <div className="admin-content-section-head">
        <div><span className="admin-section-kicker">02 · Notices</span><h2 className="serif">Announcements</h2><p>Share timely updates and important messages across the public website.</p></div>
        <span className="admin-section-total">{announcements.length} saved</span>
      </div>
      <div className="admin-create-card"><EditorCard title="＋ Create a new announcement"><AnnouncementForm /></EditorCard></div>
      <div className="admin-saved-heading"><strong>Saved announcements</strong><span>Choose a status to view and edit its items.</span></div>
      <div className="admin-content-groups">
        {statusSections.map((section) => {
          const matchingAnnouncements = announcements.filter((item) => item.status === section.status);
          return <StatusGroup key={section.status} tone={section.status} title={section.title} description={section.description} emptyText={section.emptyText} defaultOpen={section.status !== "archived"} count={matchingAnnouncements.length}>
            {matchingAnnouncements.map((item) => <EditorCard key={item.id} title={item.title.en}><AnnouncementForm item={item} /><DeleteForm entity="announcement" id={item.id} /></EditorCard>)}
          </StatusGroup>;
        })}
      </div>
    </section>}
    {permissions.includes("service")&&<section className="admin-content-section" id="admin-services">
      <div className="admin-content-section-head">
        <div><span className="admin-section-kicker">03 · Offerings</span><h2 className="serif">Temple services</h2><p>Manage the pooja and blessing options visitors can request.</p></div>
        <span className="admin-section-total">{services.length} saved</span>
      </div>
      <div className="admin-create-card"><EditorCard title="＋ Create a new service"><ServiceForm /></EditorCard></div>
      <div className="admin-saved-heading"><strong>Saved services</strong><span>Open a group to view and edit its services.</span></div>
      <div className="admin-content-groups">
        <StatusGroup tone="visible" title="Visible" description="Available on the public services page" emptyText="No visible services yet." count={services.filter((item) => item.active).length}>
          {services.filter((item) => item.active).map((item) => <EditorCard key={item.id} title={item.title.en}><ServiceForm item={item} /><DeleteForm entity="service" id={item.id} /></EditorCard>)}
        </StatusGroup>
        <StatusGroup tone="hidden" title="Hidden" description="Saved without showing on the public website" emptyText="No hidden services." defaultOpen={false} count={services.filter((item) => !item.active).length}>
          {services.filter((item) => !item.active).map((item) => <EditorCard key={item.id} title={item.title.en}><ServiceForm item={item} /><DeleteForm entity="service" id={item.id} /></EditorCard>)}
        </StatusGroup>
      </div>
    </section>}
  </>;
}

export function SettingsEditor({ settings }: { settings: Settings }) {
  return <section className="form-card"><form action={saveAdminContent} className="form-grid"><input type="hidden" name="entity" value="settings" /><TranslationAssistant fields={[{ name: "temple_name", label: "Temple name" }, { name: "address", label: "Address" }, { name: "visitor_guide", label: "Visitor guide" }]} /><BilingualFields name="temple_name" label="Temple name" value={settings?.temple_name} /><BilingualFields name="address" label="Address" value={settings?.address} multiline /><BilingualFields name="visitor_guide" label="Visitor guide" value={settings?.visitor_guide} multiline /><div className="field"><label>Public phone</label><input name="phone" type="tel" defaultValue={settings?.phone ?? ""} /></div><div className="field"><label>Public email</label><input name="public_email" type="email" defaultValue={settings?.public_email ?? ""} /></div><div className="field full"><label>Public map URL</label><input name="map_embed_url" type="url" defaultValue={settings?.map_embed_url ?? ""} placeholder="https://maps.google.com/..." /></div><div className="field full"><button className="button" type="submit">Save temple settings</button></div></form></section>;
}

export function FutureSection({ section }: { section: "donations" | "users" }) {
  const copy = { donations: ["Online donations are currently marked coming soon, so no payment-management controls are shown.", "Stripe backend code remains dormant."], users: ["This installation intentionally has one owner account.", "Additional role management can be added later."] }[section];
  return <section className="form-card future-card"><div className="eyebrow">Planned next</div><h2 className="serif">Not active yet</h2><p className="muted">{copy[0]}</p><div className="notice">{copy[1]}</div></section>;
}
