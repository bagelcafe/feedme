-- Saved articles: a snapshot of a converted article, owned by one user.
-- One row per (user, url); saving the same url again updates the row.

create table public.saved_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text not null,
  author text,
  host text not null,
  markdown text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, url)
);

-- The list reads one user's rows, newest first.
create index saved_articles_user_updated_idx
  on public.saved_articles (user_id, updated_at desc);

alter table public.saved_articles enable row level security;

revoke all on public.saved_articles from anon, authenticated;
grant select, insert, delete on public.saved_articles to authenticated;
grant update (url, title, author, host, markdown) on public.saved_articles to authenticated;

create policy "saved_articles_select_own" on public.saved_articles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_articles_insert_own" on public.saved_articles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_update_own" on public.saved_articles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_delete_own" on public.saved_articles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Saving again moves updated_at forward, which puts the article back on top of the list.
create trigger saved_articles_set_updated_at
  before update on public.saved_articles
  for each row execute function private.set_updated_at();
