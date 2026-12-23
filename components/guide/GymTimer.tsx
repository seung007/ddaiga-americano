"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { gtagEvent } from "@/lib/gtag";
import { fmtClock } from "@/lib/pace";
import { fmtDuration } from "@/lib/guide/walkRun";
import type { Step } from "@/lib/guide/gymRoutines";

/**
 * 헬스장 러닝 트레이닝 타이머 — 화면을 덮는 창 (2026-12-23)
 *
 * app/tools/run-30/Run30Client.tsx 의 타이머를 보고 새로 만들었다(그 파일은 고치지 않았다). 거기서 가져온 생각:
 *   · 틱 수를 세지 않고 Date.now() 차이를 더한다 — 화면이 가려져 틱이 느려져도 시간이 밀리지 않는다
 *   · 한 틱이 너무 길면(화면이 꺼져 멈췄다 깨어남) 그만큼만 더하고 화면에 알린다
 *   · 음성·진동·화면 켜 두기는 있을 때만 쓴다
 * 다른 점: 거리로 뛰는 구간(1km, 400m)은 속도를 모르면 끝나는 때를 셈할 수 없다. 그때는 시간을 세면서
 *   「다 달렸어요」를 누를 때까지 기다린다. 창을 닫으면 멈추고, 다시 열면 이어서 한다.
 */

const MAX_TICK_JUMP_MS = 5 * 60 * 1000;
const noop = () => () => {};
const canSpeak = () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

function speak(text: string) {
  if (typeof window === "undefined" || !canSpeak()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ko-KR";
    window.speechSynthesis.speak(u);
  } catch {
    /* 음성이 안 되면 화면만 */
  }
}

/** 구간 길이 — 시간을 알면 시간, 모르면 거리 */
const lengthOf = (s: Step) => (s.meters ? (s.meters >= 1000 ? `${s.meters / 1000}km` : `${s.meters}m`) : fmtDuration(s.sec ?? 0));
const settingOf = (s: Step) => (s.kmh === null ? s.cue : `시속 ${s.kmh.toFixed(1)}km${s.grade ? ` · 경사 ${s.grade}%` : ""}`);

export default function GymTimer({ id, name, steps, open, onClose }: { id: string; name: string; steps: Step[]; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** pos.i = 지금 구간(steps.length 면 끝), pos.ms = 그 구간에서 지난 시간 */
  const [pos, setPos] = useState({ i: 0, ms: 0 });
  const posRef = useRef(pos);
  const lastRef = useRef(0);
  const [running, setRunning] = useState(false);
  const [gap, setGap] = useState(false);
  const [voice, setVoice] = useState(true);
  const voiceRef = useRef(true);
  const voiceOk = useSyncExternalStore(noop, canSpeak, () => true);
  const wake = useRef<WakeLockSentinel | null>(null);

  const cue = useCallback((text: string, pattern: number[]) => {
    if (voiceRef.current) speak(text);
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* 진동을 못 쓰는 기기 */
    }
  }, []);

  const moveTo = useCallback((i: number, ms: number) => {
    posRef.current = { i, ms };
    setPos(posRef.current);
  }, []);

  const announce = useCallback(
    (i: number) => {
      const s = steps[i];
      if (!s) {
        setRunning(false);
        cue("다 했어요. 수고했어요.", [400, 150, 400, 150, 400]);
        return;
      }
      cue(`${s.name} ${lengthOf(s)}`, s.mode === "run" ? [300, 120, 300] : [600]);
    },
    [steps, cue],
  );

  const tick = useCallback(() => {
    const now = Date.now();
    let delta = Math.max(0, now - lastRef.current);
    lastRef.current = now;
    if (delta > MAX_TICK_JUMP_MS) {
      delta = MAX_TICK_JUMP_MS;
      setGap(true);
    }
    let { i, ms } = posRef.current;
    const from = i;
    if (i >= steps.length) return;
    ms += delta;
    // 여러 구간을 한 번에 지났으면 지금 구간만 알린다. 시간을 모르는 구간에서는 넘어가지 않는다
    for (let sec = steps[i].sec; sec !== null && ms >= sec * 1000; sec = steps[i].sec) {
      ms -= sec * 1000;
      i += 1;
      if (i >= steps.length) { ms = 0; break; }
    }
    moveTo(i, ms);
    if (i !== from) announce(i);
  }, [steps, moveTo, announce]);

  // 도는 동안: 틱 · 화면 켜 두기(가려졌다 돌아오면 브라우저가 풀어 버려서 다시 잡는다)
  useEffect(() => {
    if (!running) return;
    let off = false;
    const hold = async () => {
      if (!("wakeLock" in navigator)) return;
      try {
        const s = await navigator.wakeLock.request("screen");
        if (off) void s.release();
        else wake.current = s;
      } catch {
        /* 절전 모드에서는 거절될 수 있다 */
      }
    };
    lastRef.current = Date.now();
    const t = setInterval(tick, 250);
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      tick();
      void hold();
    };
    void hold();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      off = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
      void wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running, tick]);

  // 창 열고 닫기 + 뒤 화면이 밀리지 않게. 닫을 때 말하던 음성도 멈춘다
  useEffect(() => {
    if (!open) return;
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = before;
      if (canSpeak()) window.speechSynthesis.cancel();
    };
  }, [open]);

  const done = pos.i >= steps.length;
  const fresh = pos.i === 0 && pos.ms === 0;

  function start() {
    if (done) moveTo(0, 0);
    const i = done ? 0 : pos.i;
    // 누른 순간에 바로 말해야 아이폰이 음성을 허락한다
    cue(`${fresh || done ? "시작해요" : "이어서 해요"}. ${steps[i].name} ${lengthOf(steps[i])}`, [200]);
    if (fresh || done) gtagEvent("gym_timer_start", { routine: id });
    setRunning(true);
  }
  function pause() {
    tick();
    setRunning(false);
    if (canSpeak()) window.speechSynthesis.cancel();
  }
  function next() {
    const i = pos.i + 1;
    lastRef.current = Date.now();
    moveTo(i, 0);
    if (i >= steps.length || running) announce(i);
  }
  function reset() {
    setRunning(false);
    setGap(false);
    moveTo(0, 0);
  }

  const s = done ? null : steps[pos.i];
  const after = steps[pos.i + 1];
  const run = s?.mode === "run";
  // 남은 전체 시간 — 시간을 모르는 구간이 남아 있으면 적지 않는다
  const rest = steps.slice(pos.i).reduce<number | null>((a, x) => (a === null || x.sec === null ? null : a + x.sec), 0);
  const btn = "h-14 rounded-2xl text-lg font-semibold";

  return (
    <dialog
      ref={dialog}
      aria-label={`${name} 타이머`}
      onCancel={(e) => {
        e.preventDefault();
        if (running) pause();
        onClose();
      }}
      className={`m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto p-0 ${run ? "bg-emerald-700 text-white" : "bg-sky-50 text-sky-950"}`}
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-6 pt-3">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 break-keep text-base font-semibold">{name}</p>
          <button
            type="button"
            onClick={() => { if (running) pause(); onClose(); }}
            aria-label="타이머 닫기"
            className="grid size-11 shrink-0 place-items-center rounded-full"
          >
            <X size={24} aria-hidden />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          {s ? (
            <>
              <p className="text-lg font-semibold">
                {s.rep ? `${s.rep[1]}개 중 ${s.rep[0]}번째` : `구간 ${steps.length}개 중 ${pos.i + 1}번째`}
              </p>
              <p aria-live="polite" className="mt-2 text-4xl font-extrabold">{s.name}</p>
              <p className="mt-4 text-[84px] font-bold leading-none tabular-nums" data-testid="gym-clock">
                {s.sec === null ? fmtClock(Math.floor(pos.ms / 1000)) : fmtClock(Math.ceil(s.sec - pos.ms / 1000))}
              </p>
              <p className="mt-1 text-base">{s.sec === null ? `${lengthOf(s)}를 다 달리면 아래를 눌러 주세요` : "남은 시간"}</p>
              <p className="mt-5 break-keep text-2xl font-bold">{settingOf(s)}</p>
              {s.kmh !== null && s.mode === "run" && <p className="mt-1 break-keep text-base">{s.cue}</p>}
              <p className="mt-6 break-keep text-lg">
                다음 <strong>{after ? `${after.name} ${lengthOf(after)}` : "끝"}</strong>
              </p>
            </>
          ) : (
            <p aria-live="polite" className="text-4xl font-extrabold">다 했어요</p>
          )}
        </div>

        {rest !== null && s && <p className="mb-3 text-center text-base tabular-nums">모두 {fmtClock(Math.ceil(rest - pos.ms / 1000))} 남음</p>}
        {gap && <p className="mb-3 break-keep text-center text-sm">화면이 꺼진 동안 타이머가 멈췄어요. 남은 시간이 실제와 다를 수 있어요.</p>}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={running ? pause : start} className={`${btn} ${run ? "bg-white text-emerald-800" : "bg-emerald-700 text-white"}`}>
            {running ? "멈춤" : fresh || done ? "시작" : "이어서"}
          </button>
          <button type="button" onClick={done ? onClose : next} className={`${btn} border border-current`}>
            {done ? "닫기" : s?.sec === null ? "다 달렸어요" : "다음 구간"}
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <button type="button" onClick={reset} disabled={fresh} className="h-11 underline disabled:opacity-40">처음부터</button>
          {voiceOk && (
            <label className="flex h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={voice}
                onChange={(e) => { setVoice(e.target.checked); voiceRef.current = e.target.checked; }}
                className="size-5 accent-emerald-600"
              />
              소리로 알려 주기
            </label>
          )}
        </div>
        <p className="break-keep text-xs">화면이 꺼지면 소리가 멈출 수 있어요. 화면을 켜 두고 쓰세요.</p>
      </div>
    </dialog>
  );
}
