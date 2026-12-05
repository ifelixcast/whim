-- Safe to run more than once. Run in the Supabase SQL editor. Friend requests between people.
-- One row per pair: requester_id asked, addressee_id answers. 'accepted' = friends.

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

-- Only one row per pair, whichever direction the request went.
create unique index if not exists friendships_pair_key
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

alter table public.friendships enable row level security;

-- You can see rows you're part of.
drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

-- You can only send requests as yourself, and they start as pending.
drop policy if exists "send friend requests as yourself" on public.friendships;
create policy "send friend requests as yourself" on public.friendships
  for insert to authenticated
  with check ((select auth.uid()) = requester_id and status = 'pending');

-- Only the person who was asked can accept.
drop policy if exists "addressee accepts" on public.friendships;
create policy "addressee accepts" on public.friendships
  for update to authenticated
  using ((select auth.uid()) = addressee_id)
  with check ((select auth.uid()) = addressee_id);

-- Either person can decline, cancel or unfriend.
drop policy if exists "either side removes friendship" on public.friendships;
create policy "either side removes friendship" on public.friendships
  for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
