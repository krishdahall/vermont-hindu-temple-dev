create table public.gallery_collections (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  caption jsonb not null default '{"en":"","ne":""}'::jsonb,
  celebration_date date,
  status public.publication_status not null default 'draft',
  display_order integer not null default 0 check (display_order between 0 and 999),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(title) = 'object' and jsonb_typeof(caption) = 'object')
);

alter table public.gallery_items
  add column collection_id uuid references public.gallery_collections(id) on delete cascade;

-- Preserve every existing photo by turning its current card into a one-photo collection.
insert into public.gallery_collections (id, title, caption, celebration_date, status, display_order, created_by, created_at, updated_at)
select id, title, caption, celebration_date, status, display_order, created_by, created_at, updated_at
from public.gallery_items;

update public.gallery_items set collection_id = id where collection_id is null;
alter table public.gallery_items alter column collection_id set not null;

create trigger set_updated_at before update on public.gallery_collections
for each row execute function private.set_updated_at();

alter table public.gallery_collections enable row level security;
revoke all on public.gallery_collections from anon, authenticated;
grant select on public.gallery_collections to anon, authenticated;
grant insert, update, delete on public.gallery_collections to authenticated;

create policy "published gallery collections are readable" on public.gallery_collections
for select to anon, authenticated using (status = 'published');

create policy "admins manage gallery collections" on public.gallery_collections
for all to authenticated
using (private.has_role(array['owner','priest','board']::public.admin_role[]))
with check (private.has_role(array['owner','priest','board']::public.admin_role[]));

drop policy "published gallery is readable" on public.gallery_items;
create policy "published gallery photos are readable" on public.gallery_items
for select to anon, authenticated using (
  exists (
    select 1 from public.gallery_collections
    where gallery_collections.id = gallery_items.collection_id
      and gallery_collections.status = 'published'
  )
);

create index gallery_collections_public_order_idx
on public.gallery_collections (display_order, celebration_date desc)
where status = 'published';

create index gallery_items_collection_order_idx
on public.gallery_items (collection_id, display_order, created_at);
