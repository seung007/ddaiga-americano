-- 뛰다가 아메리카노 — 보관 기간이 지난 줄을 지우지 않고 숨김 처리(소프트 삭제)하기 위한 칸 (2026-12-07)
-- hyun 님이 Supabase 대시보드 > SQL Editor 에서 한 번 돌린다. 여러 번 돌려도 같은 상태가 된다.
--
-- 2026-12-07 hyun 님 결정: 보관 기간이 지난 줄도 다시 볼 수 있게 지우지 않고 숨긴다.
--   신발 찾기 통계(finder_runs·finder_actions)·피드백(feedback) 모두 deleted_at 칸에 숨긴 시각을 적는다.
--   숨기는 SQL: 2026-12-03_finder_stats_cleanup.sql · 2026-12-07_feedback_cleanup.sql
--   숨긴 줄 보기: select * from public.feedback where deleted_at is not null;
--
-- 권한은 바꾸지 않는다. 공개 열쇠(anon)는 칸별 넣기 권한만 있고 deleted_at 은 그 목록에 없어서, 이 칸을 채우거나 바꿀 수 없다.

alter table public.finder_runs    add column if not exists deleted_at timestamptz;
alter table public.finder_actions add column if not exists deleted_at timestamptz;
alter table public.feedback       add column if not exists deleted_at timestamptz;

-- 확인: 세 표에 deleted_at 이 생겼는지, 공개 열쇠가 그 칸에 넣을 수 없는지
select table_name, column_name,
       has_column_privilege('anon', 'public.' || table_name, column_name, 'INSERT') as anon_넣기
from information_schema.columns
where table_schema = 'public' and column_name = 'deleted_at'
  and table_name in ('finder_runs', 'finder_actions', 'feedback')
order by table_name;
