#!/usr/bin/env node
/**
 * 머지 판정 — 「이 PR 머지해도 되나」「순서 상관없나」를 말하기 전에 돌린다 (2026-12-04)
 *
 *   npm run merge:check -- 55                         americano PR #55
 *   npm run merge:check -- seung007/ddaiga-pipeline 26
 *   node scripts/merge-check.mjs --selftest           판정 함수 시험(네트워크 없음, npm run check 에 들어감)
 *
 * 왜 만들었나 (docs/운영/AGENTS_사례.md 「머지 순서를 보고서만 보고 안내했다」)
 *   2026-12-04 하루에 두 번 틀렸다.
 *   ① PR #52 를 「바로 머지해도 된다」고 했는데 main 과 충돌이었다 — #51 이전 main 에서 갈라진 브랜치였다.
 *   ② PR #55 와 #56 을 「순서 상관없다」고 했는데, #55 는 수집기(ddaiga-pipeline)가 글자로 읽는 검사기 모양을 바꿔
 *      머지되면 살로몬·category·사진 없는 새 계열·KREAM 주소가 조용히 멈출 PR 이었다.
 *   둘 다 세션 보고서만 보고 말했다. 묻고 싶은 것(머지 가능한가, 읽는 쪽이 그대로 읽나)을 GitHub 와 파일에 직접 묻지 않았다.
 *
 * 무엇을 보나
 *   1. GitHub 가 말하는 머지 가능 여부(mergeable_state) — dirty(충돌)·blocked·behind 를 그대로 보여 준다
 *   2. main 보다 몇 커밋 뒤에 있나
 *   3. 다른 저장소가 읽는 파일을 바꿨나 → 바꿨으면 그 읽는 쪽 판정을 main 판과 PR 판에 돌려 「읽힘 → 못 읽힘」을 잡는다
 *
 * exit 0 = 막을 것 없음(경고는 있을 수 있음) · exit 1 = 머지하면 안 됨 · exit 2 = 조회 실패(판정 못 함 — 「괜찮다」가 아니다)
 * GitHub 는 gh api(REST)로 읽는다. 쓰기는 하지 않는다.
 */
import { spawnSync } from "node:child_process";

const AMERICANO = "seung007/ddaiga-americano";
const PIPELINE = "seung007/ddaiga-pipeline";
// 수집 회차 — 도는 중에 머지하면 그 회차는 끝까지 옛 코드·옛 사이트 파일로 돈다
// (2026-12-07 pipeline #28 머지 9분 전에 시작한 daily 가 옛 id 규칙으로 돌아 깨진 id 가 7 → 26켤레로 늘었다)
const COLLECT_WORKFLOWS = ["daily.yml", "migrate-ids.yml"];

/**
 * 다른 저장소가 읽는 americano 파일과, 그 쪽이 실제로 쓰는 판정.
 * 원본은 ddaiga-pipeline 의 코드다. 거기가 바뀌면 여기도 같이 바꾼다(그래서 파일·함수 이름을 적어 둔다).
 * 계약 파일(lib/shoes/auto.contract.json)을 수집기가 읽게 되면 check-official.mjs 줄은 계약 파일 줄로 바뀐다.
 */
export const READERS = [
  {
    file: "scripts/check-official.mjs",
    reader: "ddaiga-pipeline pipeline/shoes/project.py (site_accepts · blank_spec_ok · blank_image_ok · kream_url_ok)",
    // 못 읽으면 수집기는 오류 없이 그 항목을 넣지 않는다 — 그래서 여기서 막는다
    detectors: {
      "공식몰 호스트(HOSTS 글자 목록)": (t) => jsSet(t, "HOSTS"),
      "auto 칸 목록(AUTO_FIELDS 글자 목록)": (t) => jsSet(t, "AUTO_FIELDS"),
      "무게·드롭 빈 칸 허용": (t) => absentOk(t, "weightG") && absentOk(t, "dropMm"),
      "새 계열 가격·사진 빈 칸 허용": (t) => newOnly(t),
      "KREAM 상품 주소 허용": (t) => /["']kream\.co\.kr["']/.test(t) && /\\\/products\\\/\\d\+\$/.test(t),
    },
  },
  {
    file: "lib/shoes/data.ts",
    reader: "ddaiga-pipeline pipeline/shoes/match.py site_shoes",
    detectors: {
      "신발 항목 나누기({ 다음 줄 id: \")": (t) => /\n\s*\{\s*\n\s*id:\s*"/.test(t),
    },
  },
  // 수집기가 쓰는 파일 — 사람이 고치면 수집기 쪽 이틀 확인·덮어쓰기와 부딪힐 수 있다. 판정은 없고 경고만
  { file: "lib/shoes/official.json", reader: "ddaiga-pipeline 신발 반영(쓰는 쪽)", detectors: {} },
  { file: "lib/shoes/auto.json", reader: "ddaiga-pipeline 새 신발 반영(쓰는 쪽)", detectors: {} },
  { file: "lib/races.json", reader: "ddaiga-pipeline 대회 반영(쓰는 쪽)", detectors: {} },
  // 2026-12-16 판매처 가격 파일 — 수집기가 쓰고 사이트는 읽기만(lib/shoes/market.ts)
  { file: "lib/shoes/market.json", reader: "ddaiga-pipeline 판매처 가격 반영(쓰는 쪽)", detectors: {} },
  {
    file: "lib/shoes/market.contract.json",
    reader: "ddaiga-pipeline 판매처 가격 계약 읽기(2026-12-16 — 사이트 main 에 이 파일이 없으면 수집기는 market.json 쓰기를 건너뛴다)",
    detectors: {
      "version 1": (t) => contract(t)?.version === 1,
      "칸 이름(fields·required·sources·hosts·prices·booleans)": (t) => {
        const c = contract(t);
        return Boolean(c) && ["fields", "required", "sources", "hosts", "prices", "booleans"].every((k) => k in c);
      },
    },
  },
  {
    file: "lib/shoes/auto.contract.json",
    reader: "ddaiga-pipeline 계약 파일 읽기(2026-12-04 도입 중 — version 이 바뀌면 수집기가 멈춘다)",
    // 2026-12-07: 수집기가 계약 파일을 읽는다(pipeline #27 머지, pipeline/shoes/site_rules.py). 계약이 있으면 그것만 보고,
    // 깨졌거나 version 이 1 이 아니면 신발 반영 전체를 멈춘다
    detectors: {
      "version 1": (t) => contract(t)?.version === 1,
      "칸 이름(officialHosts·kream·fields·required·optionalForNewFamily·ranges·enums)": (t) => {
        const c = contract(t);
        return Boolean(c) && ["officialHosts", "kream", "fields", "required", "optionalForNewFamily", "ranges", "enums"].every((k) => k in c);
      },
    },
  },
];

const CONTRACT_FILE = "lib/shoes/auto.contract.json";
export function contractOk(text) {
  const c = contract(text);
  return Boolean(c) && c.version === 1 && ["officialHosts", "kream", "fields", "required", "optionalForNewFamily", "ranges", "enums"].every((k) => k in c);
}
function contract(text) {
  try { return JSON.parse(text); } catch { return null; }
}

// ── 수집기 판정을 옮긴 것 (pipeline/shoes/project.py 와 같은 정규식) ──
function jsSet(text, name) {
  const m = new RegExp(`const\\s+${name}\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\)`).exec(text ?? "");
  return Boolean(m && /"([^"]+)"/.test(m[1]));
}
function absentOk(text, f) {
  return new RegExp(
    `e\\.${f}\\s*(?:==|===)\\s*(?:null|undefined)|e\\.${f}\\s*(?:!=|!==)\\s*(?:null|undefined)\\s*&&` +
      `|!\\s*\\(\\s*["']${f}["']\\s+in\\s+e\\s*\\)|\\bhas\\(\\s*["']${f}["']\\s*\\)\\s*&&`,
  ).test(text ?? "");
}
function newOnly(text) {
  const m = /const\s+(\w+)\s*=\s*e\.kind\s*===\s*["']newFamily["']/.exec(text ?? "");
  if (!m) return false;
  return ["priceKrw", "imageUrl"].every((f) => new RegExp(`\\bhas\\(\\s*["']${f}["']\\s*\\)\\s*\\|\\|\\s*!\\s*${m[1]}\\b`).test(text));
}

/** 읽는 쪽 판정: main 판에서 읽히던 것이 PR 판에서 안 읽히면 그 이름 목록 */
export function readerBreaks(entry, mainText, headText) {
  const out = [];
  for (const [name, f] of Object.entries(entry.detectors)) if (f(mainText ?? "") && !f(headText ?? "")) out.push(name);
  return out;
}

/** GitHub 응답 → 판정. 순수 함수라 시험한다 */
export function judge({ pr, behindBy, files, breaks, overlaps = [], running = [], repo = AMERICANO }) {
  const block = [], warn = [];
  if (pr.merged) return { block, warn, info: ["이미 머지됨"] };
  if (pr.state !== "open") block.push(`PR 이 열려 있지 않음(${pr.state})`);
  const ms = pr.mergeable_state;
  if (ms === "dirty") block.push("main 과 충돌(dirty) — 머지 버튼이 막힘. main 최신에서 다시 만들거나 충돌을 풀어야 함");
  else if (ms === "blocked") block.push("보호 규칙에 막힘(blocked) — 필수 검사·리뷰 확인");
  else if (ms === "unknown" || ms == null) block.push("GitHub 가 아직 머지 가능 여부를 계산 중(unknown) — 잠시 뒤 다시");
  else if (ms === "unstable") warn.push("머지는 되지만 실패하거나 끝나지 않은 검사가 있음(unstable)");
  else if (ms === "behind") warn.push("main 보다 뒤(behind) — 머지는 되지만 main 의 최근 변경과 함께 돌려 본 적이 없음");
  if (behindBy > 0) warn.push(`main 보다 ${behindBy}커밋 뒤에서 갈라짐 — 그 사이 main 에 들어온 변경과 같은 파일을 고쳤는지 확인`);
  for (const b of breaks) block.push(`${b.file}: 머지하면 ${b.reader} 가 「${b.names.join("」「")}」을(를) 못 읽음 — 읽는 쪽을 먼저 고친 뒤 머지(순서 있음)`);
  const touchesCollector = repo === PIPELINE || files.some((f) => READERS.some((r) => r.file === f));
  if (touchesCollector)
    for (const r of running)
      warn.push(`수집 회차가 도는 중(${r.name} ${r.status}, ${r.id}) — 지금 머지해도 이 회차는 옛 코드로 끝까지 돈다. 끝난 뒤 머지하거나, 이 회차 결과를 따로 확인할 것`);
  for (const o of overlaps)
    warn.push(`열린 PR #${o.number} 도 같은 파일을 고침(${o.files.join(", ")}) — 하나를 넣으면 다른 쪽은 main 위로 다시 올리고 시험도 다시. 순서를 정해서 안내할 것`);
  const touched = files.filter((f) => READERS.some((r) => r.file === f));
  for (const f of touched) {
    const r = READERS.find((x) => x.file === f);
    if (!breaks.some((b) => b.file === f)) warn.push(`${f} 를 바꿈 — 읽는 쪽 ${r.reader}. 「순서 상관없음」으로 안내하지 말 것`);
  }
  return { block, warn, info: [] };
}

// ── GitHub 조회 ──
function gh(path, raw = false) {
  const r = spawnSync("gh", ["api", ...(raw ? ["-H", "Accept: application/vnd.github.raw"] : []), path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); // 2026-12-26: 기본 1MB 를 파일 많은 PR(111)의 compare 답이 넘어 판정을 못 했다
  if (r.status !== 0) {
    const e = new Error(`gh api ${path} 실패: ${(r.stderr || "").trim().split("\n")[0]}`);
    e.cause = { code: r.status };
    throw e;
  }
  return raw ? r.stdout : JSON.parse(r.stdout);
}
const sleep = (ms) => new Promise((s) => setTimeout(s, ms));

async function run(repo, num) {
  let pr = gh(`repos/${repo}/pulls/${num}`);
  for (let i = 0; i < 3 && pr.mergeable_state === "unknown"; i++) { await sleep(2000); pr = gh(`repos/${repo}/pulls/${num}`); }
  const base = pr.base.ref;
  const cmp = gh(`repos/${repo}/compare/${encodeURIComponent(base)}...${pr.head.sha}`);
  const files = gh(`repos/${repo}/pulls/${num}/files?per_page=100`).map((f) => f.filename);
  const breaks = [];
  if (repo === AMERICANO) {
    for (const entry of READERS) {
      if (!files.includes(entry.file) || !Object.keys(entry.detectors).length || entry.active === false) continue;
      const get = (ref, f = entry.file) => { try { return gh(`repos/${repo}/contents/${f}?ref=${ref}`, true); } catch { return ""; } };
      // 수집기는 계약 파일이 있으면 검사기 글을 읽지 않는다(site_rules.py ①). PR 판에 바른 계약 파일이 있으면 검사기 글 모양은 따지지 않는다
      if (entry.file === "scripts/check-official.mjs" && contractOk(get(pr.head.sha, CONTRACT_FILE))) continue;
      const names = readerBreaks(entry, get(base), get(pr.head.sha));
      if (names.length) breaks.push({ file: entry.file, reader: entry.reader, names });
    }
  }
  // 같은 저장소의 다른 열린 PR 이 같은 파일을 고치면, 하나를 넣는 순간 다른 쪽이 충돌하거나 시험 결과가 낡는다
  // (2026-12-07 pipeline #27·#28 이 project.py 를 같이 고쳤는데 둘 다 「머지 가능」으로만 나왔다)
  const overlaps = [];
  for (const o of gh(`repos/${repo}/pulls?state=open&per_page=50`)) {
    if (o.number === num) continue;
    const of = gh(`repos/${repo}/pulls/${o.number}/files?per_page=100`).map((f) => f.filename);
    const same = files.filter((f) => of.includes(f));
    if (same.length) overlaps.push({ number: o.number, files: same });
  }
  const running = [];
  for (const wf of COLLECT_WORKFLOWS)
    for (const st of ["in_progress", "queued", "waiting"])
      for (const r of gh(`repos/${PIPELINE}/actions/workflows/${wf}/runs?status=${st}&per_page=5`).workflow_runs ?? [])
        running.push({ id: r.id, name: wf, status: st });
  const v = judge({ pr, behindBy: cmp.behind_by ?? 0, files, breaks, overlaps, running, repo });
  console.log(`${repo} #${num} 「${pr.title}」 (${pr.head.ref} ${pr.head.sha.slice(0, 7)} → ${base}, mergeable_state=${pr.mergeable_state})`);
  for (const s of v.info) console.log(`  · ${s}`);
  for (const s of v.block) console.log(`  ✗ ${s}`);
  for (const s of v.warn) console.log(`  ! ${s}`);
  if (!v.info.length) console.log(v.block.length ? "판정: 머지하면 안 됨" : v.warn.length ? "판정: 머지 가능 — 위 경고를 안내에 그대로 적을 것" : "판정: 머지 가능");
  return v.block.length ? 1 : 0;
}

function selftest() {
  const okChecker = `const HOSTS = new Set([\n  "salomon.co.kr",\n]);\nconst AUTO_FIELDS = new Set(["kind", "brand"]);
    const optionalForNew = e.kind === "newFamily";
    if (has("priceKrw") || !optionalForNew) x(); if (has("imageUrl") || !optionalForNew) x();
    if (has("weightG") && bad) x(); if (has("dropMm") && bad) x();
    else if (u.host === "kream.co.kr") { if (!/^\\/products\\/\\d+$/.test(u.pathname)) x(); }`;
  // PR #55 처럼 목록을 계약 파일에서 읽게 바꾼 모양 — 수집기 판정이 못 읽는다
  const contractChecker = `const HOSTS = new Set(C.officialHosts);\nconst AUTO_FIELDS = new Set(C.fields);
    if (has("weightG") && bad) x(); if (has("dropMm") && bad) x();`;
  const official = READERS[0];
  const cases = [
    ["같은 검사기 → 끊김 없음", readerBreaks(official, okChecker, okChecker).length === 0],
    ["계약 파일로 옮긴 검사기 → 호스트·칸 목록·사진·KREAM 끊김", (() => {
      const b = readerBreaks(official, okChecker, contractChecker);
      return b.length === 4 && b.includes("공식몰 호스트(HOSTS 글자 목록)") && !b.includes("무게·드롭 빈 칸 허용");
    })()],
    ["main 에서도 못 읽던 것은 끊김으로 세지 않음", readerBreaks(official, contractChecker, contractChecker).length === 0],
    ["data.ts 모양 유지", readerBreaks(READERS[1], `[\n  {\n    id: "a",`, `[\n  {\n    id: "b",`).length === 0],
    ["data.ts 한 줄 객체로 바뀜 → 끊김", readerBreaks(READERS[1], `[\n  {\n    id: "a",`, `[{ id: "a" }]`).length === 1],
  ];
  const contractEntry = READERS.find((r) => r.file === "lib/shoes/auto.contract.json");
  const c1 = JSON.stringify({ version: 1, officialHosts: [], kream: {}, fields: [], required: [], optionalForNewFamily: [], ranges: {}, enums: {} });
  cases.push(
    ["계약 파일 값만 바뀜 → 끊김 없음", readerBreaks(contractEntry, c1, c1.replace("[]", '["a.com"]')).length === 0],
    ["계약 파일 version 2 → 끊김", readerBreaks(contractEntry, c1, c1.replace('"version":1', '"version":2')).length === 1],
    ["바른 계약 파일 → contractOk", contractOk(c1) && !contractOk("{") && !contractOk(c1.replace('"version":1', '"version":2'))],
    ["계약 파일 깨진 JSON → 끊김", readerBreaks(contractEntry, c1, "{").length === 2],
  );
  const pr = (o) => ({ state: "open", merged: false, mergeable_state: "clean", ...o });
  const j = (o) => judge({ pr: pr(o.pr ?? {}), behindBy: o.behindBy ?? 0, files: o.files ?? [], breaks: o.breaks ?? [] });
  cases.push(
    ["충돌(dirty) → 막음", j({ pr: { mergeable_state: "dirty" } }).block.length === 1],
    ["계산 중(unknown) → 막음(괜찮다고 하지 않음)", j({ pr: { mergeable_state: "unknown" } }).block.length === 1],
    ["깨끗함 → 통과", (() => { const v = j({}); return !v.block.length && !v.warn.length; })()],
    ["main 보다 뒤 → 경고", j({ behindBy: 3 }).warn.length === 1],
    ["읽는 쪽 파일을 바꿨지만 판정은 그대로 → 경고(순서 상관없음 금지)", (() => { const v = j({ files: ["scripts/check-official.mjs"] }); return !v.block.length && v.warn.length === 1; })()],
    ["읽는 쪽이 못 읽음 → 막음", j({ files: ["scripts/check-official.mjs"], breaks: [{ file: "scripts/check-official.mjs", reader: "r", names: ["x"] }] }).block.length === 1],
    ["다른 열린 PR 과 같은 파일 → 경고", (() => { const v = judge({ pr: pr({}), behindBy: 0, files: ["a.py"], breaks: [], overlaps: [{ number: 9, files: ["a.py"] }] }); return !v.block.length && v.warn.length === 1; })()],
    ["pipeline PR + 수집 도는 중 → 경고", judge({ pr: pr({}), behindBy: 0, files: ["pipeline/x.py"], breaks: [], running: [{ id: 1, name: "daily.yml", status: "in_progress" }], repo: PIPELINE }).warn.length === 1],
    ["수집기가 읽는 사이트 파일 + 수집 도는 중 → 경고 둘(파일·회차)", judge({ pr: pr({}), behindBy: 0, files: ["lib/shoes/auto.json"], breaks: [], running: [{ id: 1, name: "daily.yml", status: "queued" }] }).warn.length === 2],
    ["수집과 상관없는 americano PR + 수집 도는 중 → 경고 없음", judge({ pr: pr({}), behindBy: 0, files: ["app/page.tsx"], breaks: [], running: [{ id: 1, name: "daily.yml", status: "in_progress" }] }).warn.length === 0],
    ["이미 머지됨 → 막을 것 없음", j({ pr: { merged: true, state: "closed" } }).block.length === 0],
  );
  const bad = cases.filter(([, ok]) => !ok);
  for (const [name] of bad) console.error(`✗ ${name}`);
  if (bad.length) process.exit(1);
  console.log(`머지 판정 시험 ${cases.length}건 통과`);
}

const args = process.argv.slice(2);
if (args.includes("--selftest")) selftest();
else {
  const [a, b] = args;
  const repo = b ? a : AMERICANO;
  const num = Number(b ?? a);
  if (!Number.isInteger(num) || num <= 0) {
    console.error("사용법: npm run merge:check -- <PR번호>  또는  npm run merge:check -- <owner/repo> <PR번호>");
    process.exit(2);
  }
  try {
    process.exit(await run(repo, num));
  } catch (e) {
    console.error(`조회 실패 — 판정하지 못함(「괜찮다」가 아님): ${e.message}${e.cause ? ` (code ${e.cause.code})` : ""}`);
    process.exit(2);
  }
}
