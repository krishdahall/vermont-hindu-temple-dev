create table private.analytics_access (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.analytics_daily (
  day date, locale text, page text, action text, total bigint not null default 1,
  primary key(day,locale,page,action)
);
create table private.analytics_recent (
  minute timestamptz, action text, total bigint not null default 1,
  primary key(minute,action)
);
alter table private.analytics_access enable row level security;
alter table private.analytics_daily enable row level security;
alter table private.analytics_recent enable row level security;
revoke all on private.analytics_access, private.analytics_daily, private.analytics_recent from public, anon, authenticated;

create function public.can_view_impact() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select from private.analytics_access a join public.admin_profiles p using(user_id)
    where a.user_id=auth.uid() and p.active and p.role='owner');
$$;
revoke all on function public.can_view_impact() from public, anon;
grant execute on function public.can_view_impact() to authenticated;

create function public.record_impact(p_locale text,p_page text,p_action text)
returns void language plpgsql security definer set search_path='' as $$
begin
  insert into private.analytics_daily as d(day,locale,page,action)
    values ((now() at time zone 'America/New_York')::date,p_locale,p_page,p_action)
    on conflict(day,locale,page,action) do update set total=d.total+1;
  insert into private.analytics_recent as r(minute,action)
    values(date_trunc('minute',now()),p_action)
    on conflict(minute,action) do update set total=r.total+1;
  delete from private.analytics_recent where minute < now()-interval '10 minutes';
end;
$$;
revoke all on function public.record_impact(text,text,text) from public, anon, authenticated;
grant execute on function public.record_impact(text,text,text) to service_role;

create function public.impact_report(days integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date := (now() at time zone 'America/New_York')::date;
begin
  if not public.can_view_impact() or days is null or days not in (7,30,90) then
    raise insufficient_privilege;
  end if;
  return jsonb_build_object('today',today,'asOf',now(),
    'recent',(select coalesce(sum(total),0) from private.analytics_recent where action='view'
      and minute>=date_trunc('minute',now())-interval '4 minutes'),
    'rows',(select coalesce(jsonb_agg(d),'[]'::jsonb) from private.analytics_daily d where day between today-days+1 and today));
end;
$$;
revoke all on function public.impact_report(integer) from public, anon;
grant execute on function public.impact_report(integer) to authenticated;
