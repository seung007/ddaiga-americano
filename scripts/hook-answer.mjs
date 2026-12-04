#!/usr/bin/env node
/**
 * Claude 훅(Stop) — 답을 보내기 직전에 「확인 없이 안내한 것」을 잡는다 (2026-12-04)
 *
 * 왜 (docs/운영/AGENTS_사례.md 「머지 순서를 보고서만 보고 안내했다」)
 *   같은 날 세 번 틀렸다. 모두 「말하기 전에 직접 묻지 않음」이었다.
 *   ① 「#52 바로 머지해도 돼요」 — 실제로는 main 과 충돌
 *   ② 「#55·#56 순서 상관없어요」 — #55 는 수집기가 읽는 검사기 모양을 바꿔, 먼저 머지하면 수집이 조용히 멈출 PR
 *   ③ hyun 님이 고르지 않은 안을 「hyun 님 결정(2026-12-04)」으로 명령에 적음 — 되돌릴 수 없는 칸 삭제까지 들어 있었다
 *   규칙 문장(판단 전 3문)은 이미 있었다. 규칙은 있었는데 답을 보내는 자리에 문이 없었다.
 *
 * 무엇을 막나 (이번 차례의 Claude 답 글만 본다)
 *   R1 머지·순서 안내를 했는데 이번 차례에 merge-check 를 돌리지 않았다
 *   R2 사용자 대신 정한 말투(「~하신다고 보고」「추천대로 하신다고」)
 *   R3 오늘 날짜로 「hyun 님 결정」을 적었는데, 사용자의 이번 말에 고른 말이 없다
 * 걸리면 exit 2 — Claude 가 이유를 받고 답을 고친다. 고친 뒤 다시 멈출 때(stop_hook_active)는 막지 않는다(무한 반복 방지).
 * 훅이 입력을 못 읽으면 막지 않고 지나간다 — 훅 버그가 일을 세우면 안 된다.
 *
 *   node scripts/hook-answer.mjs --selftest   판정 시험(npm run check 에 들어감)
 */
import { readFileSync } from "node:fs";

export const MERGE_ADVICE = /(바로\s*머지|머지해도\s*(돼|됩|괜찮)|머지하셔도|머지해\s*주세요|순서는?\s*상관\s*없|순서\s*상관없|동시에\s*머지|먼저\s*머지|연달아\s*머지|머지\s*순서)/;
export const PRESUME = /(하신다고\s*보고|정하신\s*(걸로|것으로)\s*보고|추천대로\s*(하신다|정하신|진행하신다))/;
const CHOSE = /(결정|추천대로|그렇게\s*(해|하자|가|진행)|그걸로|좋아|ㅇㅋ|오케이|확정|[①②③④⑤]\s*[A-Za-z가-힣0-9])/;

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

/** 대화 기록(JSONL 줄 목록) → 이번 차례의 { userText, answer, toolInputs } */
export function currentTurn(lines) {
  const entries = [];
  for (const l of lines) { try { entries.push(JSON.parse(l)); } catch { /* 깨진 줄은 건너뜀 */ } }
  const blocks = (e) => (typeof e?.message?.content === "string" ? [{ type: "text", text: e.message.content }] : e?.message?.content ?? []);
  let start = -1;
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.type === "user" && blocks(e).some((b) => b.type === "text" && String(b.text).trim())) { start = i; break; }
  }
  if (start < 0) return null;
  const userText = blocks(entries[start]).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  let answer = "";
  const toolInputs = [];
  for (const e of entries.slice(start + 1)) {
    if (e.type !== "assistant") continue;
    for (const b of blocks(e)) {
      if (b.type === "text") answer += `\n${b.text}`;
      if (b.type === "tool_use") {
        toolInputs.push(JSON.stringify(b.input ?? {}));
        if (b.name === "SendUserMessage") answer += `\n${b.input?.message ?? ""}`;
      }
    }
  }
  return { userText, answer, toolInputs };
}

/** 이번 차례 → 걸린 이유 목록(빈 목록 = 통과) */
export function findProblems(turn, date = today()) {
  if (!turn) return [];
  const out = [];
  const ranMergeCheck = turn.toolInputs.some((s) => /merge[-:]check/.test(s));
  if (MERGE_ADVICE.test(turn.answer) && !ranMergeCheck)
    out.push("머지·순서를 안내했는데 이번 차례에 merge-check 를 돌리지 않았어요. 안내한 PR 마다 `npm run merge:check -- <PR>`(다른 저장소는 `-- <owner/repo> <PR>`)을 돌리고, 결과(✗·! 줄)를 답에 그대로 적어 다시 답하세요. 돌릴 수 없으면 「머지 가능 여부 확인 못 함」이라고 적으세요.");
  if (PRESUME.test(turn.answer))
    out.push("사용자가 고르지 않은 안을 고른 것처럼 썼어요(「~하신다고 보고」 등). 추천은 추천으로 두고, 명령 안의 그 결정 칸은 「hyun 님 확인 전」으로 바꾸세요.");
  const decided = new RegExp(`hyun\\s*님\\s*결정[^\\n]{0,15}${date}|${date}[^\\n]{0,15}hyun\\s*님\\s*결정`);
  if (decided.test(turn.answer) && !CHOSE.test(turn.userText))
    out.push(`오늘(${date}) 날짜로 「hyun 님 결정」을 적었는데, 사용자의 이번 말에는 고른 말이 없어요. 사용자가 실제로 고른 것만 결정으로 적고, 나머지는 「hyun 님 확인 전」으로 바꾸세요.`);
  return out;
}

function selftest() {
  const u = (text) => JSON.stringify({ type: "user", message: { role: "user", content: text } });
  const tr = (id) => JSON.stringify({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "ok" }] } });
  const a = (text) => JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text }] } });
  const tool = (name, input) => JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name, input }] } });
  const D = "2026-12-04";
  const check = (lines, n) => findProblems(currentTurn(lines), D).length === n;
  const cases = [
    ["#52 를 확인 없이 「바로 머지해도 돼요」 → 걸림", check([u("다음 할 일은?"), a("#52는 바로 머지해도 돼요.")], 1)],
    ["「순서 상관없어요」 → 걸림", check([u("결과야"), a("#55와 #56은 순서 상관없어요.")], 1)],
    ["merge-check 를 돌리고 안내 → 통과", check([u("다음은?"), tool("Bash", { command: "npm run merge:check -- 55" }), tr("t1"), a("#55는 먼저 머지하면 안 돼요. merge-check 결과: ✗ …")], 0)],
    ["앞 차례에 돌린 merge-check 는 이번 차례로 치지 않음", check([u("처음"), tool("Bash", { command: "node scripts/merge-check.mjs 52" }), tr("t1"), a("확인함"), u("다음은?"), a("#53도 바로 머지해도 돼요.")], 1)],
    ["「추천대로 하신다고 보고」 → 걸림", check([u("다음 명령 줘"), a("추천대로 하신다고 보고 명령을 만들었어요.")], 1)],
    ["오늘 날짜 hyun 님 결정 + 사용자가 고르지 않음 → 걸림", check([u("다시 생각해봐"), a("hyun 님 결정(2026-12-04): 보관 12개월")], 1)],
    ["오늘 날짜 hyun 님 결정 + 사용자가 고름 → 통과", check([u("① 막기 ② 12개월로 결정"), a("hyun 님 결정(2026-12-04): 보관 12개월")], 0)],
    ["지난 날짜 결정 인용 → 통과", check([u("명령 줘"), a("hyun 님 결정(2026-11-23)에 따라 브랜치 + PR")], 0)],
    ["SendUserMessage 로 보낸 글도 봄", check([u("다음은?"), tool("SendUserMessage", { message: "바로 머지해도 됩니다" })], 1)],
    ["머지 얘기 없는 답 → 통과", check([u("블로그 써줘"), a("원고 5편을 썼어요.")], 0)],
    ["사용자 말이 없는 기록 → 통과(판정 안 함)", findProblems(currentTurn([a("바로 머지해도 돼요")]), D).length === 0],
    ["깨진 줄이 섞여도 동작", check(["{깨짐", u("다음은?"), a("먼저 머지해 주세요")], 1)],
  ];
  const bad = cases.filter(([, ok]) => !ok);
  for (const [name] of bad) console.error(`✗ ${name}`);
  if (bad.length) process.exit(1);
  console.log(`답 검사 시험 ${cases.length}건 통과`);
}

if (process.argv.includes("--selftest")) selftest();
else {
  let input = {};
  try { input = JSON.parse((await new Response(process.stdin).text()) || "{}"); } catch { process.exit(0); }
  if (input.stop_hook_active) process.exit(0);
  let lines = [];
  try { lines = readFileSync(input.transcript_path, "utf8").split("\n").filter(Boolean); } catch { process.exit(0); }
  const problems = findProblems(currentTurn(lines));
  if (problems.length) {
    console.error(`보내기 전 확인 — 아래를 고친 뒤 답을 다시 쓰세요 (docs/운영/AGENTS_사례.md 2026-12-04)\n${problems.map((p) => `- ${p}`).join("\n")}`);
    process.exit(2);
  }
  process.exit(0);
}
