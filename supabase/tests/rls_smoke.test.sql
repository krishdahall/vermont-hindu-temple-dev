begin;
select plan(21);

select ok(relrowsecurity, 'RLS enabled on admin_profiles') from pg_class where oid = 'public.admin_profiles'::regclass;
select ok(relrowsecurity, 'RLS enabled on pooja_requests') from pg_class where oid = 'public.pooja_requests'::regclass;
select ok(relrowsecurity, 'RLS enabled on donations') from pg_class where oid = 'public.donations'::regclass;
select ok(relrowsecurity, 'RLS enabled on events') from pg_class where oid = 'public.events'::regclass;
select ok(relrowsecurity, 'RLS enabled on gallery_items') from pg_class where oid = 'public.gallery_items'::regclass;
select ok(relrowsecurity, 'RLS enabled on gallery_collections') from pg_class where oid = 'public.gallery_collections'::regclass;
select ok(relrowsecurity, 'RLS enabled on team_members') from pg_class where oid = 'public.team_members'::regclass;
select ok(has_table_privilege('anon', 'public.events', 'select'), 'anon can select public events');
select ok(has_table_privilege('anon', 'public.gallery_items', 'select'), 'anon can select published gallery items');
select isnt(has_table_privilege('anon', 'public.gallery_items', 'insert'), true, 'anon cannot upload gallery records');
select ok(has_table_privilege('anon', 'public.gallery_collections', 'select'), 'anon can select published gallery collections');
select isnt(has_table_privilege('anon', 'public.gallery_collections', 'insert'), true, 'anon cannot create gallery collections');
select ok(has_table_privilege('anon', 'public.team_members', 'select'), 'anon can select published team profiles');
select isnt(has_table_privilege('anon', 'public.team_members', 'insert'), true, 'anon cannot create team profiles');
select isnt(has_table_privilege('anon', 'public.pooja_requests', 'select'), true, 'anon cannot read requests');
select isnt(has_table_privilege('anon', 'public.pooja_requests', 'insert'), true, 'anon cannot insert directly into requests');
select isnt(has_function_privilege('anon', 'public.consume_rate_limit(text,text,integer,integer)', 'execute'), true, 'anon cannot call rate limiter');
select matches(pg_get_functiondef('private.staff_allowed(text)'::regprocedure), 'p.active', 'role checks require an active admin profile');
select doesnt_match(pg_get_functiondef('private.has_role(public.admin_role[])'::regprocedure), 'aal2', 'password-only policy does not require MFA assurance');
select isnt(has_function_privilege('authenticated', 'private.delete_expired_pooja_requests()', 'execute'), true, 'admins cannot bypass request retention controls');
select is((select public from storage.buckets where id = 'temple-media'), true, 'temple media bucket is publicly readable');

select * from finish();
rollback;
