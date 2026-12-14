-- Password-only administrator access was selected for this deployment.
-- Authorization still requires an active admin profile and an allowed role.
create or replace function private.has_role(allowed_roles public.admin_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admin_profiles p
    where p.user_id = (select auth.uid())
      and p.active
      and p.role = any(allowed_roles)
  );
$$;
revoke all on function private.has_role(public.admin_role[]) from public;
grant execute on function private.has_role(public.admin_role[]) to authenticated;
