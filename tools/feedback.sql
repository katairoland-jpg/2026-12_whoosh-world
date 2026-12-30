-- The table behind "Problem or idea?" (src/report.js). Run once in the SQL editor of a Supabase project.
create table public.whoosh_feedback(
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('bug','idea')),
  words text not null check (char_length(btrim(words)) between 3 and 800),
  shot text check (shot is null or (octet_length(shot) <= 280000 and shot ~ '^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$')),
  info jsonb not null default '{}' check (jsonb_typeof(info) = 'object' and octet_length(info::text) <= 4000),
  status text not null default 'new' check (status in ('new','planned','built','live','no','spam')),
  priority smallint check (priority between 1 and 5),
  note text
);
create index whoosh_feedback_status on public.whoosh_feedback(status, at);
create index whoosh_feedback_at on public.whoosh_feedback(at);

-- Players may only add a report. Nobody can read, change or delete one with the public key.
alter table public.whoosh_feedback enable row level security;
revoke all on public.whoosh_feedback from anon, authenticated;
grant insert (kind, words, shot, info) on public.whoosh_feedback to anon;
create policy "players can send a report" on public.whoosh_feedback for insert to anon
  with check (status = 'new' and priority is null and note is null);

-- Limits against floods, for all senders together. No address of a sender is stored.
create schema if not exists whoosh_private;
revoke all on schema whoosh_private from public, anon, authenticated;
create function whoosh_private.feedback_limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare hour_n int; day_n int; bytes bigint;
begin
  select count(*) filter (where at > now() - interval '1 hour'), count(*) into hour_n, day_n
    from public.whoosh_feedback where at > now() - interval '1 day';
  if hour_n >= 60 or day_n >= 300 then
    raise exception 'too many reports right now' using errcode = 'PT429';
  end if;
  if new.shot is not null then
    select coalesce(sum(octet_length(shot)), 0) into bytes from public.whoosh_feedback;
    if bytes > 200000000 then new.shot := null; end if;
  end if;
  return new;
end $$;
revoke all on function whoosh_private.feedback_limits() from public, anon, authenticated;
create trigger whoosh_feedback_limits before insert on public.whoosh_feedback
  for each row execute function whoosh_private.feedback_limits();

-- The form promises that reports go after 90 days.
create extension if not exists pg_cron;
select cron.schedule('whoosh-feedback-90-days', '17 3 * * *', $$delete from public.whoosh_feedback where at < now() - interval '90 days'$$);
