#!/usr/bin/env node
/**
 * 배포 한 방 — 검사 → 커밋 → 푸시. 출력은 짧게.
 *
 *   npm run ship "커밋 메시지"
 *   npm run ship                 # 메시지 없으면 변경 파일로 자동 작성
 *
 * ─────────────────────────────────────────────────────────────
 * 왜 만들었나 (2026-09-08)
 *
 * 사용자가 매번 이 네 줄을 손으로 실행하고, **그 출력 전체를 대화에 붙여넣었다.**
 *
 *   npm run routes / git add -A / git commit -m "..." / git push
 *
 * 붙여넣은 것 대부분이 정보가 아니었다 —
 *   · CRLF 경고 106줄 (`.gitattributes` 로 없앴다)
 *   · 통과한 검사 10줄 (원래 한 글자씩이지만 그래도 10줄)
 *   · git 의 객체 압축·델타 통계
 * 한 번에 2~3천 토큰. 이 세션에서 다섯 번.
 *
 * 그리고 더 나쁜 게 있었다 — **`&&` 체인이 빈 커밋에서 끊겨 푸시가 안 됐다.**
 * 나는 "푸시했다"고 믿고 다음 작업을 했고, 배포된 화면은 옛 코드였다.
 * 그걸 알아내는 데 왕복 두 번이 더 들었다.
 *
 * 그래서 이 스크립트는 두 가지를 보장한다:
 *   ① **커밋할 게 없어도 푸시는 한다.** 밀린 커밋이 있으면 올라간다.
 *   ② 마지막에 **원격과 로컬이 같은지 확인해서 한 줄로 알려준다.**
 *      "푸시됐다"를 추측하지 않는다.
 *
 * 출력 규칙 — **성공은 짧게, 실패는 전부.** 붙여넣기 비용이 정보량에 비례해야 한다.
 */
import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync, readdirSync, renameSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as pjoin } from "node:path";
import { SITE_URL } from "./lib/site.mjs";

const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const bold = (s) => `\x1b[1m${s}\x1b[0m`;

const win = process.platform === "win32";
/**
 * `trim` 이 아니라 `trimEnd` 다 — 2026-09-08 에 이걸로 한 번 틀렸다.
 *
 * `git status --porcelain` 의 각 줄은 **앞 두 칸이 상태 문자**다:
 *   " M package-lock.json"   (공백 + M + 공백 + 경로)
 * 여기에 `trim()` 을 걸면 **첫 줄의 선행 공백이 사라지고** 정렬이 한 칸 밀린다.
 * 그래서 자동 생성 커밋 메시지가 이렇게 나갔다:
 *   `chore: ackage-lock.json, package.json, ship.mjs`   <- p 가 잘렸다
 *
 * 교훈: **정렬이 의미를 갖는 출력에 전역 trim 을 걸지 마라.**
 * 뒤쪽 개행만 잘라내고, 파싱은 정규식으로 명시한다.
 */
/**
 * 2026-10-14: Windows 는 shell:true 로 인수를 공백으로 이어 붙인다 — `Claude outputs/x.patch` 처럼
 * 공백이 든 경로가 두 인수로 쪼개진다. 공백·따옴표가 있는 인수만 큰따옴표로 감싼다.
 */
const q = (a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
function run(cmd, args, { quiet = true } = {}) {
  const r = win
    ? spawnSync([cmd, ...args.map(q)].join(" "), { encoding: "utf8", shell: true })
    : spawnSync(cmd, args, { encoding: "utf8" });
  const out = ((r.stdout ?? "") + (r.stderr ?? "")).replace(/\s+$/, "");
  return { code: r.status ?? 1, out, show: quiet ? "" : out };
}

/** porcelain 한 줄에서 경로만 뽑는다. 앞 두 칸이 상태 문자다. */
function porcelainPath(line) {
  const m = /^(..)\s+(.+)$/.exec(line);
  const path = m ? m[2] : line;
  // 이름 변경은 "old -> new" 로 온다. 새 이름을 쓴다.
  const p = path.includes(" -> ") ? path.split(" -> ").pop() : path;
  return p.replace(/^"|"$/g, "");
}

const msgArg = process.argv.slice(2).filter((a) => !a.startsWith("-")).join(" ");

// ── 1. 검사 ────────────────────────────────────────────────
process.stdout.write(dim("검사… "));
// 2026-12-16 신발 id 잠금(lib/shoes/ids.lock.json)에 새 id 를 더한다 — 늘어나기만 하는 파일이라 자동으로 돌린다(손으로 npm run ids:lock 안 해도 되게)
run("node", ["scripts/check-ids-lock.mjs", "--write"]);
const check = run("npm", ["run", "--silent", "check"]);
if (check.code !== 0) {
  console.log(red("실패\n"));
  console.log(check.out); // 실패는 전부 보여준다
  console.log(red("\n커밋하지 않았습니다."));
  process.exit(1);
}
console.log(green("통과"));

// ── 2. 변경 확인 ───────────────────────────────────────────
/**
 * `core.quotepath=false` — 없으면 한글 경로가 `"\353\202..."` 8진수로 와서 자동 커밋 메시지가 깨진다.
 * report.mjs(2026-09-12)·check-zones.mjs 는 이미 고쳤는데 여기만 빠져 있었다(2026-10-14 발견).
 * 따옴표로 감싼 경로("…")도 벗긴다.
 */
const status = run("git", ["-c", "core.quotepath=false", "status", "--porcelain"]);
const changed = status.out ? status.out.split("\n").filter((l) => l.trim()) : [];

if (changed.length) {
  run("git", ["add", "-A"]);
  const msg =
    msgArg ||
    // 메시지를 안 주면 바뀐 파일로 사실만 적는다. **내용을 지어내지 않는다.**
    `chore: ${changed
      .slice(0, 3)
      .map((l) => porcelainPath(l).split("/").pop())
      .join(", ")}${changed.length > 3 ? ` 외 ${changed.length - 3}건` : ""}`;
  /**
   * 메시지를 **파일로 넘긴다.** `-m` 에 문자열을 주면 인용 문제가 생긴다 —
   * Windows 는 shell:true 라 따옴표가 필요하고 Linux 는 shell:false 라 따옴표가
   * **메시지 안에 그대로 박힌다.** 실제로 그렇게 커밋됐다:
   *   "chore(하네스): 왕복 줄이기 — ..."   <- 따옴표가 제목의 일부가 됐다
   * `-F` 는 플랫폼과 무관하고 여러 줄 메시지도 그대로 들어간다.
   */
  const msgFile = pjoin(tmpdir(), `ship-msg-${process.pid}.txt`);
  writeFileSync(msgFile, msg + "\n", "utf8");
  const commit = run("git", ["commit", "-F", msgFile]);
  try { unlinkSync(msgFile); } catch {}
  if (commit.code !== 0) {
    console.log(red("커밋 실패\n"));
    console.log(commit.out);
    process.exit(1);
  }
  console.log(green(`커밋 ${changed.length}개 파일`) + dim(` — ${msg}`));
} else {
  console.log(dim("변경 없음"));
}

/**
 * 지금 배포된 커밋을 **직접 물어본다.** (`app/version/route.ts`)
 *
 * 2026-09-08: 처음엔 `/_next/static/` 청크 해시를 지문으로 썼다. 프록시였고 틀렸다.
 * `scripts/ship.mjs` 만 바꾼 커밋은 **클라이언트 번들이 안 바뀐다** — 배포는 됐는데
 * 지문은 그대로여서 3분을 꽉 채우고 "배포 로그를 확인하세요"라는 **틀린 경고**를 냈다.
 *
 * **묻고 싶은 것을 직접 물어라.** 알고 싶은 건 "지금 떠 있는 커밋"인데
 * 나는 "번들이 바뀌었나"를 물었다. 두 답이 갈리는 경우가 곧 문제가 되는 경우다.
 */
const SITE = SITE_URL; // scripts/lib/site.mjs — 도메인 바꾸면 .env·Vercel 환경변수만
async function deployedSha(ms = 12_000) {
  try {
    const r = await fetch(`${SITE}/version`, {
      cache: "no-store",
      signal: AbortSignal.timeout(ms),
    });
    if (!r.ok) return null;
    const t = (await r.text()).trim();
    return /^[0-9a-f]{7,40}$/.test(t) ? t : null;
  } catch {
    return null;
  }
}

// ── 3. 푸시 — 커밋할 게 없어도 한다 ────────────────────────
const branch = run("git", ["rev-parse", "--abbrev-ref", "HEAD"]).out.trim();
const ahead = run("git", ["rev-list", "--count", `origin/${branch}..HEAD`]).out.trim();
// IndexNow 에 「무엇이 바뀌었나」를 알리려면 푸시 전 원격 커밋이 필요하다
const remoteBefore = run("git", ["rev-parse", `origin/${branch}`]).out.trim();

if (ahead === "0") {
  console.log(dim("올릴 커밋 없음 — 원격과 같습니다"));
} else {
  process.stdout.write(dim(`푸시 ${ahead}개… `));
  let push = run("git", ["push"]);
  /**
   * 2026-10-12: GitHub Actions 봇이 지난 대회를 자동 보관하며 원격에 직접 커밋한다(chore(races)).
   * 그러면 푸시가 「fetch first」로 거절된다. 한 번만 rebase 해서 다시 민다 — 충돌이 나면 멈추고 사람에게 넘긴다.
   */
  if (push.code !== 0 && /fetch first|non-fast-forward/.test(push.out)) {
    process.stdout.write(dim("원격에 새 커밋 → rebase 후 재시도… "));
    const pull = run("git", ["pull", "--rebase", "-q"]);
    if (pull.code !== 0) {
      console.log(red("rebase 충돌\n"));
      console.log(pull.out);
      console.log(red("\n`git rebase --abort` 로 되돌리거나 충돌을 고친 뒤 다시 실행하세요."));
      process.exit(1);
    }
    push = run("git", ["push"]);
  }
  if (push.code !== 0) {
    console.log(red("실패\n"));
    console.log(push.out);
    process.exit(1);
  }
  console.log(green("완료"));
}

// ── 4. 확인 — 추측하지 않는다 ──────────────────────────────
run("git", ["fetch", "-q", "origin"]);
const local = run("git", ["rev-parse", "HEAD"]).out.trim().slice(0, 7);
const remote = run("git", ["rev-parse", `origin/${branch}`]).out.trim().slice(0, 7);
const subject = run("git", ["log", "-1", "--pretty=%s"]).out.trim();

console.log("");
if (local === remote) {
  console.log(bold(green(`✓ ${branch} ${local} 원격 일치`)) + dim(` — ${subject}`));
  archiveAppliedPatches();

  /**
   * **배포가 실제로 바뀔 때까지 기다린다.** 추측하지 않는다.
   * 올릴 커밋이 없었으면(ahead === "0") 배포도 안 바뀌니 기다리지 않는다.
   */
  const localFull = run("git", ["rev-parse", "HEAD"]).out.trim();
  if (ahead !== "0") {
    process.stdout.write(dim("배포 반영 대기… "));
    const started = Date.now();
    let live = false;
    let seen = null;
    let missing = false;
    // 2026-10-12: 240초로는 모자랐다(페이지가 늘어 빌드가 4분을 넘김 — 실제로 「안 바뀜」 경고 후 반영됨). 420초로
    while (Date.now() - started < 420_000) {
      await new Promise((r) => setTimeout(r, 6_000));
      seen = await deployedSha();
      /**
       * `/version` 이 아직 배포에 없으면(이 기능을 넣은 커밋 이전 배포) null 이다.
       * 그때는 **기다려도 답이 안 온다** — 영원히 기다리게 하지 않고 그렇게 말한다.
       */
      if (seen === null) { missing = true; break; }
      if (seen === localFull) { live = true; break; }
      process.stdout.write(dim("."));
    }
    const sec = Math.round((Date.now() - started) / 1000);
    if (live) {
      console.log(green(`반영됨 (${sec}초)`));
      // 바뀐 페이지를 IndexNow(빙·네이버 등 참여 엔진)에 알린다. 실패해도 배포는 끝났으니 경고만 — scripts/indexnow.mjs
      const idx = run("node", ["scripts/indexnow.mjs", "--since", remoteBefore]);
      console.log(dim(idx.out || "indexnow: 출력 없음"));
      console.log(dim("이제 npm run shot 을 돌려도 새 화면이 찍힙니다."));
    } else if (missing) {
      console.log(dim("건너뜀"));
      console.log(dim("  배포에 /version 이 아직 없습니다 — 이번 배포가 끝나면 다음부터 동작합니다."));
    } else {
      console.log(red(`${sec}초 안에 안 바뀜`));
      console.log(dim(`  배포된 커밋: ${seen ?? "확인 불가"}`));
      console.log(dim(`  로컬 커밋:   ${localFull.slice(0, 12)}`));
      console.log(dim("  Vercel 배포 로그를 확인하세요."));
    }
  } else if (ahead === "0") {
    console.log(dim("배포도 그대로입니다."));
  }
} else {
  console.log(red(`✗ 로컬 ${local} ≠ 원격 ${remote} — 아직 안 올라갔습니다`));
  process.exit(1);
}

/**
 * 반영된 패치를 `_archive/patches/` 로 옮긴다 (2026-10-14).
 *
 * 왜: PC 명령을 못 돌리던 시기(2026-09-16~10-14)에 Cowork 가 `.patch` 로 넘기고 사람이 적용했다.
 * 적용 뒤에 치우는 단계가 없어서 27개가 쌓였다. 사람이 기억할 단계를 없앤다.
 *
 * 판정: `git apply --check -R` 이 통과하면 = 지금 코드에 이미 들어 있다 → 보관.
 * 통과 못 하는 것(아직 안 넣었거나, 넣은 뒤 다른 수정이 덮은 것)은 **건드리지 않고 개수만 알린다.**
 * 「반영됐을 것」을 추측해 옮기지 않는다. 지우지도 않는다 — 보관함은 보존용이다.
 */
function archiveAppliedPatches() {
  const dir = "Claude outputs";
  if (!existsSync(dir)) return;
  const patches = readdirSync(dir).filter((n) => n.endsWith(".patch"));
  if (!patches.length) return;
  const dest = pjoin("_archive", "patches");
  let moved = 0;
  const left = [];
  for (const n of patches) {
    const src = pjoin(dir, n);
    if (run("git", ["apply", "--check", "-R", src]).code === 0) {
      mkdirSync(dest, { recursive: true });
      const to = existsSync(pjoin(dest, n)) ? pjoin(dest, `${Date.now()}-${n}`) : pjoin(dest, n);
      try { renameSync(src, to); moved++; } catch { left.push(n); }
    } else left.push(n);
  }
  if (moved) console.log(dim(`반영된 패치 ${moved}개 → _archive/patches/`));
  if (left.length) console.log(dim(`판정 안 된 패치 ${left.length}개는 Claude outputs/ 에 그대로: ${left.join(", ")}`));
}
