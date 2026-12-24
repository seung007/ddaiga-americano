-- 뛰다가 아메리카노 — 운영자 화면에서 커뮤니티 신고 보기 (2026-12-24)
-- 운영자 화면의 신고 목록을 배포하기 전에 SQL Editor 에서 한 번 실행. 여러 번 돌려도 같은 상태가 된다.
-- 지금 화면은 이 파일을 돌린 뒤에도 그대로 돈다.
--
-- 무엇을 하나
--   1. reports 에 확인한 때(checked_at) 칸. 비어 있으면 아직 확인 안 한 신고다. 신고 줄은 지우지 않는다
--   2. 공개 열쇠는 신고 넣기만. 넣을 수 있는 칸도 대상과 이유로 좁힌다 (확인한 때를 채워 넣어 목록을 피하지 못하게)
--   3. 서버만 부르는 함수 3개 — 묶은 목록, 확인 안 한 수, 확인했어요
-- 신발 · 대회 후기의 신고는 여기에 넣지 않는다.

begin;

alter table public.reports add column if not exists checked_at timestamptz;
create index if not exists reports_open_idx on public.reports(target_type, target_id) where checked_at is null;

revoke all on public.reports from public, anon, authenticated;
grant insert (target_type, target_id, reason) on public.reports to anon, authenticated;

-- 신고 넣기는 누구나 할 수 있어서 없는 글번호도 들어온다. 원문이 있는 글과 답글만 센다.
-- 같은 글의 신고는 한 줄. 이유는 최근 20개까지 보낸다.
create or replace function public.community_report_list(p_from int, p_limit int)
returns table (target_type text, target_id uuid, reports int, last_at timestamptz, reasons jsonb)
language sql stable security definer set search_path = public as $$
  with open as (
    select r.target_type, r.target_id, r.reason, r.created_at,
           row_number() over (partition by r.target_type, r.target_id order by r.created_at desc, r.id) as n
      from reports r
      join community_private p on p.target_type = r.target_type and p.target_id = r.target_id
     where r.checked_at is null
  )
  select o.target_type, o.target_id, count(*)::int, max(o.created_at),
         jsonb_agg(jsonb_build_object('reason', o.reason, 'at', o.created_at) order by o.n) filter (where o.n <= 20)
    from open o
   group by o.target_type, o.target_id
   order by max(o.created_at) desc, o.target_id
  offset greatest(p_from, 0) limit least(p_limit, 100);
$$;

create or replace function public.community_report_count()
returns table (targets int, reports int)
language sql stable security definer set search_path = public as $$
  select count(distinct (r.target_type, r.target_id))::int, count(*)::int
    from reports r
    join community_private p on p.target_type = r.target_type and p.target_id = r.target_id
   where r.checked_at is null;
$$;

-- p_until: 화면에 보였던 마지막 신고 시각. 보는 사이에 새로 들어온 신고는 남긴다. 비우면 전부 확인한 것으로 한다.
create or replace function public.community_report_done(p_type text, p_id uuid, p_until timestamptz default null)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update reports set checked_at = now()
   where target_type = p_type and target_id = p_id and checked_at is null
     and (p_until is null or created_at <= p_until);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.community_report_list(int, int)                     from public, anon, authenticated;
revoke all on function public.community_report_count()                            from public, anon, authenticated;
revoke all on function public.community_report_done(text, uuid, timestamptz)      from public, anon, authenticated;
grant execute on function public.community_report_list(int, int)                  to service_role;
grant execute on function public.community_report_count()                         to service_role;
grant execute on function public.community_report_done(text, uuid, timestamptz)   to service_role;

-- 새 함수를 API 가 바로 알아보게 한다
notify pgrst, 'reload schema';

commit;

-- 확인: false · false · true · false · true 가 정상
select
  has_table_privilege('anon', 'public.reports', 'SELECT')                                 as 공개_신고읽기,
  has_function_privilege('anon', 'public.community_report_list(int,int)', 'EXECUTE')      as 공개_신고목록,
  has_column_privilege('anon', 'public.reports', 'reason', 'INSERT')                      as 공개_신고넣기,
  has_column_privilege('anon', 'public.reports', 'checked_at', 'INSERT')                  as 공개_확인한때넣기,
  has_function_privilege('service_role', 'public.community_report_list(int,int)', 'EXECUTE') as 서버_신고목록;
