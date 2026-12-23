#!/usr/bin/env node
/**
 * 달리기 계산식 검사 (2026-12-23, lib/pace.ts · lib/guide/gymRoutines.ts)
 *
 * 실패로 잡는 것
 *  ① 정해 둔 시험 값: 10km 50분의 VDOT 와 훈련 속도 · 70kg 의 걷기/달리기 열량
 *  ② 페이스 계산기(app/tools/pace)와 기록 예측(components/RacePredictor)의 결과가 옮기기 전 식과 다름
 *  ③ 헬스장 훈련: 순서에 시간도 거리도 없는 구간 · 기록을 넣었는데 시간이 안 나옴 · 범위를 넘는 양 · 열량 맞추기가 목표에 못 미침
 *  ④ 훈련 이름과 기준 글자에 낫표나 「~니다」(글 틀 검사는 .ts 파일의 글자를 못 읽는다)
 *
 * 아직 npm run check 목록(scripts/check-all.mjs)에 없다 — 2026-12-23 에 PR 101 이 그 파일을 고치고 있어 겹치지 않게 두었다.
 * 그 PR 이 머지되면 CHECKS 에 한 줄 더한다. 그 전에는 node scripts/check-pace.mjs 로 돌린다.
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const P = await jiti.import(path.join(ROOT, "lib/pace.ts"));
const G = await jiti.import(path.join(ROOT, "lib/guide/gymRoutines.ts"));
const bad = [];
const eq = (what, got, want) => { if (got !== want) bad.push(`${what}: ${got} (맞는 값 ${want})`); };

// ① 시험 값
const vdot = P.vdotOf(10, 50 * 60);
const sp = P.trainSpeeds(vdot);
eq("10km 50분 VDOT", vdot.toFixed(1), "40.0");
eq("가벼운 러닝 시속", sp.easy.toFixed(1), "9.8");
eq("템포 시속", sp.tempo.toFixed(1), "11.9");
eq("1km 인터벌 시속", sp.km1.toFixed(1), "13.0");
eq("400m 인터벌 시속", sp.m400.toFixed(1), "13.6");
eq("70kg 시속 5km 경사 6% 걷기 30분", (P.kcalPerMin("walk", 5, 6, 70) * 30).toFixed(1), "218.8");
eq("70kg 시속 10km 경사 1% 달리기 30분", (P.kcalPerMin("run", 10, 1, 70) * 30).toFixed(1), "402.5");

// ② 옮기기 전 식 — 2026-12-23 까지 두 화면 안에 있던 글자 그대로
function oldFmt(sec, forceHours = false) {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  if (h > 0 || forceHours) return `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  return `${m}:${String(ss).padStart(2, "0")}`;
}
let n = 0;
for (const km of [0.4, 5, 7.3, 10, 21.0975, 42.195])
  for (let t = 60; t <= 6 * 3600; t += 977) {
    n++;
    eq(`시간 표기 ${t}초`, P.fmtClock(t, true) + P.fmtClock(t / km), oldFmt(t, true) + oldFmt(t / km));
    const pace = t / km, old = [];
    for (let d = 5; d < km; d += 5) old.push({ at: d, sec: pace * d });
    old.push({ at: km, sec: pace * km });
    eq(`구간표 ${km}km ${t}초`, JSON.stringify(P.evenSplits(km, pace)), JSON.stringify(old));
    for (const to of [5, 10, 21.0975, 42.195]) eq(`예측 ${km}→${to}km ${t}초`, P.riegel(t, km, to), t * Math.pow(to / km, 1.06));
    eq(`오타 판정 ${km}km ${t}초`, P.isPlausibleRecord(t, km), t / km >= 150);
  }

// ③ 헬스장 훈련
const list = Object.values(G.ROUTINES);
for (const r of list) {
  const { min, max, def } = r.amount;
  if (def < min || def > max) bad.push(`${r.name}: 처음 양 ${def} 가 범위 ${min}~${max} 밖`);
  const kmh = G.speedOf(r.main, sp) ?? 15; // 30초 전력은 방문자가 넣는 칸이라 시험용 값
  const at = (a) => G.totalKcal(G.buildSteps(r, a, sp, { kmh, grade: r.main.grade }), 70);
  for (const a of [min, def, max]) {
    for (const s of G.buildSteps(r, a, null, { kmh: null, grade: 0 })) if (s.sec === null && !s.meters) bad.push(`${r.name}: ${s.name} 에 시간도 거리도 없음`);
    const known = G.buildSteps(r, a, sp, { kmh, grade: r.main.grade });
    if (!(G.totalSec(known) > 0)) bad.push(`${r.name}: 기록을 넣어도 모두 몇 분인지 안 나옴`);
    if (!(at(a) > 0)) bad.push(`${r.name}: 열량이 안 나옴`);
  }
  const target = (at(min) + at(max)) / 2, hit = G.amountForKcal(r, target, at);
  if (!hit?.reached || at(hit.amount) < target || hit.amount > max) bad.push(`${r.name}: 목표 ${target.toFixed(0)}kcal 에 못 맞춤`);
  const over = G.amountForKcal(r, at(max) + 1, at);
  if (over.reached || over.amount !== max) bad.push(`${r.name}: 목표가 범위를 넘을 때 끝 값 ${max} 가 아님`);
  // ④
  for (const t of [r.name, ...[...r.before, r.main, r.rest, ...r.after].filter(Boolean).flatMap((s) => [s.name, s.cue])])
    if (/[「」]|니다/.test(t)) bad.push(`${r.name}: 화면 글자 ${t}`);
}
if (list.length !== 8) bad.push(`훈련 ${list.length}개 — 8개`);

if (bad.length) {
  console.error(`계산식 검사 실패 ${bad.length}건`);
  for (const b of bad.slice(0, 40)) console.error("  - " + b);
  process.exit(1);
}
console.log(`계산식: 시험 값 7개 · 옮기기 전 식과 대조 ${n}가지 입력 · 헬스장 훈련 ${list.length}개 통과`);
