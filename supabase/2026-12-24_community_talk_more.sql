-- 뛰다가 아메리카노 — 게시판을 커뮤니티로 (추가) (2026-12-24)
-- 2026-12-23_community_talk.sql 을 돌린 뒤, 새 화면을 배포하기 전에 SQL Editor 에서 한 번 실행. 여러 번 돌려도 같은 상태가 된다.
-- 지금 화면은 이 파일을 돌린 뒤에도 그대로 돈다.
--
-- 무엇을 하나
--   1. 숨긴 글에 달린 답글이 공개 열쇠로 읽히던 것을 막는다 (2026-12-23 파일이 빠뜨린 것)
--   2. 확인 표시 칸 — AI 가 애매하다고 본 글. 글은 올라가고 운영자 화면에만 표시된다
--   3. 글 간격 30초 (그누보드 기본값 cf_delay_sec 과 같은 값. 글과 답글을 합쳐 센다)
--   4. 추천 · 되살리기 · 운영자 암호 시도 제한 함수
--   5. 5년 지난 원문과 IP 를 지우는 함수 — /api/keepalive 가 하루 한 번 부른다
--   6. 디스코드 알림 — 새 화면 주소로, 운영자 확인이 필요한 글은 구분해서

begin;

-- ─── 1. 답글 읽기 — 원래 글이 숨겨지지 않았을 때만. 지운 글의 답글은 계속 보인다 ───
drop policy if exists "댓글 누구나 읽기" on public.community_comments;
create policy "댓글 누구나 읽기" on public.community_comments
  for select using (
    hidden_at is null and deleted_at is null
    and exists (select 1 from public.community_posts p where p.id = post_id and p.hidden_at is null)
  );

-- ─── 2. 확인 표시 ─────────────────────────────────────────────
alter table public.community_private add column if not exists check_reason text;

-- ─── 3. 글쓰기 · 답글 쓰기 — 간격 제한과 확인 표시를 더해 다시 만든다 ─────
drop function if exists public.community_write_post(text, text, text, text, inet, text, boolean, text);
drop function if exists public.community_write_comment(uuid, text, text, text, inet, text, boolean, text);

-- 같은 IP 의 요청을 한 줄로 세운 뒤 본다. 동시에 여러 번 보내도 하나만 들어간다.
create or replace function public.community_gap(p_ip inet)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_ip is null then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('community:' || host(p_ip)));
  if exists (select 1 from community_private where ip = p_ip and created_at > now() - interval '30 seconds') then
    raise exception 'too fast';
  end if;
end $$;

create or replace function public.community_write_post(
  p_tag text, p_nickname text, p_text text, p_original text, p_ip inet, p_pw_hash text,
  p_is_operator boolean default false, p_hidden_reason text default null, p_check_reason text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid();
begin
  if p_tag not in ('공지', '러닝 이야기', '러닝화 이야기', '사이트 이야기') then
    raise exception 'unknown tag';
  end if;
  if p_tag = '공지' and not p_is_operator then
    raise exception 'notice is operator only';
  end if;
  if not p_is_operator then
    perform community_gap(p_ip);
  end if;
  insert into community_private(target_type, target_id, nickname, original, ip, pw_hash, hidden_reason, check_reason)
  values ('post', v_id, p_nickname, p_original, p_ip, p_pw_hash, p_hidden_reason, p_check_reason);
  insert into community_posts(id, tag, nickname, question, is_operator, hidden_at)
  values (v_id, p_tag, p_nickname, p_text, p_is_operator, case when p_hidden_reason is not null then now() end);
  return v_id;
end $$;

create or replace function public.community_write_comment(
  p_post_id uuid, p_nickname text, p_text text, p_original text, p_ip inet, p_pw_hash text,
  p_is_operator boolean default false, p_hidden_reason text default null, p_check_reason text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid();
begin
  perform 1 from community_posts where id = p_post_id and hidden_at is null for share;
  if not found then
    raise exception 'post not found';
  end if;
  if not p_is_operator then
    perform community_gap(p_ip);
  end if;
  insert into community_private(target_type, target_id, nickname, original, ip, pw_hash, hidden_reason, check_reason)
  values ('comment', v_id, p_nickname, p_original, p_ip, p_pw_hash, p_hidden_reason, p_check_reason);
  insert into community_comments(id, post_id, nickname, body, is_operator, hidden_at)
  values (v_id, p_post_id, p_nickname, p_text, p_is_operator, case when p_hidden_reason is not null then now() end);
  return v_id;
end $$;

-- ─── 4. 추천 · 되살리기 · 운영자 암호 ─────────────────────────
-- 추천은 한 번 더 누르면 취소된다. 중복은 브라우저 기록으로만 막는다(전과 같음).
create or replace function public.community_like(p_id uuid, p_on boolean)
returns int language sql security definer set search_path = public as $$
  update community_posts set likes = greatest(0, coalesce(likes, 0) + case when p_on then 1 else -1 end)
   where id = p_id and deleted_at is null and hidden_at is null
  returning likes;
$$;

-- 숨긴 글을 보이게 하고, 확인 표시도 지운다. 확인 표시만 있는 글에 쓰면 표시만 지워진다.
create or replace function public.community_restore(p_type text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_type = 'post' then
    update community_posts set hidden_at = null where id = p_id and deleted_at is null;
  elsif p_type = 'comment' then
    update community_comments set hidden_at = null where id = p_id and deleted_at is null;
  else
    raise exception 'unknown type';
  end if;
  if not found then
    return false;
  end if;
  update community_private set hidden_reason = null, check_reason = null
   where target_type = p_type and target_id = p_id;
  return true;
end $$;

-- 운영자 암호도 5번 틀리면 그 IP 를 10분 막는다. 맞혀 보기 전에 횟수부터 올린다.
create table if not exists public.community_admin_tries (
  ip           inet        primary key,
  fails        int         not null default 0,
  locked_until timestamptz
);
alter table public.community_admin_tries enable row level security;
revoke all on public.community_admin_tries from public, anon, authenticated;

create or replace function public.community_admin_begin(p_ip inet)
returns boolean language plpgsql security definer set search_path = public as $$
declare r community_admin_tries%rowtype;
begin
  insert into community_admin_tries(ip) values (p_ip) on conflict do nothing;
  select * into r from community_admin_tries where ip = p_ip for update;
  if r.locked_until > now() then
    return false;
  end if;
  if r.locked_until is not null then
    r.fails := 0;
  end if;
  update community_admin_tries
     set fails = r.fails + 1,
         locked_until = case when r.fails + 1 >= 5 then now() + interval '10 minutes' end
   where ip = p_ip;
  return true;
end $$;

create or replace function public.community_admin_ok(p_ip inet)
returns void language sql security definer set search_path = public as $$
  delete from community_admin_tries where ip = p_ip;
$$;

-- ─── 5. 5년 지난 원문과 IP 지우기 ─────────────────────────────
-- 화면에 보이는 글은 그대로 둔다. 비밀번호도 같이 없어지므로 그 뒤에는 운영자만 지울 수 있다.
-- 숨긴 채 5년이 지난 글은 공개 표에 남은 내용도 비운다.
create or replace function public.community_purge_old()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update community_posts set deleted_at = now(), question = '', body = null, nickname = '', author_hash = null
   where hidden_at is not null and deleted_at is null and created_at < now() - interval '5 years';
  update community_comments set deleted_at = now(), body = '', nickname = '-'
   where hidden_at is not null and deleted_at is null and created_at < now() - interval '5 years';
  delete from community_private where created_at < now() - interval '5 years';
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.community_gap(inet) from public, anon, authenticated;
revoke all on function public.community_write_post(text, text, text, text, inet, text, boolean, text, text)    from public, anon, authenticated;
revoke all on function public.community_write_comment(uuid, text, text, text, inet, text, boolean, text, text) from public, anon, authenticated;
revoke all on function public.community_like(uuid, boolean)  from public, anon, authenticated;
revoke all on function public.community_restore(text, uuid)  from public, anon, authenticated;
revoke all on function public.community_admin_begin(inet)    from public, anon, authenticated;
revoke all on function public.community_admin_ok(inet)       from public, anon, authenticated;
revoke all on function public.community_purge_old()          from public, anon, authenticated;
grant execute on function public.community_write_post(text, text, text, text, inet, text, boolean, text, text)    to service_role;
grant execute on function public.community_write_comment(uuid, text, text, text, inet, text, boolean, text, text) to service_role;
grant execute on function public.community_like(uuid, boolean)  to service_role;
grant execute on function public.community_restore(text, uuid)  to service_role;
grant execute on function public.community_admin_begin(inet)    to service_role;
grant execute on function public.community_admin_ok(inet)       to service_role;
grant execute on function public.community_purge_old()          to service_role;

-- ─── 6. 디스코드 알림 ─────────────────────────────────────────
-- 신발 · 대회 · 신고는 2026-09-23_notify.sql 과 같다. 글과 답글의 문구와 주소만 바꾼다.
-- 숨긴 글은 내용을 보내지 않고 이유와 운영자 화면 주소만 보낸다.
create or replace function private.notify_discord()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, private
as $$
declare
  v_url    text;
  v_msg    text;
  v_tag    text;
  v_post   uuid;
  v_type   text;
  v_reason text;
  v_base   text := 'https://ddaiga-americano.vercel.app';
begin
  select url into v_url from private.notify_config where id = 1;
  if v_url is null then
    return new;
  end if;

  -- ⚠️ CASE 한 식에 테이블마다 다른 new.필드를 섞으면 insert 가 실패한다 (2026-09-23 기록). IF 로 나눈다.
  if tg_table_name = 'community_posts' or tg_table_name = 'community_comments' then
    if tg_table_name = 'community_posts' then
      v_type := 'post'; v_post := new.id; v_tag := new.tag;
      v_msg := '📝 새 글: ' || left(new.question, 120);
    else
      v_type := 'comment'; v_post := new.post_id;
      select tag into v_tag from community_posts where id = new.post_id;
      v_msg := '💬 새 답글: ' || left(new.body, 120);
    end if;
    if new.hidden_at is not null then
      select hidden_reason into v_reason from community_private where target_type = v_type and target_id = new.id;
      v_msg := '⚠️ 운영자 확인이 필요한 ' || case v_type when 'post' then '글' else '답글' end
        || ' (지금은 숨겨져 있음): ' || left(coalesce(v_reason, ''), 120) || E'\n' || v_base || '/community/manage';
    elsif v_tag = '공지' then
      v_msg := v_msg || E'\n' || v_base || '/community/' || v_post;
    else
      -- 옛 말머리를 어느 탭에 두는지는 lib/talk/shared.ts 의 tabOfTag 와 같아야 한다
      v_msg := v_msg || E'\n' || v_base || '/community?tab='
        || case when v_tag in ('러닝화 이야기', '신발 고민') then 'shoe'
                when v_tag in ('사이트 이야기', '이런 게 있으면', '좋았던 점', '틀린 것 같아요') then 'site'
                else 'run' end
        || '#post-' || v_post;
    end if;
  elsif tg_table_name = 'shoe_reactions' then
    v_msg := '👟 신발 후기 (' || new.shoe_id || '): ' || left(coalesce(new.note, ''), 120) || E'\n' || v_base || '/shoes/' || new.shoe_id;
  elsif tg_table_name = 'race_reactions' then
    v_msg := '🏅 대회 후기 (' || new.race_id || '): ' || left(coalesce(new.note, ''), 120) || E'\n' || v_base || '/races/' || new.race_id;
  elsif tg_table_name = 'reports' then
    v_msg := '🚨 신고 ' || new.target_type || ' ' || new.target_id || ': ' || left(coalesce(new.reason, ''), 120);
  end if;

  if v_msg is not null then
    begin
      perform net.http_post(
        url     := v_url,
        body    := jsonb_build_object('content', v_msg, 'allowed_mentions', jsonb_build_object('parse', jsonb_build_array())),
        headers := '{"Content-Type": "application/json"}'::jsonb
      );
    exception when others then
      raise warning '[notify_discord] %', sqlerrm;
    end;
  end if;
  return new;
exception when others then
  raise warning '[notify_discord] %', sqlerrm;
  return new;
end;
$$;

commit;

-- 확인: false · false · true · 1 이 정상 (마지막은 답글 읽기 정책에 원래 글 조건이 있는지)
select
  has_function_privilege('anon', 'public.community_purge_old()', 'EXECUTE')           as 공개_5년지우기,
  has_table_privilege('anon', 'public.community_admin_tries', 'SELECT')               as 공개_암호시도읽기,
  has_function_privilege('service_role', 'public.community_restore(text,uuid)', 'EXECUTE') as 서버_되살리기,
  (select count(*) from pg_policies where tablename = 'community_comments' and qual like '%community_posts%') as 답글_정책;
