-- 뛰다가 아메리카노 — 신발 찾기 통계: 12개월이 지난 줄 지우기 (2026-12-03)
-- hyun 님이 Supabase 대시보드 > SQL Editor 에서 돌린다(자동으로 돌지 않는다). 여러 번 돌려도 같은 줄을 두 번 세지 않는다 —
-- 합계에 더한 줄은 같은 실행 안에서 바로 지우기 때문이다.
--
-- 순서: ① 지울 줄을 월별·칸별로 세어 합계 표에 더한다 ② 그 줄을 지운다. 한 트랜잭션이라 중간에 실패하면 둘 다 없던 일이 된다.
-- 남는 것은 「그 달 그 칸의 값별 줄 수」뿐이다. 칸을 엮은 조합은 남기지 않는다.

begin;

create temp table old_runs on commit drop as
  select * from public.finder_runs where day < (now() at time zone 'Asia/Seoul')::date - interval '12 months';
create temp table old_actions on commit drop as
  select * from public.finder_actions where day < (now() at time zone 'Asia/Seoul')::date - interval '12 months';

insert into public.finder_runs_monthly (month, kind, field, value, n)
select month, kind, field, value, count(*)::int
from (
  select date_trunc('month', day)::date as month, kind, f.field, coalesce(f.value, '(없음)') as value
  from old_runs r
  cross join lateral (values
    ('total', 'total'),
    ('use', r.use), ('level', r.level), ('distance', r.distance), ('gender', r.gender),
    ('height_range', r.height_range), ('weight_range', r.weight_range),
    ('foot_width', r.foot_width), ('foot_type', r.foot_type), ('budget', r.budget::text)
  ) as f(field, value)
  union all
  select date_trunc('month', day)::date, kind, 'injury', i from old_runs, unnest(injuries) as i
  union all
  select date_trunc('month', day)::date, kind, 'shoe_id', s from old_runs, unnest(shoe_ids) as s
) x
group by month, kind, field, value
on conflict (month, kind, field, value) do update set n = public.finder_runs_monthly.n + excluded.n;

insert into public.finder_actions_monthly (month, action, shoe_id, n)
select date_trunc('month', day)::date, action, coalesce(shoe_id, '(없음)'), count(*)::int
from old_actions
group by 1, 2, 3
on conflict (month, action, shoe_id) do update set n = public.finder_actions_monthly.n + excluded.n;

delete from public.finder_runs where id in (select id from old_runs);
delete from public.finder_actions where id in (select id from old_actions);

-- 몇 줄을 옮겼는지 한 줄로 보여 준다
select (select count(*) from old_runs) as runs_deleted, (select count(*) from old_actions) as actions_deleted;

commit;
