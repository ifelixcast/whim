-- Safe to run more than once. Run in the Supabase SQL editor AFTER friends.sql. Direct messages between friends.

create table if not exists public.direct_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz, -- set when the recipient opens the chat
  check (sender_id <> recipient_id)
);

create index if not exists direct_messages_pair_idx
  on public.direct_messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at desc);

alter table public.direct_messages enable row level security;

-- You can read messages you sent or received.
drop policy if exists "read own direct messages" on public.direct_messages;
create policy "read own direct messages" on public.direct_messages
  for select to authenticated
  using ((select auth.uid()) in (sender_id, recipient_id));

-- You can send as yourself, and only to an accepted friend.
drop policy if exists "direct message friends as yourself" on public.direct_messages;
create policy "direct message friends as yourself" on public.direct_messages
  for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = sender_id and f.addressee_id = recipient_id)
          or (f.requester_id = recipient_id and f.addressee_id = sender_id))
    )
  );
-- No update/delete policies: messages can't be edited. Read receipts go through the function below.

-- Marks everything a friend sent you as read. supabase.rpc('mark_read', { p_friend_id })
create or replace function public.mark_read(p_friend_id uuid)
returns void
language sql
security definer set search_path = ''
as $$
  update public.direct_messages
  set read_at = now()
  where recipient_id = (select auth.uid()) and sender_id = p_friend_id and read_at is null;
$$;

-- Lets the app receive new messages live (Supabase Realtime).
do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception when duplicate_object then null; -- already added
end $$;
