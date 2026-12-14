create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image_path text not null unique,
  title jsonb not null default '{"en":"","ne":""}'::jsonb,
  caption jsonb not null default '{"en":"","ne":""}'::jsonb,
  alt_text jsonb not null,
  celebration_date date,
  status public.publication_status not null default 'draft',
  display_order integer not null default 0 check (display_order between 0 and 999),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(title) = 'object' and jsonb_typeof(caption) = 'object' and jsonb_typeof(alt_text) = 'object')
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  role jsonb not null,
  bio jsonb not null,
  image_path text unique,
  status public.publication_status not null default 'draft',
  display_order integer not null default 0 check (display_order between 0 and 999),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(role) = 'object' and jsonb_typeof(bio) = 'object')
);

create trigger set_updated_at before update on public.gallery_items for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.team_members for each row execute function private.set_updated_at();

alter table public.gallery_items enable row level security;
alter table public.team_members enable row level security;

revoke all on public.gallery_items, public.team_members from anon, authenticated;
grant select on public.gallery_items, public.team_members to anon, authenticated;
grant insert, update, delete on public.gallery_items, public.team_members to authenticated;

create policy "published gallery is readable" on public.gallery_items for select to anon, authenticated using (status = 'published');
create policy "published team is readable" on public.team_members for select to anon, authenticated using (status = 'published');
create policy "admins manage gallery" on public.gallery_items for all to authenticated
  using (private.has_role(array['owner','priest','board']::public.admin_role[]))
  with check (private.has_role(array['owner','priest','board']::public.admin_role[]));
create policy "admins manage team" on public.team_members for all to authenticated
  using (private.has_role(array['owner','priest','board']::public.admin_role[]))
  with check (private.has_role(array['owner','priest','board']::public.admin_role[]));

create index gallery_items_public_order_idx on public.gallery_items (display_order, celebration_date desc) where status = 'published';
create index team_members_public_order_idx on public.team_members (display_order, created_at) where status = 'published';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('temple-media', 'temple-media', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "admins upload temple media" on storage.objects for insert to authenticated
  with check (bucket_id = 'temple-media' and private.has_role(array['owner','priest','board']::public.admin_role[]));
create policy "admins update temple media" on storage.objects for update to authenticated
  using (bucket_id = 'temple-media' and private.has_role(array['owner','priest','board']::public.admin_role[]))
  with check (bucket_id = 'temple-media' and private.has_role(array['owner','priest','board']::public.admin_role[]));
create policy "admins delete temple media" on storage.objects for delete to authenticated
  using (bucket_id = 'temple-media' and private.has_role(array['owner','priest','board']::public.admin_role[]));
