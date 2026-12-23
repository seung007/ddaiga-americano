import { kcalPerMin, type SpeedKey, type TrainSpeeds } from "@/lib/pace";

/**
 * 헬스장 러닝 트레이닝 — 훈련 8가지의 순서 (2026-12-23)
 *
 * 글(app/injury/gym-running)의 순서표 · 속도와 열량 계산 · 타이머가 모두 여기서 나온다.
 * 구성 값의 출처는 docs/판정/gym-running.jsonl 과 글의 머리 주석에 있다. 아래는 이 파일에서 새로 정한 것만 적는다.
 *
 * 시간을 바꿀 수 있는 범위(amount)
 *   경사 걷기 70분까지 = 걷기 시험이 한 번에 50~70분(PMID 25566464)
 *   가벼운 러닝 60분까지 = 이어 달리기 시험이 30~60분(PMID 32485945)
 *   장거리 달리기 35~90분 = 시험이 늘려 간 범위(PMID 24738073)
 *   템포 15~25분 · 1km 4~5번 · 400m 6~8번 · 30초 4~6번 = 훈련 종류 글의 값
 *   열량으로 맞출 때도 이 범위를 넘지 않는다 — 열량을 채우려고 인터벌을 더 하게 하지 않는다
 * 걷기 속도
 *   준비·사이·끝 걷기에 속도가 안 적힌 훈련은 열량을 셈할 때 시속 4km 로 본다(편한 걷기 속도를 잰 값, PMID 36895797)
 *   경사 걷기는 기사에 나온 범위의 가장 낮은 값에서 시작한다(시속 4km · 경사 3%, 준비와 끝은 시속 3km · 평지)
 * 사이 조깅은 가벼운 러닝 범위(59~74%)의 느린 끝으로 셈한다. 연구 값이 아니다
 * 30초 전력은 러닝머신 시속의 근거가 없어 속도를 비워 둔다 — 기록을 넣어도 숫자가 안 나오고, 직접 넣으면 열량이 나온다
 */

export type Seg = {
  name: string;
  mode: "walk" | "run";
  /** 시간(초) 또는 거리(m) 중 하나 */
  sec?: number;
  meters?: number;
  /** 기록에서 나오는 속도 이름 · 정해진 시속 · 근거가 없어 비움(null) */
  speed: SpeedKey | number | null;
  grade: number;
  /** 숫자 대신 보는 기준 */
  cue: string;
};

export type Amount =
  | { kind: "min"; min: number; max: number; def: number; step: number }
  | { kind: "reps"; min: number; max: number; def: number; step: number };

export type Routine = {
  id: string;
  name: string;
  before: Seg[];
  main: Seg;
  rest?: Seg;
  /** 마지막 반복 뒤에도 쉬는 구간을 넣나 */
  restAfterLast?: boolean;
  after: Seg[];
  amount: Amount;
};

const WALK = 4;
const TALK = { easy: "말이 편하게 나옴", tempo: "말이 끊기기 시작함", fast: "말이 거의 안 나옴", back: "숨이 돌아오게" };
const walk5 = (name: string, cue: string): Seg => ({ name, mode: "walk", sec: 300, speed: WALK, grade: 0, cue });
const easy10 = (name: string): Seg => ({ name, mode: "run", sec: 600, speed: "easy", grade: 0, cue: TALK.easy });

export const ROUTINES = {
  "incline-walk": {
    id: "incline-walk",
    name: "경사 걷기",
    before: [{ name: "준비 걷기", mode: "walk", sec: 300, speed: 3, grade: 0, cue: "시속 3~4km, 경사 0~2%" }],
    main: { name: "오르막 걷기", mode: "walk", speed: WALK, grade: 3, cue: "시속 4~5km, 경사 3~6%" },
    after: [{ name: "끝 걷기", mode: "walk", sec: 300, speed: 3, grade: 0, cue: "천천히" }],
    amount: { kind: "min", min: 10, max: 70, def: 20, step: 5 },
  },
  "walk-run": {
    id: "walk-run",
    name: "걷기-달리기",
    before: [walk5("준비 걷기", "편하게")],
    main: { name: "달리기", mode: "run", sec: 60, speed: "easy", grade: 0, cue: TALK.easy },
    rest: { name: "사이 걷기", mode: "walk", sec: 120, speed: WALK, grade: 0, cue: TALK.back },
    restAfterLast: true,
    after: [walk5("끝 걷기", "천천히")],
    amount: { kind: "reps", min: 6, max: 8, def: 6, step: 2 },
  },
  easy: {
    id: "easy",
    name: "가벼운 러닝",
    before: [walk5("준비 걷기", "편하게")],
    main: { name: "이어 달리기", mode: "run", speed: "easy", grade: 0, cue: TALK.easy },
    after: [walk5("끝 걷기", "천천히")],
    amount: { kind: "min", min: 10, max: 60, def: 20, step: 5 },
  },
  long: {
    id: "long",
    name: "장거리 달리기",
    before: [],
    main: { name: "이어 달리기", mode: "run", speed: "easy", grade: 0, cue: TALK.easy },
    after: [],
    amount: { kind: "min", min: 35, max: 90, def: 60, step: 5 },
  },
  tempo: {
    id: "tempo",
    name: "템포 달리기",
    before: [easy10("준비 달리기")],
    main: { name: "템포 달리기", mode: "run", speed: "tempo", grade: 0, cue: TALK.tempo },
    after: [easy10("끝 달리기")],
    amount: { kind: "min", min: 15, max: 25, def: 20, step: 5 },
  },
  km1: {
    id: "km1",
    name: "1km 인터벌",
    before: [easy10("준비 달리기")],
    main: { name: "빠르게", mode: "run", meters: 1000, speed: "km1", grade: 0, cue: TALK.fast },
    rest: { name: "사이 조깅", mode: "run", sec: 120, speed: "jog", grade: 0, cue: TALK.back },
    after: [easy10("끝 달리기")],
    amount: { kind: "reps", min: 4, max: 5, def: 5, step: 1 },
  },
  m400: {
    id: "m400",
    name: "400m 인터벌",
    before: [easy10("준비 달리기")],
    main: { name: "빠르게", mode: "run", meters: 400, speed: "m400", grade: 0, cue: TALK.fast },
    rest: { name: "사이 조깅", mode: "run", sec: 90, speed: "jog", grade: 0, cue: TALK.back },
    after: [easy10("끝 달리기")],
    amount: { kind: "reps", min: 6, max: 8, def: 6, step: 1 },
  },
  sprint: {
    id: "sprint",
    name: "30초 전력",
    before: [easy10("준비 달리기")],
    main: { name: "전력 달리기", mode: "run", sec: 30, speed: null, grade: 0, cue: TALK.fast },
    rest: { name: "사이 걷기", mode: "walk", sec: 180, speed: WALK, grade: 0, cue: TALK.back },
    after: [walk5("끝 걷기", "천천히")],
    amount: { kind: "reps", min: 4, max: 6, def: 4, step: 1 },
  },
} as const satisfies Record<string, Routine>;

export type RoutineId = keyof typeof ROUTINES;

/** 실제로 도는 구간 하나 — sec 가 null 이면 속도를 몰라 시간을 셈하지 못한 거리 구간이다 */
export type Step = { name: string; mode: "walk" | "run"; sec: number | null; meters?: number; kmh: number | null; grade: number; cue: string; rep?: [number, number] };

/** 러닝머신 단추는 속도 0.1, 경사 0.5 씩 바뀐다(제조사 4곳 설명서, 운영자 확인) — 계산도 화면에 보이는 값으로 한다 */
export const SPEED_STEP = 0.1;
export const GRADE_STEP = 0.5;
export const round1 = (v: number) => Math.round(v * 10) / 10;

export function speedOf(seg: Seg, speeds: TrainSpeeds | null): number | null {
  if (typeof seg.speed === "number") return seg.speed;
  if (seg.speed === null || !speeds) return null;
  return round1(speeds[seg.speed]);
}

/** amount 는 반복 횟수 또는 분. main 은 방문자가 ± 로 바꾼 속도와 경사 */
export function buildSteps(r: Routine, amount: number, speeds: TrainSpeeds | null, main: { kmh: number | null; grade: number }): Step[] {
  const one = (seg: Seg, kmh = speedOf(seg, speeds), grade = seg.grade, rep?: [number, number], sec = seg.sec): Step => ({
    name: seg.name,
    mode: seg.mode,
    kmh,
    grade,
    cue: seg.cue,
    meters: seg.meters,
    sec: sec ?? (seg.meters && kmh ? seg.meters / (kmh / 3.6) : null),
    ...(rep ? { rep } : {}),
  });
  const steps = r.before.map((s) => one(s));
  if (r.amount.kind === "min") steps.push(one(r.main, main.kmh, main.grade, undefined, amount * 60));
  else
    for (let i = 1; i <= amount; i++) {
      steps.push(one(r.main, main.kmh, main.grade, [i, amount]));
      if (r.rest && (i < amount || r.restAfterLast)) steps.push(one(r.rest, speedOf(r.rest, speeds), r.rest.grade, [i, amount]));
    }
  return [...steps, ...r.after.map((s) => one(s))];
}

/** 모두 몇 초. 하나라도 모르면 null */
export function totalSec(steps: Step[]): number | null {
  return steps.reduce<number | null>((a, s) => (a === null || s.sec === null ? null : a + s.sec), 0);
}

/** 쉬고 있을 때 쓰는 열량이 들어간 값. 속도를 모르는 구간이 있으면 null */
export function totalKcal(steps: Step[], kg: number): number | null {
  return steps.reduce<number | null>(
    (a, s) => (a === null || s.sec === null || s.kmh === null ? null : a + (kcalPerMin(s.mode, s.kmh, s.grade, kg) * s.sec) / 60),
    0,
  );
}

/** 목표 열량을 처음 넘는 양. 범위 끝까지 해도 모자라면 끝 값과 reached=false */
export function amountForKcal(r: Routine, target: number, kcalAt: (amount: number) => number | null): { amount: number; reached: boolean } | null {
  const step = r.amount.kind === "min" ? 1 : r.amount.step;
  for (let a = r.amount.min; a <= r.amount.max; a += step) {
    const k = kcalAt(a);
    if (k === null) return null;
    if (k >= target) return { amount: a, reached: true };
  }
  return { amount: r.amount.max, reached: false };
}
