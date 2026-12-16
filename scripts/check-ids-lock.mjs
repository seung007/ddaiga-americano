#!/usr/bin/env node
/**
 * 신발 id 잠금 검사 — 신발은 지우지 않는다(소프트 딜리트, 2026-12-16 hyun 님)
 *
 * hyun 님 말: 「단종은 다시 출시가 안 되어 살 수 없으니 모든 것에서 제일 후순위, 정보만 볼 수 있게. 우리 데이터 자산이니까 소프트 딜리트」
 * 단종은 표시만 한다(lib/shoes/market.ts isDiscontinued). 이 검사는 신발 항목이 저장소에서 사라지는 것을 막는다.
 *
 * lib/shoes/ids.lock.json — 지금까지 있었던 모든 신발 id(원장 data.ts + 수집기 자동 추가 auto.json). 늘어나기만 한다
 *
 * 실패로 잡는 것
 *  ① lock 에 있는 id 가 원장·자동 추가·주소 옮김(next.config.ts 의 /shoes/<id> redirects) 어디에도 없음 — 「신발 id 삭제됨」
 *     id 를 바꿨거나 자동 추가 신발을 원장으로 옮겼으면 옛 주소를 redirects 에 남긴다(주소도 자산이다)
 *  ② 원장(data.ts)의 새 id 가 lock 에 없음 — `npm run ids:lock` 로 추가
 * 경고만(실패 아님)
 *  · 자동 추가(auto.json)의 새 id 가 lock 에 없음 — 수집기는 lock 을 쓰지 않는다. `npm run ids:lock` 때 같이 들어간다
 *
 * 사용법
 *   node scripts/check-ids-lock.mjs           검사
 *   node scripts/check-ids-lock.mjs --write   지금 있는 id 를 lock 에 더한다(빼지 않는다)
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const LOCK = path.join(ROOT, "lib/shoes/ids.lock.json");
const ABOUT = "지금까지 있었던 모든 신발 id — 늘어나기만 한다. 신발은 지우지 않는다(단종은 표시만, 2026-12-16). 검사: scripts/check-ids-lock.mjs, 추가: npm run ids:lock";
const jiti = createJiti(import.meta.url);
const { MANUAL_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const auto = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/auto.json"), "utf8"));
const nextConfig = await readFile(path.join(ROOT, "next.config.ts"), "utf8");

const ledger = new Map(MANUAL_SHOES.map((s) => [s.id, `${s.brand} ${s.model}`]));
const autoIds = new Map(Object.entries(auto).map(([id, e]) => [id, `${e.brand} ${e.model}`]));
const moved = new Set([...nextConfig.matchAll(/source:\s*"\/shoes\/([^"/]+)"/g)].map((m) => m[1]));

let lock = { version: 1, ids: {} };
try {
  lock = JSON.parse(await readFile(LOCK, "utf8"));
} catch (e) {
  if (!process.argv.includes("--write")) {
    console.error(`신발 id 잠금 파일을 읽지 못함 (lib/shoes/ids.lock.json) — ${e.code ?? e.message}. npm run ids:lock 로 만든다`);
    process.exit(1);
  }
}
if (lock.version !== 1 || typeof lock.ids !== "object") {
  console.error(`신발 id 잠금 파일 형식이 다름 (version ${lock.version})`);
  process.exit(1);
}

if (process.argv.includes("--write")) {
  const ids = { ...lock.ids };
  let added = 0;
  for (const [id, name] of [...ledger, ...autoIds]) if (!(id in ids)) { ids[id] = name; added++; }
  const sorted = Object.fromEntries(Object.entries(ids).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(LOCK, JSON.stringify({ version: 1, about: lock.about ?? ABOUT, ids: sorted }, null, 1) + "\n");
  console.log(`신발 id 잠금: ${added}개 추가 → 모두 ${Object.keys(sorted).length}개`);
  process.exit(0);
}

const problems = [];
const gone = Object.keys(lock.ids).filter((id) => !ledger.has(id) && !autoIds.has(id) && !moved.has(id));
for (const id of gone) problems.push(`신발 id 삭제됨 — 소프트 딜리트 규칙: ${id} (${lock.ids[id]}). 단종은 지우지 않고 표시만 한다. id 를 바꿨으면 next.config.ts redirects 에 /shoes/${id} 를 남긴다`);
const newLedger = [...ledger.keys()].filter((id) => !(id in lock.ids));
if (newLedger.length) problems.push(`원장의 새 신발 id ${newLedger.length}개가 잠금 파일에 없음 — npm run ids:lock 로 추가: ${newLedger.slice(0, 5).join(", ")}${newLedger.length > 5 ? " …" : ""}`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
const newAuto = [...autoIds.keys()].filter((id) => !(id in lock.ids));
console.log(`신발 id 잠금 ${Object.keys(lock.ids).length}개 — 삭제 0${newAuto.length ? ` · 자동 추가 새 id ${newAuto.length}개는 npm run ids:lock 때 추가` : ""}`);

