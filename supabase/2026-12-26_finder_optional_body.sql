-- 뛰다가 아메리카노 — 신발 찾기 통계: 키·체중을 안 골라도 받는다 (2026-12-26)
-- Supabase 에는 2026-12-26 에 이미 돌렸다. 여기 둔 것은 기록이다. 다시 돌려도 같은 상태가 된다.
--
-- 바꾸는 것은 제약 finder_runs_answered 하나다.
--   전: 직접 답한 줄(answered)은 용도·키·체중이 모두 있어야 한다
--   후: 직접 답한 줄은 용도만 있으면 된다. 안 고른 키·체중은 null (빈 글자는 선택지 밖 값이라 전처럼 거절된다)
-- 칸, 권한, 다른 제약은 그대로다. supabase/2026-12-03_finder_stats.sql 의 같은 제약도 이 정의로 맞췄다.

begin;

alter table public.finder_runs drop constraint if exists finder_runs_answered;
alter table public.finder_runs add constraint finder_runs_answered
  check (kind <> 'answered' or use is not null);

commit;
