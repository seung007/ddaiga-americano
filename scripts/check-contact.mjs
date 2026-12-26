#!/usr/bin/env node
/**
 * 문의 검사 (2026-12-26) — 연락처 가리기와, 상담 서버와의 약속 모양(lib/contact/sync.ts)을 네트워크 없이 본다.
 * 가려야 할 것이 새는 쪽과, 기록 · 페이스 · 날짜 · 가격이 잘못 가려지는 쪽을 함께 본다.
 * 약속의 받는 것 / 안 받는 것은 RelayOps 와 같은 글에서 나왔다. 여기서 고쳐 통과시키지 말고 약속부터 본다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const { maskContacts } = await jiti.import(path.join(ROOT, "lib/contact/mask.ts"));
const { readPull, readReply, readLabel } = await jiti.import(path.join(ROOT, "lib/contact/sync.ts"));
const { readCode, showCode, CODE_CHARS } = await jiti.import(path.join(ROOT, "lib/contact/shared.ts"));

const fails = [];
let n = 0;
const same = (name, got, want) => {
  n++;
  if (got !== want) fails.push(`${name}: ${got} (기대 ${want})`);
};

const HIDE = [
  ["01012345678로 전화 주세요", "[전화번호]로 전화 주세요"],
  ["010-1234-5678", "[전화번호]"],
  ["제 번호는010 1234 5678이에요", "제 번호는[전화번호]이에요"],
  ["010.1234.5678 / 02-123-4567", "[전화번호] / [전화번호]"],
  ["(031) 123-4567", "[전화번호]"],
  ["070-1234-5678, 0505-123-4567", "[전화번호], [전화번호]"],
  ["+82 10-1234-5678", "[전화번호]"],
  ["82-10-1234-5678", "[전화번호]"],
  ["abc.def+1@naver.com입니다", "[이메일]입니다"],
  ["메일은 run_ner@mail.co.kr, 고마워요", "메일은 [이메일], 고마워요"],
  ["abc@naver 로 주세요", "[이메일] 로 주세요"],
  ["010-1234-5678 a@b.kr", "[전화번호] [이메일]"],
];
const KEEP = [
  "10km를 50분 30초에 뛰어요", "5:30 페이스로 21.0975km", "2026-12-26 대회 접수", "2026.12.26 10:30", "가격은 159,000원이에요",
  "159000원에서 129000원", "발 길이 265mm 발볼 102mm", "키 175 체중 70", "3:59:59 목표", "1년에 1200 km", "ASICS 1011B974 265",
  "10k@4:30 으로 뛰었어요", "주문 번호 2026122601012345", "0.5kg 01 02 03", "심박수 150 160 170 180",
];
for (const [t, want] of HIDE) same("가려야 함", maskContacts(t), want);
for (const t of KEEP) same("그대로 둬야 함", maskContacts(t), t);
same("긴 글도 곧바로 끝남", maskContacts("a".repeat(4000)).length, 4000);

same("문의 번호 읽기", readCode(" abcd-2345 "), "ABCD2345");
same("문의 번호 보여 주기", showCode("ABCD2345"), "ABCD-2345");
for (const v of ["ABCD-234", "ABCD-2340", "", null, 12345678]) same("문의 번호가 아님", readCode(v), null);
same("번호 글자 31개, 겹침 없음", new Set(CODE_CHARS).size, 31);

// ─── 약속 ───
const U = "0b9f3c1e-6a53-4c0e-9d57-3f1f0a7c2b11";
const T = "2026-12-26T01:02:03Z";
const cur = `2026-12-26T01:02:03.123456Z_${U}`;
const yes = (name, v) => same(`받아야 함 ${name}`, v !== null, true);
const no = (name, v) => same(`안 받아야 함 ${name}`, v, null);
const pull = (q) => readPull(new URLSearchParams(q));

same("limit 기본 20", pull("").limit, 20);
for (const q of ["limit=1", "limit=50", `after=${cur}`, `after=${encodeURIComponent(cur)}&limit=3`, "after="]) yes(q, pull(q));
for (const q of ["limit=0", "limit=51", "limit=x", "limit=", "after=x", `after=${cur}x`]) no(q, pull(q));

const R = { replyRef: "r-1", inquiryRef: U, body: "답", createdAt: T, editedAt: null, deleted: false, status: "answered" };
for (const [name, v] of [
  ["답", R], ["deleted 와 editedAt 없음", { ...R, deleted: undefined, editedAt: undefined }], ["4000자", { ...R, body: "가".repeat(4000) }],
  ["지운 답의 빈 내용", { ...R, body: "", deleted: true, editedAt: T }], ["소수점 아래 9자리", { ...R, createdAt: "2026-12-26T01:02:03.123456789Z" }],
]) yes(name, readReply(v));
for (const [name, v] of [
  ["빈 몸", null], ["배열", []], ["replyRef 없음", { ...R, replyRef: "" }], ["inquiryRef 모양", { ...R, inquiryRef: "1" }],
  ["4001자", { ...R, body: "가".repeat(4001) }], ["빈 내용", { ...R, body: " " }], ["status", { ...R, status: "received" }],
  ["createdAt", { ...R, createdAt: "2026-12-26" }], ["없는 날", { ...R, createdAt: "2026-02-30T00:00:00Z" }],
  ["지운 시각 없음", { ...R, deleted: true }], ["deleted 가 글자", { ...R, deleted: "true" }],
]) no(name, readReply(v));

const L = { labelRef: "l-1", inquiryRef: U, source: "ai", type: "A1", confidence: 0.5, rejected: false, modelVersion: "m", createdAt: T };
const H = { labelRef: "l-2", inquiryRef: U, source: "human", type: "E6", createdAt: T };
for (const [name, v] of [["ai", L], ["human", H], ["UNKNOWN", { ...L, type: "UNKNOWN" }], ["confidence 0 과 1", { ...L, confidence: 1 }], ["이유와 분류", { ...H, reason: "a", category: "b" }]])
  yes(name, readLabel(v));
for (const [name, v] of [
  ["type E7", { ...L, type: "E7" }], ["type F1", { ...L, type: "F1" }], ["confidence 1.1", { ...L, confidence: 1.1 }], ["ai 의 rejected 없음", { ...L, rejected: null }],
  ["ai 의 modelVersion 없음", { ...L, modelVersion: "" }], ["human 의 confidence", { ...H, confidence: 0.5 }], ["source", { ...L, source: "bot" }],
]) no(name, readLabel(v));

// 가짜 비밀번호 값의 숫자가 실제 섞는 값과 달라지면, 걸리는 시간으로 있는 번호를 알아낼 수 있다
const cost = readFileSync(path.join(ROOT, "lib/talk/server.ts"), "utf8").match(/LOG_N = (\d+), R = (\d+), P = (\d+)/)?.slice(1).join(", ");
same("DECOY 의 숫자", readFileSync(path.join(ROOT, "lib/contact/server.ts"), "utf8").includes(`["scrypt", ${cost}, `), true);

if (fails.length) {
  console.log(`실패 ${fails.length}건\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`통과 — 문의 ${n}건`);
