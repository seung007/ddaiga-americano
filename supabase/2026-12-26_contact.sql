-- 뛰다가 아메리카노 — 문의 (2026-12-26)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 한 번 실행. 여러 번 돌려도 같은 상태가 되고 쌓인 문의는 그대로 남는다.
-- 문의 화면을 배포하기 전에 돌린다. 안 돌려도 다른 화면은 그대로 돈다(문의만 저장할 수 없다고 나온다).
--
-- 무엇을 하나
--   1. 표 6개. 모두 서버 열쇠(service_role)만 읽고 쓴다. 공개 열쇠로는 아무것도 안 된다
--   2. 쓰기: 문의, 이어 쓴 글. 같은 IP 는 30초에 한 번 (community_gap 과 같은 간격)
--   3. 보기: 비밀번호 확인 시작, 맞았음, 내용 읽기
--   4. 상담 서버(RelayOps)와 주고받기: 가져가기, 답 받기, 분류 기록 받기
--   5. 오래된 개인정보 지우기. /api/keepalive 가 하루 한 번 부른다
--
-- 문의 내용, 답, 분류 기록은 지우지 않는다 (hyun 님 결정). 그래서 서버 열쇠에도 지우기 권한을 주지 않는다.
-- 연락처를 가리는 일은 서버(lib/contact/mask.ts)가 하고, 여기에는 원문과 가린 사본이 함께 들어온다.

begin;

-- ─── 1. 표 ────────────────────────────────────────────────────
create table if not exists public.contact_inquiries (
  id             uuid        primary key default gen_random_uuid(),       -- 상담 서버와의 약속에서 ref
  code           text        not null unique check (code ~ '^[A-Z2-9]{8}$'), -- 문의 번호. 서버가 무작위로 뽑는다
  subject        text        not null check (char_length(subject) between 1 and 160),
  body           text        not null check (char_length(body) between 1 and 4000),
  subject_masked text        not null,
  body_masked    text        not null,
  status         text        not null default 'received' check (status in ('received', 'answered', 'closed')),
  -- 상태를 정한 답의 시각. 답이 순서를 바꿔 도착해도 늦은 답의 상태가 남는다
  status_at      timestamptz,
  created_at     timestamptz not null
);
create index if not exists contact_inquiries_sync_idx on public.contact_inquiries(created_at, id);

create table if not exists public.contact_messages (
  id          uuid        primary key default gen_random_uuid(),
  inquiry_id  uuid        not null references public.contact_inquiries(id) on delete restrict,
  body        text        not null check (char_length(body) between 1 and 4000),
  body_masked text        not null,
  created_at  timestamptz not null
);
create index if not exists contact_messages_sync_idx    on public.contact_messages(created_at, id);
create index if not exists contact_messages_inquiry_idx on public.contact_messages(inquiry_id);

create table if not exists public.contact_replies (
  reply_ref   text        primary key,
  inquiry_id  uuid        not null references public.contact_inquiries(id) on delete restrict,
  body        text        not null check (char_length(body) <= 4000),
  body_masked text        not null,
  created_at  timestamptz not null,
  edited_at   timestamptz,
  deleted     boolean     not null default false,
  -- 고치거나 지우기 전의 내용. [{ body, body_masked, deleted, edited_at }] 오래된 것부터
  history     jsonb       not null default '[]',
  received_at timestamptz not null default now()
);
create index if not exists contact_replies_inquiry_idx on public.contact_replies(inquiry_id);

-- 커뮤니티의 community_private 과 같은 모양. 비밀번호는 문의 줄에만 있고, 이어 쓴 글 줄은 IP 만 둔다
create table if not exists public.contact_private (
  target_type  text        not null check (target_type in ('inquiry', 'message')),
  target_id    uuid        not null,
  ip           inet,
  pw_hash      text,
  pw_fails     int         not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null,
  primary key (target_type, target_id)
);
create index if not exists contact_private_ip_idx on public.contact_private(ip, created_at desc);

create table if not exists public.contact_labels (
  label_ref     text             primary key,
  inquiry_id    uuid             not null references public.contact_inquiries(id) on delete restrict,
  source        text             not null check (source in ('ai', 'human')),
  type          text             not null,
  confidence    double precision check (confidence between 0 and 1),
  rejected      boolean,
  reason        text,
  model_version text,
  category      text,            -- 러닝 쪽 분류. 목록을 아직 정하지 않았다
  created_at    timestamptz      not null,
  received_at   timestamptz      not null default now()
);
create index if not exists contact_labels_inquiry_idx on public.contact_labels(inquiry_id);

create table if not exists public.contact_sync_state (
  id            int         primary key default 1 check (id = 1),
  last_pull_at  timestamptz,
  last_cursor   text,
  last_reply_at timestamptz,
  last_label_at timestamptz
);
insert into public.contact_sync_state(id) values (1) on conflict do nothing;

-- 정책을 두지 않고 권한도 거둔다. Supabase 는 새 표에 공개 열쇠 권한을 기본으로 주기 때문에 둘 다 필요하다
alter table public.contact_inquiries  enable row level security;
alter table public.contact_messages   enable row level security;
alter table public.contact_replies    enable row level security;
alter table public.contact_private    enable row level security;
alter table public.contact_labels     enable row level security;
alter table public.contact_sync_state enable row level security;
revoke all on public.contact_inquiries, public.contact_messages, public.contact_replies,
              public.contact_private, public.contact_labels, public.contact_sync_state
  from public, anon, authenticated, service_role;
grant select, insert, update on public.contact_inquiries, public.contact_messages, public.contact_replies,
                                public.contact_private, public.contact_labels, public.contact_sync_state
  to service_role;

-- ─── 2. 쓰기 ──────────────────────────────────────────────────
-- 같은 IP 의 요청을 한 줄로 세운 뒤 본다. 문의와 이어 쓴 글을 합쳐 센다
create or replace function public.contact_gap(p_ip inet)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_ip is null then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('contact:' || host(p_ip)));
  if exists (select 1 from contact_private where ip = p_ip and created_at > now() - interval '30 seconds') then
    raise exception 'too fast';
  end if;
end $$;

-- 쓴 시각은 now() 가 아니라 넣는 순간의 시각이다. now() 는 함수가 시작한 때라서, 앞사람을 기다린 글이
-- 이미 지나간 시각으로 들어가 가져가기에서 영영 빠질 수 있다
create or replace function public.contact_write_inquiry(
  p_code text, p_subject text, p_body text, p_subject_masked text, p_body_masked text, p_ip inet, p_pw_hash text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := gen_random_uuid();
  v_at timestamptz;
begin
  perform contact_gap(p_ip);
  v_at := clock_timestamp();
  insert into contact_private(target_type, target_id, ip, pw_hash, created_at)
  values ('inquiry', v_id, p_ip, p_pw_hash, v_at);
  insert into contact_inquiries(id, code, subject, body, subject_masked, body_masked, created_at)
  values (v_id, p_code, p_subject, p_body, p_subject_masked, p_body_masked, v_at);
  return v_id;
end $$;

create or replace function public.contact_write_message(p_id uuid, p_body text, p_body_masked text, p_ip inet)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := gen_random_uuid();
  v_status text;
  v_at timestamptz;
begin
  -- 답을 받는 함수와 같은 줄을 잡는다. 끝난 문의가 되는 순간에 끼어든 글이 없다
  select status into v_status from contact_inquiries where id = p_id for update;
  if not found then
    raise exception 'inquiry not found';
  end if;
  if v_status = 'closed' then
    raise exception 'inquiry closed';
  end if;
  perform contact_gap(p_ip);
  v_at := clock_timestamp();
  insert into contact_private(target_type, target_id, ip, created_at) values ('message', v_id, p_ip, v_at);
  insert into contact_messages(id, inquiry_id, body, body_masked, created_at)
  values (v_id, p_id, p_body, p_body_masked, v_at);
  return v_id;
end $$;

-- ─── 3. 보기 ──────────────────────────────────────────────────
-- community_pw_begin 과 같은 방식: 맞춰 보기 전에 횟수부터 올리고 섞은 값을 준다. 5번째에 10분을 막는다.
-- 없는 번호면 줄이 없고, 막혀 있으면 섞은 값이 비어 있다. 셋을 구분해 알려 주지 않는 일은 서버 길이 한다
create or replace function public.contact_pw_begin(p_code text)
returns table (id uuid, pw_hash text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare r contact_private%rowtype;
begin
  select p.* into r from contact_private p join contact_inquiries i on i.id = p.target_id
   where p.target_type = 'inquiry' and i.code = p_code for update of p;
  if not found or r.pw_hash is null then
    return;
  end if;
  if r.locked_until > now() then
    return query select r.target_id, null::text;
    return;
  end if;
  if r.locked_until is not null then
    r.pw_fails := 0;
  end if;
  update contact_private
     set pw_fails = r.pw_fails + 1,
         locked_until = case when r.pw_fails + 1 >= 5 then now() + interval '10 minutes' end
   where target_type = 'inquiry' and target_id = r.target_id;
  return query select r.target_id, r.pw_hash;
end $$;

create or replace function public.contact_pw_ok(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update contact_private set pw_fails = 0, locked_until = null where target_type = 'inquiry' and target_id = p_id;
$$;

-- 지운 답은 싣지 않는다. 내용은 방문자가 쓴 원문 그대로다(5년이 지나면 가린 사본)
create or replace function public.contact_view(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code', i.code, 'subject', i.subject, 'body', i.body, 'status', i.status, 'createdAt', i.created_at,
    'thread', coalesce((
      select jsonb_agg(jsonb_build_object('from', t.who, 'body', t.body, 'at', t.at, 'edited', t.edited) order by t.at, t.who)
        from (
          select 'me' as who, m.body, m.created_at as at, false as edited from contact_messages m where m.inquiry_id = i.id
          union all
          select 'operator', r.body, r.created_at, r.edited_at is not null from contact_replies r
           where r.inquiry_id = i.id and not r.deleted
        ) t
    ), '[]'::jsonb)
  )
  from contact_inquiries i where i.id = p_id;
$$;

-- ─── 4. 상담 서버와 주고받기 ───────────────────────────────────
-- 쓴 시각과 번호의 순서로 준다. 10초를 두는 까닭은 거의 동시에 들어온 글이 순서를 앞질러 저장될 수 있어서다.
-- 가린 사본만 나간다. 원문, IP, 비밀번호 값은 이 함수에 없다
create or replace function public.contact_sync_list(p_after text, p_after_at timestamptz, p_after_id uuid, p_limit int)
returns table (ref uuid, kind text, inquiry_ref uuid, subject text, body text, created_at timestamptz, cursor text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_last text := p_after;
begin
  for ref, kind, inquiry_ref, subject, body, created_at in
    select x.* from (
      select i.id, 'inquiry'::text, i.id, i.subject_masked, i.body_masked, i.created_at from contact_inquiries i
      union all
      select m.id, 'message', m.inquiry_id, null, m.body_masked, m.created_at from contact_messages m
    ) x(id, kind, inquiry_id, subject, body, at)
    where x.at < clock_timestamp() - interval '10 seconds'
      and (p_after_at is null or (x.at, x.id) > (p_after_at, p_after_id))
    order by x.at, x.id
    limit least(greatest(p_limit, 1), 50)
  loop
    cursor := to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '_' || ref;
    v_last := cursor;
    return next;
  end loop;
  update contact_sync_state set last_pull_at = now(), last_cursor = v_last where id = 1;
end $$;

-- 돌려주는 값: ok, unknown(모르는 문의), mismatch(같은 replyRef 가 다른 문의에 이미 있음)
create or replace function public.contact_save_reply(
  p_reply_ref text, p_inquiry_id uuid, p_body text, p_body_masked text,
  p_created_at timestamptz, p_edited_at timestamptz, p_deleted boolean, p_status text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  i contact_inquiries%rowtype;
  r contact_replies%rowtype;
  v_at timestamptz := coalesce(p_edited_at, p_created_at);
begin
  -- 같은 문의의 답은 한 줄로 세운다. 같은 답이 동시에 두 번 와도 한 번씩 본다
  select * into i from contact_inquiries where id = p_inquiry_id for update;
  if not found then
    return 'unknown';
  end if;
  insert into contact_replies(reply_ref, inquiry_id, body, body_masked, created_at, edited_at, deleted)
  values (p_reply_ref, p_inquiry_id, p_body, p_body_masked, p_created_at, p_edited_at, p_deleted)
  on conflict (reply_ref) do nothing;
  if not found then
    select * into r from contact_replies where reply_ref = p_reply_ref for update;
    if r.inquiry_id <> p_inquiry_id then
      return 'mismatch';
    end if;
    if p_edited_at is not null and (r.edited_at is null or p_edited_at > r.edited_at) then
      update contact_replies
         set history = r.history || jsonb_build_object(
               'body', r.body, 'body_masked', r.body_masked, 'deleted', r.deleted, 'edited_at', r.edited_at),
             body = p_body, body_masked = p_body_masked, edited_at = p_edited_at, deleted = p_deleted
       where reply_ref = p_reply_ref;
    end if;
  end if;
  -- 상태는 가장 늦은 답의 것이다. 시각이 같으면 끝난 문의가 이긴다(같은 답을 끝남으로 다시 보낸 때)
  if i.status_at is null or v_at > i.status_at or (v_at = i.status_at and p_status = 'closed') then
    update contact_inquiries set status = p_status, status_at = v_at where id = p_inquiry_id;
  end if;
  update contact_sync_state set last_reply_at = now() where id = 1;
  return 'ok';
end $$;

create or replace function public.contact_save_label(
  p_label_ref text, p_inquiry_id uuid, p_source text, p_type text, p_confidence double precision, p_rejected boolean,
  p_reason text, p_model_version text, p_category text, p_created_at timestamptz
) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from contact_inquiries where id = p_inquiry_id) then
    return 'unknown';
  end if;
  insert into contact_labels(label_ref, inquiry_id, source, type, confidence, rejected, reason, model_version, category, created_at)
  values (p_label_ref, p_inquiry_id, p_source, p_type, p_confidence, p_rejected, p_reason, p_model_version, p_category, p_created_at)
  on conflict (label_ref) do nothing;
  update contact_sync_state set last_label_at = now() where id = 1;
  return 'ok';
end $$;

-- ─── 5. 오래된 개인정보 지우기 ─────────────────────────────────
-- 기간은 lib/contact/shared.ts 의 CONTACT_KEEP 한 곳에 있고 부를 때 넘긴다.
-- IP 를 비우고, 비밀번호 값을 지우고, 원문을 가린 사본으로 바꾼다. 줄은 하나도 지우지 않는다.
-- 비밀번호 값이 없어지면 그 문의는 방문자가 다시 열 수 없다.
create or replace function public.contact_purge_old(p_ip_days int, p_raw_years int)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_raw timestamptz := now() - make_interval(years => p_raw_years);
  n int;
  total int := 0;
begin
  if p_ip_days is null or p_raw_years is null or p_ip_days < 1 or p_raw_years < 1 then
    raise exception 'bad keep period';
  end if;
  update contact_private set ip = null
   where ip is not null and created_at < now() - make_interval(days => p_ip_days);
  get diagnostics n = row_count; total := total + n;
  update contact_private set pw_hash = null, pw_fails = 0, locked_until = null
   where pw_hash is not null and created_at < v_raw;
  get diagnostics n = row_count; total := total + n;
  update contact_inquiries set subject = subject_masked, body = body_masked
   where created_at < v_raw and (subject <> subject_masked or body <> body_masked);
  get diagnostics n = row_count; total := total + n;
  update contact_messages set body = body_masked where created_at < v_raw and body <> body_masked;
  get diagnostics n = row_count; total := total + n;
  update contact_replies r
     set body = r.body_masked,
         history = (select coalesce(jsonb_agg(h || jsonb_build_object('body', h -> 'body_masked') order by o), '[]'::jsonb)
                      from jsonb_array_elements(r.history) with ordinality e(h, o))
   where r.created_at < v_raw
     and (r.body <> r.body_masked
          or exists (select 1 from jsonb_array_elements(r.history) h where h ->> 'body' <> h ->> 'body_masked'));
  get diagnostics n = row_count; total := total + n;
  return total;
end $$;

-- 함수도 서버 열쇠만 부른다
do $$
declare f text;
begin
  foreach f in array array[
    'contact_gap(inet)',
    'contact_write_inquiry(text, text, text, text, text, inet, text)',
    'contact_write_message(uuid, text, text, inet)',
    'contact_pw_begin(text)',
    'contact_pw_ok(uuid)',
    'contact_view(uuid)',
    'contact_sync_list(text, timestamptz, uuid, int)',
    'contact_save_reply(text, uuid, text, text, timestamptz, timestamptz, boolean, text)',
    'contact_save_label(text, uuid, text, text, double precision, boolean, text, text, text, timestamptz)',
    'contact_purge_old(int, int)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- 확인: 0 · 0 · 0 · 6 이 정상
select
  (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'contact\_%' and c.relkind = 'r'
      and (has_table_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE, DELETE')
        or has_table_privilege('authenticated', c.oid, 'SELECT, INSERT, UPDATE, DELETE')))      as 공개로_열린_표,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'contact\_%'
      and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('authenticated', p.oid, 'EXECUTE'))) as 공개로_열린_함수,
  (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'contact\_%' and c.relkind = 'r'
      and has_table_privilege('service_role', c.oid, 'DELETE'))                                as 서버가_지울_수_있는_표,
  (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'contact\_%' and c.relkind = 'r'
      and c.relrowsecurity)                                                                    as 잠근_표;
