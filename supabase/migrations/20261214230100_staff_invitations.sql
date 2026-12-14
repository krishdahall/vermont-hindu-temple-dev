create table private.staff_invitations(email text primary key,expires_at timestamptz not null);
create function public.reserve_staff_email(address text) returns void language plpgsql set search_path='' security definer as $$
begin
 delete from private.staff_invitations where expires_at<now();
 insert into private.staff_invitations values(address,now()+interval '2 minutes');
end $$;
revoke all on function public.reserve_staff_email(text) from public,anon,authenticated;
grant execute on function public.reserve_staff_email(text) to service_role;
create or replace function private.require_staff_invitation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from private.staff_invitations where email=new.email and expires_at>now();
 if not found then raise exception 'Staff invitation required';end if;
 return new;
end $$;
