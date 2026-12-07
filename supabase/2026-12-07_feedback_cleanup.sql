-- 뛰다가 아메리카노 — 피드백: 12개월이 지난 줄 숨기기 (2026-12-07)
-- hyun 님이 Supabase 대시보드 > SQL Editor 에서 돌린다(자동으로 돌지 않는다). 먼저 2026-12-07_soft_delete.sql 을 한 번 돌려 둔다.
-- 지우지 않고 deleted_at 에 숨긴 시각만 적는다(2026-12-07 hyun 님 결정 — 다시 볼 수 있게). 여러 번 돌려도 이미 숨긴 줄은 건드리지 않는다.
--
-- 숨긴 줄 보기:   select * from public.feedback where deleted_at is not null order by created_at;
-- 숨김 풀기(예): update public.feedback set deleted_at = null where id = '<id>';

update public.feedback
set deleted_at = now()
where deleted_at is null
  and created_at < now() - interval '12 months';

select count(*) filter (where deleted_at is null)     as 보이는_줄,
       count(*) filter (where deleted_at is not null) as 숨긴_줄
from public.feedback;
