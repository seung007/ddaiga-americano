-- 뛰다가 아메리카노 — 게시판을 커뮤니티로 (1/2: 더하기만) (2026-12-23)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 한 번 실행. 여러 번 돌려도 같은 상태가 된다.
-- 2026-09-23_community.sql 을 먼저 돌린 DB 에서만 실행한다.
--
-- 지금 화면은 이 파일을 돌린 뒤에도 그대로 돈다. 브라우저의 직접 쓰기를 닫는 일은 다음 파일(2/2)이고,
-- 새 화면이 배포된 뒤에만 돌린다.
--
-- 무엇을 하나
--   1. community_private — 원문 · IP · 비밀번호 섞은 값 · 틀린 횟수. 서버 열쇠(service_role)만 읽는다
--   2. 글 · 답글에 지운 때 · 숨긴 때 · 운영자 표시 · 회원 번호(비워 둠) 칸
--   3. 글을 지워도 답글과 원문이 남는다 (전에는 답글이 같이 지워졌다)
--   4. 말머리 공지 · 러닝 이야기 · 러닝화 이야기 · 사이트 이야기. 공지는 공개 열쇠로 못 쓴다
--   5. 서버만 부르는 함수 4개 — 글쓰기, 답글 쓰기, 비밀번호 확인 시작, 지우기

begin;

-- ─── 1. 서버만 읽는 표 ─────────────────────────────────────────
-- 글 표와 외래키로 묶지 않는다. 글 줄이 없어져도 원문은 남아야 한다.
create table if not exists public.community_private (
  target_type   text        not null check (target_type in ('post', 'comment')),
  target_id     uuid        not null,
  nickname      text        not null,
  original      text        not null,
  ip            inet,
  pw_hash       text,
  pw_fails      int         not null default 0,
  locked_until  timestamptz,
  hidden_reason text,
  created_at    timestamptz not null default now(),
  primary key (target_type, target_id)
);
create index if not exists community_private_ip_idx on public.community_private(ip, created_at desc);
alter table public.community_private enable row level security;
-- 정책을 두지 않고 권한도 거둔다. Supabase 는 새 표에 공개 열쇠 권한을 기본으로 주기 때문에 둘 다 필요하다.
revoke all on public.community_private from public, anon, authenticated;
grant select, insert, update on public.community_private to service_role;

-- ─── 2. 글 · 답글 칸 ───────────────────────────────────────────
alter table public.community_posts    add column if not exists deleted_at  timestamptz;
alter table public.community_posts    add column if not exists hidden_at   timestamptz;
alter table public.community_posts    add column if not exists is_operator boolean not null default false;
alter table public.community_posts    add column if not exists member_id   uuid;
alter table public.community_comments add column if not exists deleted_at  timestamptz;
alter table public.community_comments add column if not exists hidden_at   timestamptz;
alter table public.community_comments add column if not exists is_operator boolean not null default false;
alter table public.community_comments add column if not exists member_id   uuid;

-- 글 상한 300 → 500. 지운 글은 공개 표의 내용을 비우므로 빈 글을 허용한다.
alter table public.community_posts drop constraint if exists community_posts_len;
alter table public.community_posts add constraint community_posts_len check (
  char_length(question) <= 500
  and (deleted_at is not null or char_length(question) >= 1)
  and (body is null or char_length(body) <= 500)
  and char_length(nickname) <= 20
  and (author_hash is null or author_hash ~ '^[0-9a-f]{64}$')
);
alter table public.community_comments drop constraint if exists community_comments_body_check;
alter table public.community_comments add constraint community_comments_body_check check (
  char_length(body) <= 500 and (deleted_at is not null or char_length(body) >= 1)
);

-- ─── 3. 글 줄을 지워도 답글이 따라 지워지지 않게 ───────────────
-- restrict: 답글이 달린 글 줄은 대시보드에서도 바로 못 지운다. 지우기는 deleted_at 으로 한다.
alter table public.community_comments drop constraint if exists community_comments_post_id_fkey;
alter table public.community_comments add constraint community_comments_post_id_fkey
  foreign key (post_id) references public.community_posts(id) on delete restrict;
revoke update, delete, truncate on public.community_posts, public.community_comments from public, anon, authenticated;

-- 어느 길로 들어온 글이든 원문을 남긴다. 서버 길은 원문을 먼저 넣으므로 그때는 아무 일도 안 한다.
create or replace function public.community_keep_original()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'community_posts' then
    insert into community_private(target_type, target_id, nickname, original)
    values ('post', new.id, new.nickname, new.question || coalesce(E'\n\n' || new.body, ''))
    on conflict do nothing;
  else
    insert into community_private(target_type, target_id, nickname, original)
    values ('comment', new.id, new.nickname, new.body)
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.community_keep_original() from public, anon, authenticated;
drop trigger if exists keep_original on public.community_posts;
create trigger keep_original after insert on public.community_posts
  for each row execute function public.community_keep_original();
drop trigger if exists keep_original on public.community_comments;
create trigger keep_original after insert on public.community_comments
  for each row execute function public.community_keep_original();

-- ─── 4. 읽기 · 쓰기 정책 ───────────────────────────────────────
-- 숨긴 글은 공개 열쇠로 읽히지 않는다. 지운 글은 내용이 비어 있고 자리만 읽힌다.
drop policy if exists "누구나 읽기 가능" on public.community_posts;
create policy "누구나 읽기 가능" on public.community_posts
  for select using (hidden_at is null);
drop policy if exists "댓글 누구나 읽기" on public.community_comments;
create policy "댓글 누구나 읽기" on public.community_comments
  for select using (hidden_at is null and deleted_at is null);
-- 지금 화면의 글쓰기는 그대로 된다. 공지 · 운영자 표시 · 운영자 답을 흉내 낸 글만 막는다.
drop policy if exists "누구나 질문 등록 가능" on public.community_posts;
create policy "누구나 질문 등록 가능" on public.community_posts
  for insert with check (
    tag <> '공지' and not is_operator and answer is null and answered_at is null
    and deleted_at is null and hidden_at is null and member_id is null
  );

-- 지금 화면이 쓰는 답글 함수 — 지우거나 숨긴 글에는 못 달게만 바꾼다. 나머지는 2026-09-23 과 같다.
create or replace function public.add_comment(
  p_post_id uuid, p_nickname text, p_body text, p_author_token text
) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_hash text;
  v_id uuid;
begin
  select author_hash into v_hash from community_posts
   where id = p_post_id and deleted_at is null and hidden_at is null;
  if not found then
    raise exception 'post not found';
  end if;
  insert into community_comments(post_id, nickname, body, is_author)
  values (
    p_post_id,
    coalesce(nullif(trim(p_nickname), ''), '러너'),
    trim(p_body),
    v_hash is not null and p_author_token is not null
      and encode(digest(p_author_token, 'sha256'), 'hex') = v_hash
  )
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.add_comment(uuid, text, text, text) from public;
grant execute on function public.add_comment(uuid, text, text, text) to anon, authenticated;

-- ─── 5. 서버만 부르는 함수 ─────────────────────────────────────
-- 원문과 화면 글을 한 번에 넣는다. 둘 중 하나만 들어가는 일이 없다.
-- p_hidden_reason 이 있으면 숨긴 채로 들어가고 운영자가 되살릴 때까지 안 보인다.
create or replace function public.community_write_post(
  p_tag text, p_nickname text, p_text text, p_original text,
  p_ip inet, p_pw_hash text, p_is_operator boolean default false, p_hidden_reason text default null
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
  insert into community_private(target_type, target_id, nickname, original, ip, pw_hash, hidden_reason)
  values ('post', v_id, p_nickname, p_original, p_ip, p_pw_hash, p_hidden_reason);
  insert into community_posts(id, tag, nickname, question, is_operator, hidden_at)
  values (v_id, p_tag, p_nickname, p_text, p_is_operator, case when p_hidden_reason is not null then now() end);
  return v_id;
end $$;

-- 지운 글에도 답글은 달 수 있다(시안: 삭제된 글 자리에 답글 쓰기가 있다). 숨긴 글에는 못 단다.
create or replace function public.community_write_comment(
  p_post_id uuid, p_nickname text, p_text text, p_original text,
  p_ip inet, p_pw_hash text, p_is_operator boolean default false, p_hidden_reason text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid();
begin
  perform 1 from community_posts where id = p_post_id and hidden_at is null for share;
  if not found then
    raise exception 'post not found';
  end if;
  insert into community_private(target_type, target_id, nickname, original, ip, pw_hash, hidden_reason)
  values ('comment', v_id, p_nickname, p_original, p_ip, p_pw_hash, p_hidden_reason);
  insert into community_comments(id, post_id, nickname, body, is_operator, hidden_at)
  values (v_id, p_post_id, p_nickname, p_text, p_is_operator, case when p_hidden_reason is not null then now() end);
  return v_id;
end $$;

-- 비밀번호를 맞춰 보기 전에 부른다. 틀린 횟수를 먼저 하나 올리고 섞은 값을 준다.
-- 먼저 올려 두면 여러 번을 동시에 보내도 5번을 넘겨 맞춰 볼 수 없다. 맞으면 지우기 함수가 0 으로 되돌린다.
-- 5번째에 10분을 막는다 (2026-12-23 hyun 님이 고른 값).
create or replace function public.community_pw_begin(p_type text, p_id uuid)
returns table (pw_hash text, locked_until timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare r community_private%rowtype;
begin
  select * into r from community_private where target_type = p_type and target_id = p_id for update;
  if not found or r.pw_hash is null then
    return;
  end if;
  if r.locked_until > now() then
    return query select null::text, r.locked_until;
    return;
  end if;
  if r.locked_until is not null then
    r.pw_fails := 0;
  end if;
  update community_private
     set pw_fails = r.pw_fails + 1,
         locked_until = case when r.pw_fails + 1 >= 5 then now() + interval '10 minutes' end
   where target_type = p_type and target_id = p_id;
  return query select r.pw_hash, null::timestamptz;
end $$;

-- 화면에서만 지운다. 원문은 community_private 에 남는다.
create or replace function public.community_delete(p_type text, p_id uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_type = 'post' then
    update community_posts
       set deleted_at = now(), question = '', body = null, nickname = '', author_hash = null
     where id = p_id and deleted_at is null;
  elsif p_type = 'comment' then
    update community_comments
       set deleted_at = now(), body = '', nickname = '-'
     where id = p_id and deleted_at is null;
  else
    raise exception 'unknown type';
  end if;
  if not found then
    return false;
  end if;
  update community_private set pw_fails = 0, locked_until = null
   where target_type = p_type and target_id = p_id;
  return true;
end $$;

revoke all on function public.community_write_post(text, text, text, text, inet, text, boolean, text)    from public, anon, authenticated;
revoke all on function public.community_write_comment(uuid, text, text, text, inet, text, boolean, text) from public, anon, authenticated;
revoke all on function public.community_pw_begin(text, uuid) from public, anon, authenticated;
revoke all on function public.community_delete(text, uuid)   from public, anon, authenticated;
grant execute on function public.community_write_post(text, text, text, text, inet, text, boolean, text)    to service_role;
grant execute on function public.community_write_comment(uuid, text, text, text, inet, text, boolean, text) to service_role;
grant execute on function public.community_pw_begin(text, uuid) to service_role;
grant execute on function public.community_delete(text, uuid)   to service_role;

commit;

-- 확인: false · false · true · true 가 정상
select
  has_table_privilege('anon', 'public.community_private', 'SELECT')           as 공개_원문읽기,
  has_function_privilege('anon', 'public.community_delete(text,uuid)', 'EXECUTE') as 공개_지우기,
  has_table_privilege('service_role', 'public.community_private', 'SELECT')   as 서버_원문읽기,
  has_table_privilege('anon', 'public.community_posts', 'INSERT')             as 지금화면_글쓰기;
