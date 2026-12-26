-- 뛰다가 아메리카노 — 신발 찾기 통계 표 (2026-12-03)
-- Supabase 대시보드 > SQL Editor 에서 한 번 실행한다. 다시 돌려도 같은 상태가 되게 썼다.
--
-- 무엇을 모으나: 추천기 답의 **선택지 값**과 추천된 신발 id. 날짜는 일 단위로 서버가 채운다.
-- 넣지 않는 것: IP, 사용자·기기 식별 번호, 정확한 시각, 자유 입력 글. 그런 칸이 표에 없다.
-- 권한: 공개 열쇠(anon)는 넣기만 한다. 읽기는 관리자 열쇠(service role)·대시보드에서만.
--   정책만 없으면 읽기가 오류가 아니라 빈 목록으로 돌아와서, 표 권한(select)까지 뺐다.
-- 선택지 밖 값은 표 제약이 거절한다. 신발 id 는 형식만 본다(목록 확인은 브라우저 코드 — 2026-12-03 hyun 님 결정 안 A:
--   수집기가 신발을 자동으로 넣어서, DB 에 목록을 두면 신발이 늘 때마다 SQL 을 다시 돌려야 한다).
-- 보관: 12개월이 지난 줄은 supabase/2026-12-03_finder_stats_cleanup.sql 로 월별 합계만 남기고 지운다.

create schema if not exists private;

-- 배열 검사. 표 제약에서 부른다. private 스키마라 공개 API(rpc)로 열리지 않는다
--   finder_distinct: 빈 값(null)·중복이 없음
--   finder_ids_ok:   위 + 원소마다 신발 id 형식. 처음엔 배열을 쉼표로 이어 정규식 하나로 봤는데, 원소 하나에 쉼표가 든
--                    'a1,b2' 가 통과했다(2026-12-03 로컬 시험에서 잡음). 그래서 원소마다 본다
create or replace function private.finder_distinct(a text[]) returns boolean
  language sql immutable
  as $$ select array_position(a, null) is null and cardinality(a) = (select count(distinct x) from unnest(a) x) $$;
create or replace function private.finder_ids_ok(a text[]) returns boolean
  language sql immutable
  as $$ select private.finder_distinct(a) and not exists (select 1 from unnest(a) x where x !~ '^[a-z0-9][a-z0-9-]{1,79}$') $$;
grant usage on schema private to anon;
grant execute on function private.finder_distinct(text[]), private.finder_ids_ok(text[]) to anon;

-- ── 추천 한 번에 한 줄 ─────────────────────────────────────────────
create table if not exists public.finder_runs (
  id           uuid primary key default gen_random_uuid(),
  day          date not null default (now() at time zone 'Asia/Seoul')::date,
  kind         text not null check (kind in ('answered', 'shared_view')),   -- 직접 답함 / 공유 주소로 봄
  use          text check (use in ('daily', 'long', 'tempo', 'racing')),
  level        text check (level in ('beginner', 'intermediate', 'advanced')),
  distance     text check (distance in ('short', 'mid', 'long')),
  gender       text check (gender in ('male', 'female')),
  height_range text check (height_range in ('small', 'mid', 'tall')),
  weight_range text check (weight_range in ('very_light', 'light', 'mid_w', 'heavy')),
  foot_width   text check (foot_width in ('narrow', 'normal', 'wide')),
  foot_type    text check (foot_type in ('flat', 'neutral', 'high_arch')),
  injuries     text[] check (
    cardinality(injuries) <= 5
    and injuries <@ array['none', 'knee', 'ankle', 'achilles', 'plantar']::text[]
    and private.finder_distinct(injuries)
  ),
  budget       int check (budget in (0, 150000, 200000, 250000)),
  shoe_ids     text[] not null check (
    cardinality(shoe_ids) between 1 and 4 and private.finder_ids_ok(shoe_ids)
  ),
  -- 키가 큰 구간의 체중 선택지는 둘뿐이다(화면 선택지와 같게)
  constraint finder_runs_tall_weight check (height_range is distinct from 'tall' or weight_range in ('light', 'heavy')),
  -- 직접 답한 줄은 필수 질문(용도)이 있어야 한다. 키·체중은 안 고르면 null
  -- (2026-12-26 전에는 키·체중도 필수였다 — supabase/2026-12-26_finder_optional_body.sql)
  constraint finder_runs_answered check (kind <> 'answered' or use is not null),
  -- 공유 주소로 본 줄은 용도·신발만. 몸·발·부상·예산이 들어오면 거절
  constraint finder_runs_shared_view check (
    kind <> 'shared_view' or (
      level is null and distance is null and gender is null and height_range is null and weight_range is null
      and foot_width is null and foot_type is null and injuries is null and budget is null
    )
  )
);

-- ── 이후 행동은 따로 센다. 어느 추천에서 나온 행동인지 잇는 칸이 없다 ───────────
create table if not exists public.finder_actions (
  id       uuid primary key default gen_random_uuid(),
  day      date not null default (now() at time zone 'Asia/Seoul')::date,
  action   text not null check (action in ('buy_click', 'share', 'link_copy', 'compare_add')),
  shoe_id  text check (shoe_id ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  -- 구매·비교는 신발이 있어야 하고, 공유·링크 복사는 신발을 받지 않는다
  constraint finder_actions_shoe check (
    (action in ('buy_click', 'compare_add') and shoe_id is not null)
    or (action in ('share', 'link_copy') and shoe_id is null)
  )
);

-- ── 권한 ──────────────────────────────────────────────────────────
alter table public.finder_runs enable row level security;
alter table public.finder_actions enable row level security;

revoke all on public.finder_runs, public.finder_actions from anon, authenticated;
-- 날짜·번호는 서버가 정한다 — 그 두 칸을 뺀 칸에만 넣기 권한
grant insert (kind, use, level, distance, gender, height_range, weight_range, foot_width, foot_type, injuries, budget, shoe_ids)
  on public.finder_runs to anon;
grant insert (action, shoe_id) on public.finder_actions to anon;

drop policy if exists "누구나 넣기만" on public.finder_runs;
create policy "누구나 넣기만" on public.finder_runs for insert to anon with check (true);
drop policy if exists "누구나 넣기만" on public.finder_actions;
create policy "누구나 넣기만" on public.finder_actions for insert to anon with check (true);

-- ── 12개월이 지난 줄을 지운 뒤 남기는 월별 합계 (cleanup SQL 이 채운다) ──────────
-- 칸 하나씩 따로 센다(용도별 몇 줄, 키 구간별 몇 줄 …). 칸을 엮은 조합은 남기지 않는다 — 조합이 사람을 좁힌다
create table if not exists public.finder_runs_monthly (
  month  date not null,   -- 그 달 1일
  kind   text not null,
  field  text not null,   -- 'total' · 'use' · 'level' · … · 'injury' · 'shoe_id'
  value  text not null,   -- 빈 칸은 '(없음)'
  n      int  not null,
  primary key (month, kind, field, value)
);
create table if not exists public.finder_actions_monthly (
  month   date not null,
  action  text not null,
  shoe_id text not null,  -- 신발이 없는 행동은 '(없음)'
  n       int  not null,
  primary key (month, action, shoe_id)
);
alter table public.finder_runs_monthly enable row level security;
alter table public.finder_actions_monthly enable row level security;
revoke all on public.finder_runs_monthly, public.finder_actions_monthly from anon, authenticated;
