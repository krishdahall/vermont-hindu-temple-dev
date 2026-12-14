create extension if not exists pgcrypto;
create extension if not exists pg_cron with schema extensions;

create type public.admin_role as enum ('owner', 'priest', 'board');
create type public.publication_status as enum ('draft', 'published', 'archived');
create type public.request_status as enum ('new', 'reviewing', 'accepted', 'declined', 'completed', 'cancelled');
create type public.donation_frequency as enum ('once', 'monthly');

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 100),
  role public.admin_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.temple_settings (
  id boolean primary key default true check (id),
  temple_name jsonb not null default '{"en":"Vermont Hindu Temple","ne":"भर्मन्ट हिन्दू मन्दिर"}'::jsonb,
  address jsonb not null default '{"en":"Official address pending","ne":"आधिकारिक ठेगाना आउन बाँकी"}'::jsonb,
  phone text,
  public_email text,
  map_embed_url text,
  visitor_guide jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  constraint localized_temple_name check (temple_name ? 'en' and temple_name ? 'ne')
);

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6),
  title jsonb not null,
  starts_at time not null,
  ends_at time,
  display_order integer not null default 0,
  active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_schedule_title check (title ? 'en' and title ? 'ne')
);

create table public.schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  exception_date date not null,
  title jsonb not null,
  details jsonb not null default '{}'::jsonb,
  closed boolean not null default false,
  starts_at time,
  ends_at time,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exception_date, title),
  constraint localized_exception_title check (title ? 'en' and title ? 'ne')
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title jsonb not null,
  summary jsonb not null,
  details jsonb not null default '{}'::jsonb,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location jsonb not null default '{}'::jsonb,
  status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_event_title check (title ? 'en' and title ? 'ne'),
  constraint event_time_order check (ends_at is null or ends_at > starts_at)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  body jsonb not null,
  severity text not null default 'info' check (severity in ('info', 'important', 'emergency')),
  status public.publication_status not null default 'draft',
  visible_from timestamptz,
  visible_until timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_announcement check (title ? 'en' and title ? 'ne' and body ? 'en' and body ? 'ne'),
  constraint announcement_time_order check (visible_until is null or visible_from is null or visible_until > visible_from)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title jsonb not null,
  summary jsonb not null,
  active boolean not null default true,
  display_order integer not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_service check (title ? 'en' and title ? 'ne' and summary ? 'en' and summary ? 'ne')
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  kind text not null default 'news' check (kind in ('news', 'newsletter')),
  title jsonb not null,
  excerpt jsonb not null,
  content jsonb not null,
  status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_post check (title ? 'en' and title ? 'ne' and excerpt ? 'en' and excerpt ? 'ne' and content ? 'en' and content ? 'ne')
);

create table public.pooja_requests (
  id uuid primary key default gen_random_uuid(),
  requester_name text not null check (char_length(requester_name) between 2 and 100),
  requester_email text not null check (char_length(requester_email) <= 254),
  requester_phone text check (requester_phone is null or char_length(requester_phone) <= 30),
  service_slug text not null,
  preferred_date date not null,
  notes text check (notes is null or char_length(notes) <= 1500),
  locale text not null check (locale in ('en', 'ne')),
  status public.request_status not null default 'new',
  admin_response text check (admin_response is null or char_length(admin_response) <= 2000),
  source_fingerprint text not null,
  consented_at timestamptz not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.donation_tiers (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  amount_cents integer not null check (amount_cents between 500 and 1000000),
  frequency public.donation_frequency not null,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_donation_title check (title ? 'en' and title ? 'ne')
);

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  stripe_subscription_id text,
  stripe_customer_id text,
  donor_email text,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd' check (currency = lower(currency)),
  frequency public.donation_frequency not null,
  payment_status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.rate_limits (
  bucket text not null,
  fingerprint text not null,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (bucket, fingerprint)
);

create or replace function private.has_role(allowed_roles public.admin_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admin_profiles p
    where p.user_id = (select auth.uid())
      and (select auth.jwt() ->> 'aal') = 'aal2'
      and p.active
      and p.role = any(allowed_roles)
  );
$$;
revoke all on function private.has_role(public.admin_role[]) from public;
grant execute on function private.has_role(public.admin_role[]) to authenticated;

create or replace function public.consume_rate_limit(p_bucket text, p_fingerprint text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare current_count integer;
begin
  insert into public.rate_limits as r (bucket, fingerprint, window_start, request_count)
  values (p_bucket, p_fingerprint, now(), 1)
  on conflict (bucket, fingerprint) do update
  set request_count = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.request_count + 1 end,
      window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning request_count into current_count;
  return current_count <= p_limit;
end;
$$;
revoke all on function public.consume_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to service_role;

create or replace function private.delete_expired_pooja_requests()
returns bigint language sql security definer set search_path = '' as $$
  with deleted as (
    delete from public.pooja_requests
    where status in ('completed', 'cancelled')
      and resolved_at < now() - interval '12 months'
    returning 1
  )
  select count(*) from deleted;
$$;
revoke all on function private.delete_expired_pooja_requests() from public, anon, authenticated;

select cron.schedule(
  'delete-expired-pooja-requests',
  '17 3 * * *',
  'select private.delete_expired_pooja_requests();'
);

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
revoke all on function private.set_updated_at() from public;

do $$ declare table_name text; begin
  foreach table_name in array array['admin_profiles','temple_settings','schedules','schedule_exceptions','events','announcements','services','posts','pooja_requests','donation_tiers','donations']
  loop execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()', table_name); end loop;
end $$;

alter table public.admin_profiles enable row level security;
alter table public.temple_settings enable row level security;
alter table public.schedules enable row level security;
alter table public.schedule_exceptions enable row level security;
alter table public.events enable row level security;
alter table public.announcements enable row level security;
alter table public.services enable row level security;
alter table public.posts enable row level security;
alter table public.pooja_requests enable row level security;
alter table public.donation_tiers enable row level security;
alter table public.donations enable row level security;
alter table public.stripe_webhook_events enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.temple_settings, public.schedules, public.schedule_exceptions, public.events, public.announcements, public.services, public.posts, public.donation_tiers to anon, authenticated;
grant select, insert, update, delete on public.admin_profiles, public.temple_settings, public.schedules, public.schedule_exceptions, public.events, public.announcements, public.services, public.posts, public.pooja_requests, public.donation_tiers, public.donations to authenticated;
grant select on public.audit_log to authenticated;

create policy "public settings are readable" on public.temple_settings for select to anon, authenticated using (true);
create policy "active schedules are readable" on public.schedules for select to anon, authenticated using (active);
create policy "schedule exceptions are readable" on public.schedule_exceptions for select to anon, authenticated using (true);
create policy "published events are readable" on public.events for select to anon, authenticated using (status = 'published');
create policy "published announcements are readable" on public.announcements for select to anon, authenticated using (status = 'published' and (visible_from is null or visible_from <= now()) and (visible_until is null or visible_until > now()));
create policy "active services are readable" on public.services for select to anon, authenticated using (active);
create policy "published posts are readable" on public.posts for select to anon, authenticated using (status = 'published');
create policy "active donation tiers are readable" on public.donation_tiers for select to anon, authenticated using (active);

create policy "admins can read own profile" on public.admin_profiles for select to authenticated using (user_id = (select auth.uid()) or private.has_role(array['owner']::public.admin_role[]));
create policy "owners manage profiles" on public.admin_profiles for all to authenticated using (private.has_role(array['owner']::public.admin_role[])) with check (private.has_role(array['owner']::public.admin_role[]));

create policy "owners manage settings" on public.temple_settings for all to authenticated using (private.has_role(array['owner']::public.admin_role[])) with check (private.has_role(array['owner']::public.admin_role[]));
create policy "priests manage schedules" on public.schedules for all to authenticated using (private.has_role(array['owner','priest']::public.admin_role[])) with check (private.has_role(array['owner','priest']::public.admin_role[]));
create policy "priests manage exceptions" on public.schedule_exceptions for all to authenticated using (private.has_role(array['owner','priest']::public.admin_role[])) with check (private.has_role(array['owner','priest']::public.admin_role[]));
create policy "priests manage events" on public.events for all to authenticated using (private.has_role(array['owner','priest']::public.admin_role[])) with check (private.has_role(array['owner','priest']::public.admin_role[]));
create policy "board manages announcements" on public.announcements for all to authenticated using (private.has_role(array['owner','board']::public.admin_role[])) with check (private.has_role(array['owner','board']::public.admin_role[]));
create policy "admins manage services" on public.services for all to authenticated using (private.has_role(array['owner','priest','board']::public.admin_role[])) with check (private.has_role(array['owner','priest','board']::public.admin_role[]));
create policy "board manages posts" on public.posts for all to authenticated using (private.has_role(array['owner','board']::public.admin_role[])) with check (private.has_role(array['owner','board']::public.admin_role[]));
create policy "admins manage requests" on public.pooja_requests for all to authenticated using (private.has_role(array['owner','priest','board']::public.admin_role[])) with check (private.has_role(array['owner','priest','board']::public.admin_role[]));
create policy "board manages donation tiers" on public.donation_tiers for all to authenticated using (private.has_role(array['owner','board']::public.admin_role[])) with check (private.has_role(array['owner','board']::public.admin_role[]));
create policy "board reads donations" on public.donations for select to authenticated using (private.has_role(array['owner','board']::public.admin_role[]));
create policy "owners read audit log" on public.audit_log for select to authenticated using (private.has_role(array['owner']::public.admin_role[]));

create index events_published_starts_at_idx on public.events (starts_at) where status = 'published';
create index announcements_visible_idx on public.announcements (visible_from, visible_until) where status = 'published';
create index pooja_requests_status_created_idx on public.pooja_requests (status, created_at desc);
create index donations_created_idx on public.donations (created_at desc);
create index audit_log_created_idx on public.audit_log (created_at desc);

insert into public.temple_settings (id) values (true) on conflict do nothing;
