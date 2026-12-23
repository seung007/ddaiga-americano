"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Minus, Plus, Timer } from "lucide-react";
import GymTimer from "@/components/guide/GymTimer";
import { fmtDuration } from "@/lib/guide/walkRun";
import { HALF_KM, isPlausibleRecord, trainSpeeds, vdotOf } from "@/lib/pace";
import {
  GRADE_STEP,
  ROUTINES,
  SPEED_STEP,
  amountForKcal,
  buildSteps,
  round1,
  speedOf,
  totalKcal,
  totalSec,
  type Routine,
  type RoutineId,
  type Seg,
} from "@/lib/guide/gymRoutines";

/**
 * 헬스장 러닝 트레이닝 — 기록·몸무게 입력 칸과 훈련 카드 (2026-12-23)
 *
 * 입력 칸 하나를 카드 8개가 함께 쓴다. 넣은 값은 이 화면의 메모리에만 둔다 — 저장하지 않고 통계로도 보내지 않는다
 * (몸무게는 개인 정보라서). 기록이 없으면 숫자 없이 말하기 기준만 보인다.
 */

type Mine = { km: number; h: string; m: string; s: string; kg: string };
let mine: Mine = { km: 10, h: "", m: "", s: "", kg: "" };
const EMPTY = mine;
const listeners = new Set<() => void>();
const setMine = (patch: Partial<Mine>) => {
  mine = { ...mine, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** 걷는 속도(시속 4km)보다 느린 기록도 오타로 본다 */
const SLOWEST_SEC_PER_KM = 900;

function useMine() {
  const v = useSyncExternalStore(subscribe, () => mine, () => EMPTY);
  return useMemo(() => {
    const sec = (Number(v.h) || 0) * 3600 + (Number(v.m) || 0) * 60 + (Number(v.s) || 0);
    const ok = sec > 0 && isPlausibleRecord(sec, v.km) && sec / v.km <= SLOWEST_SEC_PER_KM;
    const kg = Number(v.kg) || 0;
    return { v, wrong: sec > 0 && !ok, speeds: ok ? trainSpeeds(vdotOf(v.km, sec)) : null, kg: kg >= 30 && kg <= 200 ? kg : null };
  }, [v]);
}

const RACES = [
  { label: "5km", km: 5 },
  { label: "10km", km: 10 },
  { label: "하프", km: HALF_KM },
] as const;

const box = "h-11 rounded-lg border border-gray-300 bg-white px-2 text-center text-base focus:outline-none focus:ring-2 focus:ring-emerald-300";
const chip = (on: boolean) =>
  `h-11 rounded-full border px-4 text-base ${on ? "border-emerald-700 bg-emerald-700 font-semibold text-white" : "border-gray-300 bg-white text-gray-700"}`;

export function GymSetup() {
  const { v, wrong, speeds } = useMine();
  const digits = (n: number) => (e: React.ChangeEvent<HTMLInputElement>) => e.target.value.replace(/\D/g, "").slice(0, n);
  return (
    <section id="my-record" aria-label="내 기록과 몸무게" className="mt-6 scroll-mt-20 rounded-2xl border border-gray-200 p-4">
      <p className="text-lg font-bold text-gray-900">내 기록과 몸무게</p>
      <p className="mt-1 break-keep text-sm leading-[1.7] text-gray-600">
        넣으면 아래 훈련마다 속도와 열량이 나와요. 기록이 없으면 비워 두고 말하기 기준으로 맞추면 돼요.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="기록을 잰 거리">
        {RACES.map((r) => (
          <button key={r.label} type="button" aria-pressed={v.km === r.km} onClick={() => setMine({ km: r.km })} className={chip(v.km === r.km)}>
            {r.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-center gap-1.5">
          {([["h", "시간"], ["m", "분"], ["s", "초"]] as const).map(([k, unit]) => (
            <label key={k} className="flex items-center gap-1 text-sm text-gray-600">
              <input inputMode="numeric" value={v[k]} placeholder="0" onChange={(e) => setMine({ [k]: digits(2)(e) })} className={`${box} w-12`} aria-label={`최근 기록 ${unit}`} />
              {unit}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-1 text-sm text-gray-600">
          <span className="mr-1">몸무게</span>
          <input inputMode="numeric" value={v.kg} placeholder="0" onChange={(e) => setMine({ kg: digits(3)(e) })} className={`${box} w-16`} aria-label="몸무게" />
          kg
        </label>
      </div>
      {wrong && <p role="status" className="mt-3 break-keep text-sm text-red-700">기록을 다시 봐 주세요. 1km에 2분 30초보다 빠르거나 15분보다 느리게 나와요.</p>}
      {speeds && (
        <div role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-950">
          <p className="font-semibold">내 훈련 속도 (시속 km)</p>
          <dl className="mt-1 grid grid-cols-2 gap-x-6 gap-y-1">
            {([["가벼운 러닝", speeds.easy], ["템포 달리기", speeds.tempo], ["1km", speeds.km1], ["400m", speeds.m400]] as const).map(([n, k]) => (
              <div key={n} className="flex justify-between gap-2">
                <dt>{n}</dt>
                <dd className="font-semibold tabular-nums">{k.toFixed(1)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <p className="mt-3 break-keep text-xs leading-[1.7] text-gray-500">
        속도는 다니엘스 식으로 셈한 추정값이고 평지 기준이에요. 넣은 값은 저장하지 않아요. 화면을 닫으면 사라져요.
      </p>
    </section>
  );
}

/** ± 단추 — 값이 없으면 직접 넣을 때까지 누를 수 없다 */
function Stepper({ label, value, unit, step, min, max, digits, onChange }: {
  label: string; value: number | null; unit: string; step: number; min: number; max: number; digits: number; onChange: (v: number | null) => void;
}) {
  // 글자를 치는 동안에는 친 그대로 보여 준다(「9.」에서 멈춰도 지워지지 않게)
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const move = (d: number) => { if (value !== null) { setDraft(null); onChange(round1(clamp(value + d * step))); } };
  const btn = "grid size-11 shrink-0 place-items-center rounded-full border border-gray-300 bg-white text-gray-800 disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-base text-gray-700">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label={`${label} 내리기`} disabled={value === null || value <= min} onClick={() => move(-1)} className={btn}><Minus size={18} aria-hidden /></button>
        <label className="flex w-24 items-center justify-center gap-0.5 text-base">
          <input
            inputMode="decimal"
            aria-label={label}
            value={draft ?? (value === null ? "" : value.toFixed(digits))}
            placeholder="직접"
            onChange={(e) => {
              const t = e.target.value.replace(/[^\d.]/g, "").slice(0, 4);
              setDraft(t);
              const n = Number(t);
              onChange(t && Number.isFinite(n) && n >= min && n <= max ? round1(n) : null);
            }}
            onBlur={() => setDraft(null)}
            className="h-11 w-14 rounded-lg border border-gray-300 bg-white text-center font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
          <span className="text-sm text-gray-600">{unit}</span>
        </label>
        <button type="button" aria-label={`${label} 올리기`} disabled={value === null || value >= max} onClick={() => move(1)} className={btn}><Plus size={18} aria-hidden /></button>
      </div>
    </div>
  );
}

const td = "break-keep px-2 py-2 align-top";

export function GymRoutine({ id }: { id: RoutineId }) {
  const r: Routine = ROUTINES[id];
  const { speeds, kg } = useMine();
  const reps = r.amount.kind === "reps";
  const unit = reps ? "번" : "분";

  const [amountSet, setAmount] = useState<number>(r.amount.def);
  /** undefined = 기록에서 나온 값을 그대로 쓴다 · null = 지우고 비워 둔 상태 */
  const [kmhSet, setKmh] = useState<number | null | undefined>(undefined);
  const [grade, setGrade] = useState<number>(r.main.grade);
  const [byKcal, setByKcal] = useState(false);
  const [target, setTarget] = useState("");
  const [adjust, setAdjust] = useState(false);
  const [timer, setTimer] = useState<"none" | "open" | "closed">("none");

  const kmh = kmhSet === undefined ? speedOf(r.main, speeds) : kmhSet;
  const kcalAt = (a: number) => (kg === null ? null : totalKcal(buildSteps(r, a, speeds, { kmh, grade }), kg));
  const want = Number(target) || 0;
  const hit = byKcal && want > 0 ? amountForKcal(r, want, kcalAt) : null;
  const amount = hit ? hit.amount : amountSet;

  const steps = useMemo(() => buildSteps(r, amount, speeds, { kmh, grade }), [r, amount, speeds, kmh, grade]);
  const sec = totalSec(steps);
  const kcal = kg === null ? null : totalKcal(steps, kg);
  const needsRecord = [...r.before, ...(r.rest ? [r.rest] : []), ...r.after].some((s) => speedOf(s, speeds) === null);
  /** 열량이 안 나오는 이유 한 줄 */
  const missing = kcal !== null ? null : kg === null
    ? "몸무게를 넣으면 열량이 나와요."
    : needsRecord || (kmh === null && r.main.speed !== null) ? "최근 기록을 넣으면 열량이 나와요." : "전력 달리기 속도를 넣으면 열량이 나와요.";

  const settingOf = (s: Seg, k: number | null, g: number) => (k === null ? s.cue : `시속 ${k.toFixed(1)}km${g ? ` · 경사 ${g}%` : ""}`);
  const rows: { part: string; time: string; main: string; sub?: string }[] = [];
  const add = (s: Seg, time: string, k = speedOf(s, speeds), g = s.grade) => {
    // 걷기 시속 4km 는 열량 셈에만 쓰는 값이라 표에는 기준만 적는다. 경사 걷기는 기사에 나온 범위를 그대로 적는다
    const plain = s.mode === "walk" || k === null;
    rows.push({ part: s.name, time, main: plain ? s.cue : settingOf(s, k, g), sub: plain ? undefined : s.cue });
  };
  r.before.forEach((s) => add(s, fmtDuration(s.sec ?? 0)));
  const each = r.main.meters ? (r.main.meters >= 1000 ? "1km" : `${r.main.meters}m`) : fmtDuration(r.main.sec ?? 0);
  if (r.main.mode === "walk") rows.push({ part: r.main.name, time: `${amount}분`, main: settingOf(r.main, kmh, grade), sub: r.main.cue });
  else add(r.main, reps ? `${each}씩 ${amount}번` : `${amount}분`, kmh, grade);
  if (r.rest) add(r.rest, `${fmtDuration(r.rest.sec ?? 0)}씩`);
  r.after.forEach((s) => add(s, fmtDuration(s.sec ?? 0)));

  const sum = [sec === null ? null : `모두 ${fmtDuration(Math.round(sec / 60) * 60)}`, kcal === null ? null : `약 ${Math.round(kcal)}kcal`].filter(Boolean).join(" · ");
  // 속도나 양을 바꾸면 처음부터 — 옛 순서로 남은 시간을 보여 주지 않게 타이머를 새로 만든다
  const sig = JSON.stringify(steps);

  return (
    <div className="mt-4 rounded-2xl border border-gray-200 p-3">
      <table className="w-full border-collapse text-base">
        <thead>
          <tr className="bg-gray-100 text-left text-sm">
            <th className="p-2">순서</th>
            <th className="whitespace-nowrap p-2">{r.main.meters ? "시간·거리" : "시간"}</th>
            <th className="p-2">속도·세기</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.part} className="border-t border-gray-100">
              <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>{x.part}</td>
              <td className={`${td} whitespace-nowrap tabular-nums text-gray-800`}>{x.time}</td>
              <td className={`${td} text-gray-700`}>
                {x.main}
                {x.sub && <span className="block text-sm text-gray-500">{x.sub}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {r.id === "walk-run" && !byKcal && (
        <div className="mt-2 flex items-center gap-2" role="group" aria-label="반복 횟수">
          {[r.amount.min, r.amount.max].map((n) => (
            <button key={n} type="button" aria-pressed={amount === n} onClick={() => setAmount(n)} className={chip(amount === n)}>{n}번</button>
          ))}
        </div>
      )}

      <p role="status" className="mt-2 break-keep px-2 text-base font-semibold text-gray-900">
        {sum}
        {missing && <span className="block text-sm font-normal text-gray-500">{missing}</span>}
      </p>
      {kcal !== null && <p className="px-2 text-sm text-gray-500">쉬고 있을 때 쓰는 열량이 포함된 값이에요.</p>}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setTimer("open")}
          className="flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-emerald-700 text-base font-semibold text-white hover:bg-emerald-800"
        >
          <Timer size={18} aria-hidden />
          타이머 시작
        </button>
        <button
          type="button"
          aria-expanded={adjust}
          onClick={() => setAdjust((v) => !v)}
          className="h-12 whitespace-nowrap rounded-full border border-gray-300 px-4 text-base text-gray-700"
        >
          {reps ? "속도·횟수" : "속도·시간"} 바꾸기
        </button>
      </div>

      {adjust && (
        <div className="mt-3 space-y-3 rounded-xl bg-gray-50 p-3">
          <Stepper label="시속" unit="km" value={kmh} step={SPEED_STEP} min={1} max={25} digits={1} onChange={setKmh} />
          <Stepper label="경사" unit="%" value={grade} step={GRADE_STEP} min={0} max={15} digits={1} onChange={(v) => setGrade(v ?? 0)} />
          <div className="flex gap-2" role="group" aria-label="맞추는 방법">
            <button type="button" aria-pressed={!byKcal} onClick={() => setByKcal(false)} className={`${chip(!byKcal)} flex-1 whitespace-nowrap !px-1 !text-sm`}>{reps ? "횟수로" : "시간으로"} 맞추기</button>
            <button type="button" aria-pressed={byKcal} onClick={() => setByKcal(true)} className={`${chip(byKcal)} flex-1 whitespace-nowrap !px-1 !text-sm`}>칼로리로 맞추기</button>
          </div>
          {byKcal ? (
            <div>
              <label className="flex items-center justify-between gap-2 text-base text-gray-700">
                목표
                <span className="flex items-center gap-1">
                  <input inputMode="numeric" value={target} placeholder="200" onChange={(e) => setTarget(e.target.value.replace(/\D/g, "").slice(0, 4))} className={`${box} w-20`} aria-label="목표 칼로리" />
                  kcal
                </span>
              </label>
              <p role="status" className="mt-2 break-keep text-sm leading-[1.7] text-gray-700">
                {want > 0 && (missing ?? (hit && (hit.reached
                  ? `${r.main.name} ${hit.amount}${unit}이면 돼요.`
                  : `이 훈련은 ${r.amount.max}${unit}까지만 권해요. 거기까지 약 ${Math.round(kcal ?? 0)}kcal예요.`)))}
              </p>
            </div>
          ) : (
            <Stepper label={r.main.name} unit={unit} value={amount} step={r.amount.step} min={r.amount.min} max={r.amount.max} digits={0} onChange={(v) => setAmount(v ?? r.amount.def)} />
          )}
        </div>
      )}

      {timer !== "none" && <GymTimer key={sig} id={r.id} name={r.name} steps={steps} open={timer === "open"} onClose={() => setTimer("closed")} />}
    </div>
  );
}
