alter table public.admin_profiles
 add column username text unique check(username ~ '^[a-z0-9_-]{3,48}$'),
 add column preset text not null default 'Viewer' check(preset in ('Owner','Trusted Admin','Admin','Editor','Viewer')),
 add column permissions text[] not null default '{}',
 add column staff_status text not null default 'active' check(staff_status in ('active','suspended','former')),
 add column expires_at timestamptz,
 add column must_change boolean not null default true,
 add column valid_after timestamptz,
 add column login_at timestamptz;
update public.admin_profiles set preset='Owner',must_change=false where role='owner';
update public.admin_profiles set preset='Editor',permissions=case when role='priest' then array['schedule','event','service','gallery','team','publish','requests','analytics'] else array['announcement','gallery','team','publish','requests','analytics'] end,must_change=false where role<>'owner';
alter table public.admin_profiles add constraint owner_match check ((preset='Owner')=(role='owner'));
revoke insert,update,delete on public.admin_profiles from authenticated,anon;
drop policy "owners manage profiles" on public.admin_profiles;
create function private.staff_allowed(cap text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.admin_profiles p where p.user_id=auth.uid() and p.active and p.staff_status='active'
 and (p.expires_at is null or p.expires_at>now()) and not p.must_change
 and (p.valid_after is null or exists(select from auth.sessions s where s.user_id=p.user_id and s.id::text=auth.jwt()->>'session_id' and s.created_at>p.valid_after))
 and (p.preset='Owner' or (cap=any(p.permissions) and (cap not in ('staff','logs') or p.preset='Trusted Admin'))))
$$;
revoke all on function private.staff_allowed(text) from public,anon;
grant execute on function private.staff_allowed(text) to authenticated;
create or replace function private.has_role(allowed_roles public.admin_role[]) returns boolean language sql stable security definer set search_path='' as $$
 select 'owner'::public.admin_role=any(allowed_roles) and private.staff_allowed('owner')
$$;
create or replace function public.can_view_impact() returns boolean language sql stable security definer set search_path='' as $$ select private.staff_allowed('analytics') $$;
create function public.staff_session_valid() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.admin_profiles p where p.user_id=auth.uid() and p.active and p.staff_status='active' and (p.expires_at is null or p.expires_at>now())
 and (p.valid_after is null or exists(select from auth.sessions s where s.user_id=p.user_id and s.id::text=auth.jwt()->>'session_id' and s.created_at>p.valid_after)))
$$;
revoke all on function public.staff_session_valid() from public,anon;
grant execute on function public.staff_session_valid() to authenticated;
drop policy "owners read audit log" on public.audit_log;
create policy staff_history on public.audit_log for select to authenticated using(private.staff_allowed('logs'));
drop policy "admins manage requests" on public.pooja_requests;
create policy read_inbox on public.pooja_requests for select to authenticated using(private.staff_allowed('requests'));
create policy respond_inbox on public.pooja_requests for update to authenticated using(private.staff_allowed('requests'));
create table public.staff_drafts(id uuid primary key default gen_random_uuid(),author uuid references public.admin_profiles(user_id),kind text not null,fields jsonb not null,created_at timestamptz default now());
alter table public.staff_drafts enable row level security;
revoke all on public.staff_drafts from public,anon,authenticated;
grant all on public.staff_drafts to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('staff-drafts','staff-drafts',false,6291456,array['image/jpeg','image/png','image/webp']);
drop policy "priests manage events" on public.events;
create policy staff_read on public.events for select to authenticated using(private.staff_allowed('event'));
create policy staff_add on public.events for insert to authenticated with check(private.staff_allowed('event') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_edit on public.events for update to authenticated using(private.staff_allowed('event') and private.staff_allowed('publish')) with check(private.staff_allowed('event') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_delete on public.events for delete to authenticated using(private.staff_allowed('event') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "board manages announcements" on public.announcements;
create policy staff_read on public.announcements for select to authenticated using(private.staff_allowed('announcement'));
create policy staff_add on public.announcements for insert to authenticated with check(private.staff_allowed('announcement') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_edit on public.announcements for update to authenticated using(private.staff_allowed('announcement') and private.staff_allowed('publish')) with check(private.staff_allowed('announcement') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_delete on public.announcements for delete to authenticated using(private.staff_allowed('announcement') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "priests manage schedules" on public.schedules;
create policy staff_read on public.schedules for select to authenticated using(private.staff_allowed('schedule'));
create policy staff_add on public.schedules for insert to authenticated with check(private.staff_allowed('schedule') and private.staff_allowed('publish'));
create policy staff_edit on public.schedules for update to authenticated using(private.staff_allowed('schedule') and private.staff_allowed('publish')) with check(private.staff_allowed('schedule') and private.staff_allowed('publish'));
create policy staff_delete on public.schedules for delete to authenticated using(private.staff_allowed('schedule') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "priests manage exceptions" on public.schedule_exceptions;
create policy staff_read on public.schedule_exceptions for select to authenticated using(private.staff_allowed('schedule'));
create policy staff_add on public.schedule_exceptions for insert to authenticated with check(private.staff_allowed('schedule') and private.staff_allowed('publish'));
create policy staff_edit on public.schedule_exceptions for update to authenticated using(private.staff_allowed('schedule') and private.staff_allowed('publish')) with check(private.staff_allowed('schedule') and private.staff_allowed('publish'));
create policy staff_delete on public.schedule_exceptions for delete to authenticated using(private.staff_allowed('schedule') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "admins manage services" on public.services;
create policy staff_read on public.services for select to authenticated using(private.staff_allowed('service'));
create policy staff_add on public.services for insert to authenticated with check(private.staff_allowed('service') and private.staff_allowed('publish'));
create policy staff_edit on public.services for update to authenticated using(private.staff_allowed('service') and private.staff_allowed('publish')) with check(private.staff_allowed('service') and private.staff_allowed('publish'));
create policy staff_delete on public.services for delete to authenticated using(private.staff_allowed('service') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "admins manage gallery" on public.gallery_items;
create policy staff_read on public.gallery_items for select to authenticated using(private.staff_allowed('gallery'));
create policy staff_add on public.gallery_items for insert to authenticated with check(private.staff_allowed('gallery') and private.staff_allowed('publish'));
create policy staff_edit on public.gallery_items for update to authenticated using(private.staff_allowed('gallery') and private.staff_allowed('publish')) with check(private.staff_allowed('gallery') and private.staff_allowed('publish'));
create policy staff_delete on public.gallery_items for delete to authenticated using(private.staff_allowed('gallery') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "admins manage gallery collections" on public.gallery_collections;
create policy staff_read on public.gallery_collections for select to authenticated using(private.staff_allowed('gallery'));
create policy staff_add on public.gallery_collections for insert to authenticated with check(private.staff_allowed('gallery') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_edit on public.gallery_collections for update to authenticated using(private.staff_allowed('gallery') and private.staff_allowed('publish')) with check(private.staff_allowed('gallery') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_delete on public.gallery_collections for delete to authenticated using(private.staff_allowed('gallery') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "admins manage team" on public.team_members;
create policy staff_read on public.team_members for select to authenticated using(private.staff_allowed('team'));
create policy staff_add on public.team_members for insert to authenticated with check(private.staff_allowed('team') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_edit on public.team_members for update to authenticated using(private.staff_allowed('team') and private.staff_allowed('publish')) with check(private.staff_allowed('team') and private.staff_allowed('publish') and (status <> 'archived' or private.staff_allowed('archive')));
create policy staff_delete on public.team_members for delete to authenticated using(private.staff_allowed('team') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "owners manage settings" on public.temple_settings;
create policy staff_read on public.temple_settings for select to authenticated using(private.staff_allowed('settings'));
create policy staff_add on public.temple_settings for insert to authenticated with check(private.staff_allowed('settings') and private.staff_allowed('publish'));
create policy staff_edit on public.temple_settings for update to authenticated using(private.staff_allowed('settings') and private.staff_allowed('publish')) with check(private.staff_allowed('settings') and private.staff_allowed('publish'));
create policy staff_delete on public.temple_settings for delete to authenticated using(private.staff_allowed('settings') and private.staff_allowed('publish') and private.staff_allowed('delete'));
drop policy "admins upload temple media" on storage.objects;
drop policy "admins update temple media" on storage.objects;
drop policy "admins delete temple media" on storage.objects;
create function private.media_allowed(path text) returns boolean language sql stable security definer set search_path='' as $$
 select split_part(path,'/',1) in ('team','gallery') and private.staff_allowed(split_part(path,'/',1)) and private.staff_allowed('publish')
$$;
create policy staff_upload on storage.objects for insert to authenticated with check(bucket_id='temple-media' and private.media_allowed(name));
create policy staff_media_read on storage.objects for select to authenticated using(bucket_id='temple-media' and private.media_allowed(name));
create policy staff_media_delete on storage.objects for delete to authenticated using(bucket_id='temple-media' and private.media_allowed(name) and private.staff_allowed('delete'));
create function private.staff_log() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),case when tg_op='DELETE' then 'delete' when tg_table_name='pooja_requests' then 'request_update' else coalesce(to_jsonb(new)->>'status',case when to_jsonb(new)->>'active'='true' then 'published' when to_jsonb(new)->>'active'='false' then 'hidden' else lower(tg_op) end) end,tg_table_name,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id'));
 return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['schedules','schedule_exceptions','events','announcements','services','temple_settings','gallery_items','gallery_collections','team_members','pooja_requests'] loop
 execute format('create trigger staff_change after insert or update or delete on public.%I for each row when (auth.uid() is not null) execute function private.staff_log()',t);
 end loop;
end $$;
create function public.staff_change(actor uuid,target uuid,op text, payload jsonb) returns void language plpgsql set search_path='' as $$
declare
 a public.admin_profiles; t public.admin_profiles;
 r text:=payload->>'preset'; caps text[]:=array(select jsonb_array_elements_text(payload->'permissions'));
begin
 perform pg_advisory_xact_lock(720164);
 select * into a from public.admin_profiles where user_id=actor for update;
 select * into t from public.admin_profiles where user_id=target for update;
 if actor=target or a.user_id is null or not a.active or a.must_change or a.staff_status<>'active' or a.expires_at<=now()
 or a.preset not in ('Owner','Trusted Admin') or t.preset='Owner' or (op<>'create' and t.user_id is null)
 then raise exception 'Denied'; end if;
 if a.preset='Trusted Admin' and (not ('staff'=any(a.permissions)) or t.preset='Trusted Admin' or not coalesce(t.permissions,'{}')<@a.permissions or not caps<@a.permissions or r='Trusted Admin') then raise exception 'Denied'; end if;
 if op in ('create','edit') then
 if r='Owner' or (r<>'Trusted Admin' and caps && array['staff','logs']) then raise exception 'Denied'; end if;
 if op='create' then
 insert into public.admin_profiles(user_id,role,display_name,username,preset,permissions,expires_at,valid_after)
 values(target,'priest',payload->>'name',payload->>'username',r,caps,(payload->>'expires_at')::timestamptz,now());
 else
 update public.admin_profiles set display_name=payload->>'name',preset=r,permissions=caps,expires_at=(payload->>'expires_at')::timestamptz,valid_after=now() where user_id=target;
 end if;
 elsif op='transfer' and a.preset='Owner' and t.preset='Trusted Admin' and t.active and t.staff_status='active' and not t.must_change and (t.expires_at is null or t.expires_at>now()) then
 update public.admin_profiles set preset='Owner',role='owner',expires_at=null,valid_after=now() where user_id=target;
 update public.admin_profiles set preset='Trusted Admin',role='priest',permissions=caps,valid_after=now() where user_id=actor;
 elsif op in ('active','suspended','former') then
 update public.admin_profiles set active=(op='active'),staff_status=op,valid_after=now() where user_id=target;
 elsif op='reset' then
 update public.admin_profiles set must_change=true,valid_after='infinity' where user_id=target;
 else raise exception 'Denied'; end if;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(actor,op,'staff',target::text);
end $$;
revoke all on function public.staff_change(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.staff_change(uuid,uuid,text,jsonb) to service_role;

-- Only the server Auth Admin API may supply this app_metadata flag.
create function private.require_staff_invitation() returns trigger language plpgsql set search_path='' as $$
begin
 if new.raw_app_meta_data->>'staff_invitation' is distinct from 'true' then
 raise exception 'Staff invitation required';
 end if;
 return new;
end $$;
create trigger require_staff_invitation before insert on auth.users for each row execute function private.require_staff_invitation();
