/**
 * 달리기 계산식 — 단일 출처 (2026-12-23)
 *
 * 쓰는 곳: app/tools/pace(나눗셈·구간표) · components/RacePredictor(리겔 예측) · components/guide/Gym*(헬스장 러닝 트레이닝 글)
 * 앞의 둘은 화면 안에 있던 식을 그대로 옮겼다. 결과는 scripts/check-pace.mjs 가 옛 식과 대조한다.
 */

export const HALF_KM = 21.0975;
export const FULL_KM = 42.195;

/** 초 → "h:mm:ss" 또는 "m:ss" */
export function fmtClock(sec: number, forceHours = false): string {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (h > 0 || forceHours) return `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  return `${m}:${String(ss).padStart(2, "0")}`;
}

/** 5km 단위 통과 시간 + 결승선 */
export function evenSplits(distKm: number, paceSec: number): { at: number; sec: number }[] {
  const splits: { at: number; sec: number }[] = [];
  for (let d = 5; d < distKm; d += 5) splits.push({ at: d, sec: paceSec * d });
  splits.push({ at: distKm, sec: paceSec * distKm });
  return splits;
}

/** 리겔 공식 T2 = T1 × (D2/D1)^1.06 — 한계와 출처는 components/RacePredictor.tsx */
export function riegel(t1: number, fromKm: number, toKm: number): number {
  return t1 * Math.pow(toKm / fromKm, 1.06);
}

/** km당 2분 30초보다 빠른 기록은 오타로 본다 */
export function isPlausibleRecord(sec: number, km: number): boolean {
  return sec / km >= 150;
}

/* ── 기록 → 훈련 속도 (다니엘스 식) ─────────────────────────────
 * 산소 소비 C(v) = −4.60 + 0.182258v + 0.000104v² (v 는 분당 m)
 * 지속 비율 f(t) = 0.8 + 0.1894393·e^(−0.012778t) + 0.2989558·e^(−0.1932605t) (t 는 분)
 * VDOT = C(v) ÷ f(t)
 * 공개 계산기 2곳과 계수가 같고 공개 다니엘스 표와 맞춰 본 값이다(운영자 확인). 원서와는 맞춰 보지 않았다.
 */
const cost = (v: number) => -4.6 + 0.182258 * v + 0.000104 * v * v;
const share = (min: number) => 0.8 + 0.1894393 * Math.exp(-0.012778 * min) + 0.2989558 * Math.exp(-0.1932605 * min);
/** cost 의 역함수 — 산소 소비가 vo2 인 속도(분당 m) */
const speedAt = (vo2: number) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (vo2 + 4.6))) / (2 * 0.000104);
const toKmh = (mPerMin: number) => mPerMin * 0.06;

export function vdotOf(km: number, sec: number): number {
  const min = sec / 60;
  return cost((km * 1000) / min) / share(min);
}

/** 이 VDOT 로 m 미터를 달리는 시간(분) — 이분법. 시간이 길수록 필요한 VDOT 가 낮아진다 */
function minutesFor(vdot: number, meters: number): number {
  let lo = 1, hi = 600;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (cost(meters / mid) / share(mid) > vdot) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 훈련 속도(시속 km). jog 는 사이 조깅 — 가벼운 러닝 범위(59~74%)의 느린 끝 */
export type TrainSpeeds = { jog: number; easy: number; tempo: number; km1: number; m400: number };
export type SpeedKey = keyof TrainSpeeds;

export function trainSpeeds(vdot: number): TrainSpeeds {
  return {
    jog: toKmh(speedAt(vdot * 0.59)),
    easy: toKmh(speedAt(vdot * 0.7)),
    tempo: toKmh(speedAt(vdot * share(60))), // 60분 동안 낼 수 있는 속도
    km1: toKmh(speedAt(vdot * share(12))), // 12분 동안 낼 수 있는 속도
    m400: toKmh(1609.344 / minutesFor(vdot, 1609.344)), // 같은 VDOT 의 1마일 기록 속도
  };
}

/* ── 열량 (미국스포츠의학회 식) ───────────────────────────────
 * 걷기 VO2 = 3.5 + 0.1v + 1.8vG · 달리기 VO2 = 3.5 + 0.2v + 0.9vG (v 는 분당 m, G 는 소수) — PMID 32560313 표 1
 * 산소 1L = 5kcal — PMID 39867647. 3.5 가 쉬고 있을 때의 몫이라 결과에 쉴 때 열량이 들어 있다.
 */
export function kcalPerMin(mode: "walk" | "run", kmh: number, gradePct: number, kg: number): number {
  const v = (kmh * 1000) / 60;
  const g = gradePct / 100;
  const vo2 = mode === "walk" ? 3.5 + 0.1 * v + 1.8 * v * g : 3.5 + 0.2 * v + 0.9 * v * g;
  return ((vo2 * kg) / 1000) * 5;
}
