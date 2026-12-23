#!/usr/bin/env node
/**
 * 커뮤니티 낱말 목록 검사 (2026-12-24) — 가릴 말이 가려지고, 러닝 글에서 흔한 말은 그대로인지.
 * 발 · 새끼발가락 · 신발처럼 욕설과 글자가 겹치는 말이 많아서 목록을 고칠 때마다 둘을 함께 본다.
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const { wordFlags, applyFlags } = await jiti.import(path.join(ROOT, "lib/talk/words.ts"));
const { isNick, rollNick, talkDate } = await jiti.import(path.join(ROOT, "lib/talk/shared.ts"));
const mask = (t) => applyFlags(t, wordFlags(t));

const HIDE = [
  ["아 시발 힘들다", "아 ○○ 힘들다"],
  ["시1발 뭐야", "○○○ 뭐야"],
  ["씨발 오늘 춥네", "○○ 오늘 춥네"],
  ["저 새끼가 새치기함", "○ ○○가 새치기함"],
  ["개새끼들", "○○○들"],
  ["병신 같은 코스", "○○ 같은 코스"],
  ["존나 빠르네", "○○ 빠르네"],
  ["ㅅㅂ 비 온다", "○○ 비 온다"],
];
const KEEP = [
  "새끼발가락 쪽이 자꾸 눌려요", "이 새끼발가락이 아파요", "새끼 발톱이 빠졌어요", "혹시발볼 넓은 신발 있나요", "다시발이 아파요",
  "시발점에서 출발했어요", "아저씨발볼이 넓어요", "날씨발표 봤어요", "질병신고 했어요", "3개년 계획", "보지 마세요", "잠을 자지 않고 뛰었어요",
  "죽을 것 같다", "오늘 코스 미쳤다", "미친 듯이 뛰었다", "운동화 걸레로 닦아요", "발등신경이 눌려요", "신발 바꿨어요",
];

const fails = [];
for (const [t, want] of HIDE) if (mask(t) !== want) fails.push(`가려야 함: ${t} → ${mask(t)} (기대 ${want})`);
for (const t of KEEP) if (mask(t) !== t) fails.push(`그대로 둬야 함: ${t} → ${mask(t)}`);
for (let i = 0; i < 200; i++) if (!isNick(rollNick())) fails.push("자동 닉네임을 서버가 거절함");
if (isNick("운영자") || isNick("새벽운영자")) fails.push("낱말에 없는 닉네임을 받음");
if (talkDate("2026-12-23T04:35:00Z") !== "2026.12.23 13:35") fails.push(`날짜 모양: ${talkDate("2026-12-23T04:35:00Z")}`);

if (fails.length) {
  console.log(`실패 ${fails.length}건\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`통과 — 가릴 말 ${HIDE.length} · 그대로 둘 말 ${KEEP.length}`);
