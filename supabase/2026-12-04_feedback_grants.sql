-- 뛰다가 아메리카노 — 피드백 표 권한 좁히기 (2026-12-04, hyun 님이 Supabase SQL Editor 에서 이미 돌림)
-- 이 저장소에 기록이 없어서 2026-12-07 에 그대로 옮겨 적는다. 다시 돌려도 같은 상태가 된다.
--
-- 왜: Supabase 기본값으로 로그인 사용자(authenticated)가 피드백을 읽고·고치고·비울(TRUNCATE) 수 있었다.
--     사이트에는 로그인 기능이 없지만 공개 열쇠로 누구나 가입할 수 있어서 열려 있던 것과 같았다.
--     PUBLIC 권한으로도 넣기가 열려 있었다.

revoke all on public.feedback from public, anon, authenticated;
drop policy if exists "인증된 사용자만 조회 가능" on public.feedback;
grant insert (rating, content, shoe_ids, body_type) on public.feedback to anon;

-- 확인: true · false · false · false 가 정상
select
  has_any_column_privilege('anon', 'public.feedback', 'INSERT') as anon_넣기,
  has_table_privilege('anon', 'public.feedback', 'SELECT')      as anon_읽기,
  has_table_privilege('authenticated', 'public.feedback', 'SELECT')   as 로그인_읽기,
  has_table_privilege('authenticated', 'public.feedback', 'TRUNCATE') as 로그인_비우기;
