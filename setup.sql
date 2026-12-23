-- Kör en gång i ett nytt Supabase-projekt.
begin;
create table public.editors (
  id uuid primary key references auth.users(id) on delete cascade
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  published_at timestamptz,
  data jsonb not null check (jsonb_typeof(data)='object')
);
create index posts_by_date on public.posts(published_at desc,id);
alter table public.editors enable row level security;
alter table public.posts enable row level security;
revoke all on public.editors,public.posts from anon,authenticated,public;
grant select on public.editors to authenticated;
grant select on public.posts to anon,authenticated;
grant insert,update,delete on public.posts to authenticated;
create policy own_membership on public.editors for select to authenticated
  using (id=(select auth.uid()));
create policy published on public.posts for select to anon,authenticated
  using (published_at is not null);
create policy editorial on public.posts for all to authenticated
  using (exists(select 1 from public.editors where id=(select auth.uid())))
  with check (exists(select 1 from public.editors where id=(select auth.uid())));
commit;
