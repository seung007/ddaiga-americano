#!/usr/bin/env node
/**
 * 대회 일정 검사 — **틀린 날짜는 없는 것보다 나쁘다.**
 *
 *   npm run check:races          형식·논리만 (오프라인, 커밋 게이트)
 *   npm run check:races:live     접수처 주소가 살아 있는지까지 (네트워크, 주간 CI)
 *
 * ─────────────────────────────────────────────────────────────
 * 왜 이렇게 빡빡한가 (2026-09-12)
 *
 * 이 저장소의 가장 센 규칙이 좌표였다 —
 * *"좌표를 지어내면 사람이 엉뚱한 데로 간다. 글자를 지어내는 것보다 나쁘다."*
 * **대회 날짜는 그보다 더하다.** 사람이 참가비를 내고 휴가를 쓰고 이동한다.
 * 하루 틀리면 아무 데도 못 간다.
 *
 * 그래서 "그럴듯한 값"이 통과하지 못하게 만든다.
 *
 * 실패로 잡는 것
 * ─────────────
 * ① `sourceUrl` 없음 — 출처 없는 일정은 **소문**이다
 * ② `checkedAt` 없음 / 형식 오류 — 언제 확인했는지 모르면 확인 안 한 것과 같다
 * ③ 날짜가 `YYYY-MM-DD` 가 아니거나 실재하지 않는 날(2월 30일 등)
 * ④ `status: "접수중"` 인데 날짜가 없음 — 접수 중인데 언제 뛰는지 모를 수 없다
 * ⑤ id 중복
 * ⑥ 거리 값이 0 이하이거나 100km 초과 — 오타 방지
 * ⑦ `app/races/<id>/page.tsx` 처럼 글로 쓴 대회 페이지의 id 가 races.json · races.past.json 어디에도 없음
 *    — 2026-10-04 자동 보관이 이 페이지의 대회를 빼서 빌드가 실패했고, 배포가 조용히 멈췄다
 * ⑧ 추가접수 회차(extraRounds) 형식 — 이름 · 시작일 · 끝일이 없거나 틀림, 끝이 시작보다 빠름, 대회일 뒤,
 *    수집기 항목에 있음(사람이 공식 공지에서 확인한 항목에만 넣는다) · 상태 계산 시험(기간 안 → 추가접수 중, 지남 → 마감)
 *
 * 경고만 하는 것 (실패 아님)
 * ────────────────────────
 * · `checkedAt` 이 60일 넘게 지남 — 일정은 바뀐다. 다시 열어 봐야 한다
 * · 지난 대회가 파일에 남아 있음 — 화면에서는 자동으로 빠지지만 정리하면 좋다
 *
 * ⚠️ **날짜가 비어 있는 것은 실패가 아니다.** "아직 모른다"를 표현할 방법이
 * 없으면 사람이 그럴듯한 값을 채워 넣게 된다. 그게 이 검사가 막으려는 바로 그 일이다.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createJiti } from "jiti";

const ROOT = process.cwd();
const LIVE = process.argv.includes("--live");
const FILE = join(ROOT, "lib", "races.json");

const red = (s) => `\x1b[31m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const yellow = (s) => `\x1b[33m${s}\x1b[0m`;

/** 실재하는 날짜인가. `2026-02-30` 같은 값을 Date 가 조용히 3월로 넘긴다. */
function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** ⑧ 추가접수 회차 형식 — 틀린 이유 목록. 날짜가 틀리면 「추가접수 중」이 조용히 틀린다 */
function roundProblems(r) {
  if (r?.extraRounds === undefined) return [];
  if (!Array.isArray(r.extraRounds) || r.extraRounds.length === 0) return ["extraRounds 는 회차가 하나 이상 든 배열이어야 합니다(없으면 칸을 비웁니다)"];
  const out = [];
  if (r.checkedBy === "수집기") out.push("extraRounds 는 사람이 공식 공지에서 확인한 항목에만 넣습니다(checkedBy 를 비웁니다)");
  for (const x of r.extraRounds) {
    const at = `extraRounds ${JSON.stringify(x)}`;
    if (typeof x?.name !== "string" || !x.name.trim()) out.push(`${at} — 회차 이름(name)이 없습니다`);
    const extra = Object.keys(x ?? {}).filter((k) => !["name", "start", "end"].includes(k));
    if (extra.length) out.push(`${at} — 모르는 칸: ${extra.join(", ")}`);
    const bad = ["start", "end"].filter((k) => typeof x?.[k] !== "string" || !isRealDate(x[k]));
    if (bad.length) { out.push(`${at} — ${bad.join(" · ")} 가 실재하는 날짜(YYYY-MM-DD)가 아닙니다`); continue; }
    if (x.start > x.end) out.push(`${at} — 시작이 끝보다 늦습니다`);
    if (r.date && x.end > r.date) out.push(`${at} — 끝이 대회일(${r.date}) 뒤입니다`);
  }
  return out;
}

let races;
try {
  races = JSON.parse(readFileSync(FILE, "utf8"));
} catch (e) {
  console.log(red(`\nlib/races.json 을 읽을 수 없습니다 — ${e.message}\n`));
  process.exit(1);
}
if (!Array.isArray(races)) {
  console.log(red("\nlib/races.json 은 배열이어야 합니다.\n"));
  process.exit(1);
}

const errors = [];
const warns = [];
const seen = new Set();
const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

for (const [i, r] of races.entries()) {
  const at = `[${i}] ${r?.name ?? "(이름 없음)"}`;

  if (!r?.id) errors.push(`${at} — id 없음`);
  else if (seen.has(r.id)) errors.push(`${at} — id 중복: ${r.id}`);
  else seen.add(r.id);

  if (!r?.name) errors.push(`${at} — name 없음`);
  if (!r?.region) errors.push(`${at} — region 없음`);

  // ① 출처 — 이게 없으면 소문이다
  if (!r?.sourceUrl || !/^https?:\/\//.test(r.sourceUrl))
    errors.push(`${at} — sourceUrl 없음/형식 오류. **출처 없는 일정은 싣지 않는다**`);

  // ② 확인일
  if (!r?.checkedAt || !isRealDate(r.checkedAt))
    errors.push(`${at} — checkedAt 없음/형식 오류 (YYYY-MM-DD)`);
  else {
    const age = Math.round(
      (new Date(today) - new Date(r.checkedAt)) / 86_400_000
    );
    if (age > 60) warns.push(`${at} — ${age}일 전에 확인. 일정은 바뀝니다`);
  }

  // ③ 날짜 — 비어 있는 건 괜찮다. 있는데 틀린 게 문제다.
  if (r?.date !== null && r?.date !== undefined) {
    if (!isRealDate(r.date)) errors.push(`${at} — date 가 실재하는 날짜가 아님: ${r.date}`);
    else if (r.date < today) warns.push(`${at} — 지난 대회 (${r.date}). 화면에서는 자동으로 빠집니다`);
  }

  // ④ 접수중인데 날짜가 없다
  if (r?.status === "접수중" && !r?.date)
    errors.push(`${at} — status 가 "접수중" 인데 date 가 없습니다`);

  // ⑥ 거리 오타
  // ── 2026-09-16 추가 필드 ─────────────────────────────────────
  // 접수 상태를 registrationEnd 로 계산하기 시작했다. 날짜가 틀리면 상태가 조용히 틀린다.
  for (const k of ["registrationStart", "registrationEnd"])
    if (r?.[k] !== undefined && !isRealDate(r[k]))
      errors.push(`${at} — ${k} 가 실재하는 날짜가 아님: ${r[k]}`);
  if (r?.registrationStart && r?.registrationEnd && r.registrationStart > r.registrationEnd)
    errors.push(`${at} — 접수 시작(${r.registrationStart})이 마감(${r.registrationEnd})보다 늦습니다`);
  if (r?.registrationEnd && r?.date && r.registrationEnd > r.date)
    errors.push(`${at} — 접수 마감(${r.registrationEnd})이 대회일(${r.date}) 뒤입니다`);
  if (r?.fees !== undefined) {
    if (!Array.isArray(r.fees)) errors.push(`${at} — fees 는 배열이어야 합니다`);
    else
      for (const f of r.fees)
        if (!f?.label || typeof f.krw !== "number" || f.krw < 0 || f.krw > 1_000_000)
          errors.push(`${at} — 참가비 값이 이상합니다: ${JSON.stringify(f)}`);
  }
  if (r?.officialUrl !== undefined && !/^https?:\/\//.test(r.officialUrl))
    errors.push(`${at} — officialUrl 은 http(s):// 로 시작해야 합니다. 스킴을 짐작해 붙이지 말고 열어 보고 적으세요`);
  if (r?.officialKind !== undefined && !["공식", "접수대행", "SNS", "접수폼"].includes(r.officialKind))
    errors.push(`${at} — officialKind 값이 이상합니다: ${r.officialKind}`);
  if (r?.officialKind !== undefined && !r?.officialUrl)
    errors.push(`${at} — officialKind 가 있는데 officialUrl 이 없습니다`);
  // 2026-10-30 자동 수집 — 기계가 확인한 항목은 표시가 있어야 한다. 사람 확인은 비워 둔다
  if (r?.checkedBy !== undefined && r.checkedBy !== "수집기")
    errors.push(`${at} — checkedBy 값이 이상합니다: ${r.checkedBy} (비우면 사람, 자동 수집은 "수집기")`);
  // 수집기는 모음 사이트에서 읽는다. 「공식」 표시는 사람이 공식 사이트에서 확인한 항목에만 붙는다
  if (r?.checkedBy === "수집기" && r?.factsFrom === "공식")
    errors.push(`${at} — 수집기가 확인한 항목에 factsFrom "공식" 이 붙어 있습니다. 공식 표시는 사람 확인 전용입니다`);
  if (r?.factsFrom !== undefined && !["공식", "모음"].includes(r.factsFrom))
    errors.push(`${at} — factsFrom 값이 이상합니다: ${r.factsFrom}`);
  if (r?.capacity !== undefined && typeof r.capacity !== "string")
    errors.push(`${at} — capacity 는 문자열입니다(「하프 20,000 / 10km 10,000」처럼 숫자 하나로 안 떨어지는 대회가 있다)`);
  for (const p of roundProblems(r)) errors.push(`${at} — ${p}`);
  if ("hasDetail" in (r ?? {}))
    errors.push(`${at} — hasDetail 은 2026-09-16 에 없앴습니다. 전 대회가 상세 페이지를 가집니다`);

  if (!Array.isArray(r?.distancesKm) || r.distancesKm.length === 0)
    errors.push(`${at} — distancesKm 없음`);
  else
    for (const km of r.distancesKm)
      if (typeof km !== "number" || km <= 0 || km > 100)
        errors.push(`${at} — distancesKm 값이 이상합니다: ${km}`);
}

console.log(`\n대회 일정 ${races.length}건`);

// ⑦ 글로 쓴 대회 페이지 — 데이터에서 자기 대회를 찾는다. 없으면 빌드가 깨진다
{
  let pastIds = new Set();
  try {
    pastIds = new Set(JSON.parse(readFileSync(join(ROOT, "lib", "races.past.json"), "utf8")).map((r) => r.id));
  } catch {
    /* 보관 파일이 아직 없으면 races.json 만 본다 */
  }
  const dir = join(ROOT, "app", "races");
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith("[")) continue;
    if (!existsSync(join(dir, d.name, "page.tsx"))) continue;
    if (!seen.has(d.name) && !pastIds.has(d.name))
      errors.push(`app/races/${d.name}/page.tsx — 대회 id "${d.name}" 가 races.json · races.past.json 에 없음 (빌드 실패)`);
  }
}

// ⑧ 상태 계산·형식 시험 — 화면이 쓰는 lib/races.ts 를 그대로 불러 날짜만 바꿔 넣는다
{
  const { currentStatus, openUntil, racesTitle } = await createJiti(import.meta.url).import(join(ROOT, "lib", "races.ts"));
  const rounds = [{ name: "2차", start: "2026-11-23", end: "2026-11-24" }, { name: "3차", start: "2026-12-22", end: "2026-12-22" }];
  const base = { date: "2027-02-28", status: "마감", registrationStart: "2026-10-12", registrationEnd: "2026-11-01", extraRounds: rounds };
  const { registrationStart: _s, registrationEnd: _e, ...noDates } = base;
  const CASES = [
    ["본접수 중에는 본접수 상태", base, "2026-10-15", "접수중", "2026-11-01"],
    ["본접수 마감임박", base, "2026-10-30", "마감임박", "2026-11-01"],
    ["2차 시작 전", base, "2026-11-10", "접수예정", "2026-11-24"],
    ["2차 첫날", base, "2026-11-23", "추가접수 중", "2026-11-24"],
    ["2차 끝날", base, "2026-11-24", "추가접수 중", "2026-11-24"],
    ["2차와 3차 사이", base, "2026-12-01", "접수예정", "2026-12-22"],
    ["3차 하루", base, "2026-12-22", "추가접수 중", "2026-12-22"],
    ["3차 다음 날", base, "2026-12-23", "마감", undefined],
    ["접수 날짜 없이 status 마감 + 기간 안", noDates, "2026-12-22", "추가접수 중", "2026-12-22"],
    ["접수 날짜 없이 status 마감 + 지남", noDates, "2026-12-23", "마감", undefined],
    ["회차 없음", { ...base, extraRounds: undefined }, "2026-12-22", "마감", undefined],
  ];
  for (const [label, r, day, want, until] of CASES) {
    const got = currentStatus(r, day), end = openUntil(r, day)?.end;
    if (got !== want || end !== until) errors.push(`상태 시험 「${label}」(${day}) — ${got}/${end} (${want}/${until} 이어야)`);
  }
  // 목록 화면 제목 — 연도·달이 대회 목록을 따라가는지 (2026-12-24, 글자로 박힌 「2026 · 10·11월」이 남았던 일)
  const open = (date) => ({ date, status: "접수중" }), closed = (date) => ({ date, status: "마감" });
  const TITLES = [
    ["가까운 두 달", [open("2027-03-01"), open("2027-01-10"), open("2027-02-14"), open("2027-01-03")], "2027 마라톤 대회 일정 — 1·2월 접수중 대회 정리"],
    ["한 달", [closed("2026-12-26"), open("2027-01-10")], "2027 마라톤 대회 일정 — 1월 접수중 대회 정리"],
    ["해가 바뀜", [open("2026-12-27"), open("2027-01-10")], "2026·2027 마라톤 대회 일정 — 12·1월 접수중 대회 정리"],
    ["추가접수 중", [{ ...base, extraRounds: [{ name: "4차", start: "2026-12-24", end: "2026-12-24" }] }], "2027 마라톤 대회 일정 — 2월 접수중 대회 정리"],
    ["접수 중 없음", [closed("2027-02-28"), { date: "2027-03-01", status: "접수예정" }], "2027 마라톤 대회 일정"],
    ["날짜 없음", [{ date: null, status: "예정" }], "마라톤 대회 일정"],
    ["지난 대회만", [open("2026-11-01")], "마라톤 대회 일정"],
  ];
  for (const [label, list, want] of TITLES) {
    const got = racesTitle(list, "2026-12-24");
    if (got !== want) errors.push(`제목 시험 「${label}」 — ${got} (${want} 이어야)`);
  }
  const BAD = [
    ["빈 배열", { extraRounds: [] }],
    ["이름 없음", { extraRounds: [{ start: "2026-12-22", end: "2026-12-22" }] }],
    ["없는 날짜", { extraRounds: [{ name: "3차", start: "2026-02-30", end: "2026-12-22" }] }],
    ["끝일 없음", { extraRounds: [{ name: "3차", start: "2026-12-22" }] }],
    ["시작이 늦음", { extraRounds: [{ name: "3차", start: "2026-12-23", end: "2026-12-22" }] }],
    ["대회일 뒤", { date: "2026-12-21", extraRounds: [rounds[1]] }],
    ["모르는 칸", { extraRounds: [{ ...rounds[1], until: "2026-12-22" }] }],
    ["수집기 항목", { checkedBy: "수집기", extraRounds: rounds }],
  ];
  for (const [label, r] of BAD) if (!roundProblems(r).length) errors.push(`형식 시험 「${label}」 — 통과해 버렸습니다`);
  if (roundProblems(base).length || roundProblems({}).length) errors.push("형식 시험 — 바른 값을 막았습니다");
}

if (errors.length) {
  console.log(red(`\n실패 ${errors.length}건\n`));
  for (const e of errors) console.log(`  ✗ ${e}`);
  console.log(
    dim("\n  날짜가 틀리면 사람이 없는 대회에 갑니다. 참가비와 휴가가 걸린 정보입니다.\n")
  );
  process.exit(1);
}

if (warns.length) {
  console.log(yellow(`\n확인 필요 ${warns.length}건 (실패 아님)`));
  for (const w of warns) console.log(dim(`  · ${w}`));
  console.log();
}

// ── 접수처가 살아 있는지 (네트워크) ──────────────────────────
if (LIVE && races.length) {
  // 2026-09-17: 화면에 내는 링크는 **officialUrl 뿐**이다. 그걸 연다. 지난 대회는 건너뛴다.
  // 403 은 봇 차단일 뿐 사람 브라우저로는 열리는 경우가 많아 「확인 필요」로 따로 모은다.
  console.log(dim("공식 링크 확인 중…"));
  const dead = [];
  const blocked = [];
  const targets = races.filter((r) => r.officialUrl && (!r.date || r.date >= today));
  /**
   * Node fetch 로는 실패하지만 **사람 브라우저(Chrome)로는 열리는 것을 확인한** 주소.
   * 2026-09-17: runwithgo.com 은 Node 에서 `fetch failed`, Chrome 에서는 대회 페이지가 정상으로 떴다.
   * 확인한 날짜를 같이 적는다 — 오래되면 다시 연다.
   */
  /*
   * 2026-09-28: djrun 부터 아래 5곳은 해외(클라우드)에서 접속 시간초과·자체서명 인증서로 막히고,
   * 국내 Chrome 에서는 대회 요강이 정상으로 떴다. GitHub Actions(미국)도 같은 이유로 실패할 것.
   */
  const BROWSER_OK = {
    "https://runwithgo.com/runwithgo/": "2026-09-28",
    "http://www.djrun.kr/": "2026-09-28",
    "https://gcrun.co.kr/gcrun/": "2026-09-28",
    "http://haenammarathon.co.kr/home/main.ubs": "2026-09-28",
    "http://www.hangangmarathon.kr/": "2026-09-28",
    "http://icnr.kr/": "2026-09-28",
  };
  for (const r of targets) {
    try {
      const res = await fetch(r.officialUrl, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36" },
      });
      if (res.status === 403 || res.status === 429) blocked.push(`${r.name} — HTTP ${res.status}  ${r.officialUrl}`);
      else if (!res.ok) dead.push(`${r.name} — HTTP ${res.status}  ${r.officialUrl}`);
    } catch (e) {
      if (BROWSER_OK[r.officialUrl]) {
        blocked.push(`${r.name} — Node 실패, 브라우저 확인 ${BROWSER_OK[r.officialUrl]}  ${r.officialUrl}`);
        await new Promise((r2) => setTimeout(r2, 400));
        continue;
      }
      // 원인을 남긴다. name 만 찍으면 아무것도 못 고친다(AGENTS.md 사례).
      dead.push(`${r.name} — ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ""}  ${r.officialUrl}`);
    }
    await new Promise((r2) => setTimeout(r2, 400)); // 예절
  }
  const noLink = races.filter((r) => !r.officialUrl && (!r.date || r.date >= today));
  console.log(dim(`\n공식 링크 ${targets.length}건 확인 · 공식 링크 없음 ${noLink.length}건`));
  for (const r of noLink) console.log(dim(`  · 링크 없음: ${r.name}`));
  if (blocked.length) {
    console.log(yellow(`\n봇 차단(403) — 브라우저로 한 번 열어 보세요 ${blocked.length}건`));
    for (const b of blocked) console.log(dim(`  · ${b}`));
  }
  if (dead.length) {
    console.log(red(`\n열리지 않는 공식 링크 ${dead.length}건\n`));
    for (const d of dead) console.log(`  ✗ ${d}`);
    console.log(dim("\n  주소가 바뀌었거나 사이트가 닫혔습니다. 확인하고 고치세요.\n"));
    process.exit(1);
  }
  console.log(green("공식 링크 전부 응답함"));
}

console.log(
  green(
    races.length
      ? `통과 — 형식·논리 이상 없음${LIVE ? " (접수처 확인 포함)" : ""}`
      : "통과 — 아직 등록된 대회가 없습니다"
  )
);
