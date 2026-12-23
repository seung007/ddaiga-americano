-- 뛰다가 아메리카노 — 브라우저가 공개 열쇠로 글과 답글을 바로 쓰던 길 닫기 (2026-12-24)
-- SQL Editor 에서 한 번 실행. 새 화면은 서버 길(/api/community/*)로만 쓰므로 배포 순서와 상관없다. 여러 번 돌려도 같은 상태가 된다.
--
-- 닫는 것: community_posts · community_comments 직접 넣기, add_comment(), like_post()
-- 그대로 두는 것: 글과 답글 읽기, 신고(reports) 넣기, 신발 · 대회 후기
-- ⚠️ 2026-09-23_community.sql 이나 2026-12-23_community_talk.sql 을 다시 돌리면 길이 다시 열린다. 돌렸으면 이 파일도 다시 돌린다.

begin;

drop policy if exists "누구나 질문 등록 가능" on public.community_posts;
revoke insert, update, delete, truncate on public.community_posts, public.community_comments from public, anon, authenticated;
revoke all on function public.add_comment(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.like_post(uuid)                     from public, anon, authenticated;

commit;

-- 확인: false · false · false · false · 0 · true · true 가 정상
select
  has_table_privilege('anon', 'public.community_posts', 'INSERT')                          as 공개_글쓰기,
  has_table_privilege('anon', 'public.community_comments', 'INSERT')                       as 공개_답글쓰기,
  has_function_privilege('anon', 'public.add_comment(uuid,text,text,text)', 'EXECUTE')     as 공개_답글함수,
  has_function_privilege('anon', 'public.like_post(uuid)', 'EXECUTE')                      as 공개_추천함수,
  (select count(*) from pg_policies where schemaname = 'public'
     and tablename in ('community_posts', 'community_comments') and cmd <> 'SELECT')        as 쓰기_정책,
  has_table_privilege('anon', 'public.community_posts', 'SELECT')                          as 공개_읽기,
  has_table_privilege('anon', 'public.reports', 'INSERT')                                  as 공개_신고;
