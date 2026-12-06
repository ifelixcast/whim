-- Safe to run more than once. Run in the Supabase SQL editor AFTER setup.sql, join_events.sql and friends.sql.
-- Fixes the counts behind the leaderboard and the You tab: people who LEFT an event
-- (event_buddies.status = 'left') no longer count as attended.
-- sidequests = activities joined (still in) + activities hosted.

create or replace view public.profile_stats
with (security_invoker = true) as
select
  p.id,
  (select count(*) from public.events e where e.profile_id = p.id) as events_hosted,
  (select count(*) from public.event_buddies b where b.profile_id = p.id and b.status = 'accepted') as events_attended
from public.profiles p;

-- Same definition as before (it reads profile_stats); re-created so it picks up the fix.
create or replace view public.sidequest_leaderboard
with (security_invoker = true) as
select
  p.id as profile_id,
  p.username,
  p.name,
  (s.events_attended + s.events_hosted) as sidequests_went_on,
  -- rank() so people with the same count share a rank (1, 2, 2, 4), instead of an arbitrary order.
  rank() over (order by (s.events_attended + s.events_hosted) desc) as rank
from public.profiles p
join public.profile_stats s on s.id = p.id
where (s.events_attended + s.events_hosted) > 0;

-- The leaderboard shown in the app: you and your accepted friends, ranked among just those
-- people (so your rank is your rank among friends). Everyone is listed, even with 0 sidequests.
-- Reads auth.uid(), so each person gets their own board.
create or replace view public.friends_leaderboard
with (security_invoker = true) as
select
  p.id as profile_id,
  p.username,
  p.name,
  (s.events_attended + s.events_hosted) as sidequests_went_on,
  rank() over (order by (s.events_attended + s.events_hosted) desc) as rank
from public.profiles p
join public.profile_stats s on s.id = p.id
where p.id = (select auth.uid())
   or exists (
     select 1 from public.friendships f
     where f.status = 'accepted'
       and ((f.requester_id = (select auth.uid()) and f.addressee_id = p.id)
         or (f.addressee_id = (select auth.uid()) and f.requester_id = p.id))
   );
