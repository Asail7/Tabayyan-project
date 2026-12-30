-- 001_init.sql — AI Cybersecurity Triage Platform
-- Run in Supabase SQL editor (or `supabase db push`).

/* ───────────── profiles ───────────── */

create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  locale           text not null default 'ar' check (locale in ('ar', 'en')),
  incident_counter integer not null default 0,
  created_at       timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Users may change ONLY their locale (never the counter).
revoke update on public.profiles from authenticated;
grant  update (locale) on public.profiles to authenticated;

-- Auto-create a profile for every new user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ───────────── incidents (confirmed reports only) ───────────── */

create table public.incidents (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  seq_no      integer not null,                    -- per-user number → "INC-0007"
  group_id    uuid not null,                       -- incidents from the same analysis
  related_to  uuid[] not null default '{}',        -- other incidents in the same group

  -- AI's original classification (immutable)
  ai_type     text not null check (ai_type     in ('phishing','account_compromise','malware','data_breach','suspicious_activity','other')),
  ai_severity text not null check (ai_severity in ('critical','high','medium','low')),
  ai_priority text not null check (ai_priority in ('urgent','high','normal','low')),

  -- Classification approved by the user
  type        text not null check (type     in ('phishing','account_compromise','malware','data_breach','suspicious_activity','other')),
  severity    text not null check (severity in ('critical','high','medium','low')),
  priority    text not null check (priority in ('urgent','high','normal','low')),
  status      text not null default 'open' check (status in ('open','in_progress','resolved')),

  confidence  text not null check (confidence in ('low','medium','high')),
  certainty   text not null check (certainty  in ('confirmed','likely','uncertain')),
  engine      text not null check (engine     in ('ai','fallback')),
  input_kind  text not null check (input_kind in ('suspicious_message','incident_description','both','unclear')),
  language    text not null check (language   in ('ar','en')),

  title        text not null check (char_length(title)   <= 100),
  summary      text not null check (char_length(summary) <= 300),
  explanation  text not null check (char_length(explanation) <= 700),
  relation_note text,

  warning_signs     jsonb not null default '[]',
  affected_assets   jsonb not null default '[]',
  immediate_actions jsonb not null default '[]',
  recommendations   jsonb not null default '[]',
  url_checks        jsonb not null default '[]',

  -- Optional, OFF by default: redacted original text (server stores it only if the user opts in)
  redacted_source text check (redacted_source is null or char_length(redacted_source) <= 8000),

  -- True when the user changed the AI's classification
  user_modified boolean generated always as (
    type <> ai_type or severity <> ai_severity or priority <> ai_priority
  ) stored,

  created_at   timestamptz not null default now(),
  confirmed_at timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (user_id, seq_no)
);

create index incidents_user_created_idx  on public.incidents (user_id, created_at desc);
create index incidents_user_type_idx     on public.incidents (user_id, type);
create index incidents_user_severity_idx on public.incidents (user_id, severity);

alter table public.incidents enable row level security;

create policy "incidents_select_own" on public.incidents
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "incidents_insert_own" on public.incidents
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "incidents_update_own" on public.incidents
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "incidents_delete_own" on public.incidents
  for delete to authenticated using ((select auth.uid()) = user_id);

-- After saving, users may edit only these columns.
revoke update on public.incidents from authenticated;
grant  update (type, severity, priority, status) on public.incidents to authenticated;

/* ───────────── triggers ───────────── */

-- Race-safe per-user sequence number (row lock on the profile).
create or replace function public.assign_incident_seq()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set incident_counter = incident_counter + 1
   where id = new.user_id
  returning incident_counter into new.seq_no;

  if new.seq_no is null then
    raise exception 'profile not found for user %', new.user_id;
  end if;
  return new;
end;
$$;

create trigger incidents_assign_seq
  before insert on public.incidents
  for each row execute function public.assign_incident_seq();

-- Keep the AI's original classification immutable + maintain updated_at.
create or replace function public.incidents_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ai_type is distinct from old.ai_type
     or new.ai_severity is distinct from old.ai_severity
     or new.ai_priority is distinct from old.ai_priority then
    raise exception 'ai_* columns are immutable';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger incidents_before_update
  before update on public.incidents
  for each row execute function public.incidents_before_update();

/* ───────────── dashboard stats (runs under the caller's RLS) ───────────── */

create or replace function public.dashboard_stats(p_days integer default 30)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'total',
      (select count(*) from public.incidents where user_id = (select auth.uid())),
    'critical_or_urgent',
      (select count(*) from public.incidents
        where user_id = (select auth.uid())
          and (severity = 'critical' or priority = 'urgent')),
    'by_type',
      coalesce((select jsonb_object_agg(t.type, t.c)
                  from (select type, count(*) as c from public.incidents
                         where user_id = (select auth.uid()) group by type) t),
               '{}'::jsonb),
    'by_severity',
      coalesce((select jsonb_object_agg(s.severity, s.c)
                  from (select severity, count(*) as c from public.incidents
                         where user_id = (select auth.uid()) group by severity) s),
               '{}'::jsonb),
    'daily',
      coalesce((select jsonb_agg(jsonb_build_object('day', x.d, 'count', x.c) order by x.d)
                  from (select created_at::date as d, count(*) as c
                          from public.incidents
                         where user_id = (select auth.uid())
                           and created_at >= now() - make_interval(days => p_days)
                         group by 1) x),
               '[]'::jsonb)
  );
$$;

grant execute on function public.dashboard_stats(integer) to authenticated;
