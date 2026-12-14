"use client";

import { useState } from "react";
import { CalendarDays, Clock3, Mail, MessageSquareText, Phone } from "lucide-react";
import { updatePoojaRequest } from "@/app/admin/actions";
import type { Localized } from "@/lib/content";

type RequestStatus = "new" | "reviewing" | "accepted" | "declined" | "completed" | "cancelled";

export type PoojaRequest = {
  id: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string | null;
  service_slug: string;
  preferred_date: string;
  notes: string | null;
  locale: "en" | "ne";
  status: RequestStatus;
  admin_response: string | null;
  resolved_at: string | null;
  created_at: string;
};

const closedStatuses = new Set<RequestStatus>(["completed", "declined", "cancelled"]);
const statusLabels: Record<RequestStatus, string> = {
  new: "New",
  reviewing: "In review",
  accepted: "Replied",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled",
};

function ageLabel(createdAt: string, now: string) {
  const days = Math.max(0, Math.floor((new Date(now).getTime() - new Date(createdAt).getTime()) / 86_400_000));
  if (days === 0) return "Received today";
  if (days === 1) return "Received 1 day ago";
  if (days < 30) return `Received ${days} days ago`;
  const months = Math.floor(days / 30);
  return `Received ${months} ${months === 1 ? "month" : "months"} ago`;
}

function preferredDateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

function urgencyLabel(preferredDate: string, now: string, status: RequestStatus) {
  if (closedStatuses.has(status)) return null;
  const today = new Date(`${now.slice(0, 10)}T12:00:00Z`).getTime();
  const preferred = new Date(`${preferredDate}T12:00:00Z`).getTime();
  const days = Math.ceil((preferred - today) / 86_400_000);
  if (days < 0) return "Preferred date passed";
  if (days === 0) return "Preferred date today";
  if (days <= 7) return `${days} ${days === 1 ? "day" : "days"} until preferred date`;
  return null;
}

function serviceName(slug: string, services: Record<string, Localized>) {
  return services[slug]?.en ?? slug.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join(" ");
}

function emailHref(request: PoojaRequest, services: Record<string, Localized>) {
  const subject = `Vermont Hindu Temple: ${serviceName(request.service_slug, services)} request`;
  const body = `Namaste ${request.requester_name},\n\nThank you for contacting Vermont Hindu Temple about your pooja service request for ${preferredDateLabel(request.preferred_date)}.\n\n`;
  return `mailto:${request.requester_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function RequestCard({ request, services, now }: { request: PoojaRequest; services: Record<string, Localized>; now: string }) {
  const urgent = urgencyLabel(request.preferred_date, now, request.status);
  const closed = closedStatuses.has(request.status);
  return <article className={`request-card${urgent ? " urgent" : ""}`}>
    <header className="request-card-head">
      <div>
        <div className="request-badges"><span className={`request-status ${request.status}`}>{statusLabels[request.status]}</span>{urgent && <span className="request-urgent">Urgent · {urgent}</span>}<span className="request-locale">{request.locale === "ne" ? "Nepali form" : "English form"}</span></div>
        <h3 className="serif">{request.requester_name}</h3>
        <p>{serviceName(request.service_slug, services)}</p>
      </div>
      <div className="request-age"><Clock3 size={16} /><span>{ageLabel(request.created_at, now)}</span><small>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }).format(new Date(request.created_at))}</small></div>
    </header>
    <div className="request-details-grid">
      <section className="request-contact" aria-label="Applicant contact information">
        <div><Mail size={17} /><span><small>Email</small><a href={`mailto:${request.requester_email}`}>{request.requester_email}</a></span></div>
        <div><Phone size={17} /><span><small>Phone</small>{request.requester_phone ? <a href={`tel:${request.requester_phone}`}>{request.requester_phone}</a> : <em>Not provided</em>}</span></div>
        <div><CalendarDays size={17} /><span><small>Preferred date</small><strong>{preferredDateLabel(request.preferred_date)}</strong></span></div>
      </section>
      <section className="request-comment" aria-label="Applicant comment">
        <div className="request-comment-title"><MessageSquareText size={18} /><strong>How can we help?</strong></div>
        <p>{request.notes || "No additional comment was provided."}</p>
      </section>
    </div>
    <form action={updatePoojaRequest} className="request-response-form">
      <input type="hidden" name="id" value={request.id} />
      <div className="field">
        <label htmlFor={`response-${request.id}`}>Admin response note</label>
        <textarea id={`response-${request.id}`} name="admin_response" defaultValue={request.admin_response ?? ""} maxLength={2000} placeholder="Record what was discussed or the response that was sent…" />
        <span className="field-help">This is an internal record. Use “Email applicant” to send the actual response.</span>
      </div>
      <div className="request-actions">
        <a className="button secondary" href={emailHref(request, services)}><Mail size={16} />Email applicant</a>
        {!closed && request.status === "new" && <button className="button secondary" type="submit" name="status" value="reviewing">Start review</button>}
        {!closed && <button className="button gold" type="submit" name="status" value="accepted">Mark replied</button>}
        {!closed && <button className="button" type="submit" name="status" value="completed">Complete</button>}
        {!closed && <button className="button secondary" type="submit" name="status" value="declined">Decline</button>}
        {closed && <button className="button secondary" type="submit" name="status" value={request.status}>Save note</button>}
        {closed && <button className="button" type="submit" name="status" value="reviewing">Reopen request</button>}
      </div>
    </form>
  </article>;
}

function EmptyRequests({ completed }: { completed: boolean }) {
  return <div className="request-empty"><span aria-hidden="true">{completed ? "✓" : "ॐ"}</span><h3 className="serif">{completed ? "No completed requests yet" : "You’re all caught up"}</h3><p>{completed ? "Completed, declined, and cancelled requests will be kept here." : "New pooja requests will appear here as soon as they are submitted."}</p></div>;
}

export function PoojaRequestInbox({ requests, services, now }: { requests: PoojaRequest[]; services: Record<string, Localized>; now: string }) {
  const [view, setView] = useState<"active" | "completed">("active");
  const active = requests.filter((request) => !closedStatuses.has(request.status));
  const completed = requests.filter((request) => closedStatuses.has(request.status));
  const shown = view === "active" ? active : completed;

  return <section className="request-inbox">
    <div className="request-tabs" role="tablist" aria-label="Pooja request sections">
      <button type="button" role="tab" aria-selected={view === "active"} onClick={() => setView("active")}><span>New & active</span><b>{active.length}</b></button>
      <button type="button" role="tab" aria-selected={view === "completed"} onClick={() => setView("completed")}><span>Completed</span><b>{completed.length}</b></button>
    </div>
    <div className="request-list" role="tabpanel">
      {shown.length ? shown.map((request) => <RequestCard key={request.id} request={request} services={services} now={now} />) : <EmptyRequests completed={view === "completed"} />}
    </div>
  </section>;
}
