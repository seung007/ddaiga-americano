#!/usr/bin/env node
/**
 * 추천 엔진 출력 회귀 검사 — 2026-10-06
 *
 * 왜 만들었나
 * ───────────
 * 인용 전수 대조에서 「가중치를 약 1/3로 줄였다」는 주석과 실제 순위가 달랐다(평발 사용자에게
 * 안정화화 +15 vs 중립화 −2). 코드를 고친 뒤 **출력을 재지 않았기** 때문이다(AGENTS.md 판단 전 3문 ③).
 * 그리고 점수 100점 상한 때문에 동점이 대부분이었고, 동점 순위는 신발 배열 순서가 정했다 —
 * 신발을 하나 추가하면 추천이 조용히 바뀌었다.
 *
 * 하는 일
 * ───────
 * 1. 불변식 — 끄기로 결정한 축은 정말 꺼져 있어야 한다.
 *    · 체중은 순위에 안 쓴다(2026-10-06 hyun 결정). 키 구간이 같으면 체중만 바꿔도 상위 추천이 같아야 한다.
 * 2. 스냅샷 — 대표 프로필의 상위 추천(2026-11-23 부터 4켤레)을 lib/shoes/engine-snapshot.json 과 비교한다.
 *    달라지면 실패. 의도한 변경이면 `npm run engine:snapshot` 으로 갱신하고 커밋 메시지에 이유를 적는다.
 *
 * 사용법
 *   node scripts/check-engine.mjs           검사
 *   node scripts/check-engine.mjs --write   스냅샷 갱신
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const SNAP = process.env.SNAP_PATH || path.join(ROOT, "lib/shoes/engine-snapshot.json");
const jiti = createJiti(import.meta.url);
// 2026-11-10: 사람 원장(data.ts)만으로 잰다 — 수집기가 자동 추가하는 신발(lib/shoes/auto.json)이 스냅샷을 흔들지 않게
process.env.ENGINE_MANUAL_ONLY = "1";
const { recommendShoes, rankAllShoes, SLOT_USES, feelMatches: feelMatchesFn } = await jiti.import(path.join(ROOT, "lib/shoes/recommend.ts"));
const { MANUAL_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { isRecommendable, withFootTypes } = await jiti.import(path.join(ROOT, "lib/shoes/types.ts"));
const { officialOf } = await jiti.import(path.join(ROOT, "lib/shoes/official.ts"));

const HEIGHTS = [158, 170, 182];
const WEIGHTS = [48, 68, 92];
const FOOT = ["flat", "neutral", "high_arch"];
const WIDTH = ["normal", "wide"];
const GENDER = ["female", "male", undefined];
const EXTRA = [
  { level: "beginner" },
  { level: "beginner", injuryHistory: ["achilles"] },
  { level: "beginner", injuryHistory: ["plantar"] },
  { distance: "long" },
];

function key(p) {
  const k = [p.heightCm, p.weightKg, p.footType, p.footWidth, p.gender ?? "-", p.level ?? "-",
    (p.injuryHistory ?? []).join("+") || "-", p.distance ?? "-"].join("|");
  // 2026-12-16: 용도·예산을 고른 프로필은 꼬리를 붙인다. 고르지 않은 648개의 키는 그대로라 옛 스냅샷과 비교된다
  return k + (p.use ? `|u:${p.use}` : "") + (p.budgetKrw ? `|b:${p.budgetKrw}` : "") + (p.feel?.length ? `|f:${p.feel.join("+")}` : "");
}

const profiles = [];
for (const heightCm of HEIGHTS) for (const weightKg of WEIGHTS) for (const footType of FOOT)
  for (const footWidth of WIDTH) for (const gender of GENDER) for (const extra of EXTRA)
    profiles.push({ heightCm, weightKg, footType, footWidth, gender, ...extra });
// 2026-12-16: 용도를 고른 경우 — 신발 찾기에서 용도는 필수 질문이라 실제 방문자의 주된 흐름이다. 그 전에는 검사 프로필에 하나도 없었다.
//   키·체중은 순위에 안 쓰므로(1번) 170/68 하나로 두고, 용도 4 × 초보/아님 2 × 예산 없음·15만·20만 3 × 발 모양 3 × 발볼 2 × 성별 3 = 432개
for (const use of ["daily", "long", "tempo", "racing"]) for (const level of ["beginner", undefined]) for (const budgetKrw of [undefined, 150000, 200000])
  for (const footType of FOOT) for (const footWidth of WIDTH) for (const gender of GENDER)
    profiles.push({ heightCm: 170, weightKg: 68, footType, footWidth, gender, use, ...(level ? { level } : {}), ...(budgetKrw ? { budgetKrw } : {}) });
// 2026-12-16: 「좋아하는 신발 느낌」을 고른 경우 — 버튼 5개 각각 + 푹신·두꺼움 · 단단·얇음·가벼움 조합 × 용도 4 × 초보/아님 = 56개(발·성별은 보통·미선택)
const FEELS = [["soft"], ["firm"], ["light"], ["thick"], ["thin"], ["soft", "thick"], ["firm", "thin", "light"]];
const feelProfiles = [];
for (const feel of FEELS) for (const use of ["daily", "long", "tempo", "racing"]) for (const level of ["beginner", undefined])
  feelProfiles.push({ heightCm: 170, weightKg: 68, footType: "neutral", footWidth: "normal", use, feel, ...(level ? { level } : {}) });
profiles.push(...feelProfiles);

const out = {};
for (const p of profiles) out[key(p)] = recommendShoes(p).primary.map((r) => r.shoe.id);

// 1. 불변식 — 체중 독립
const problems = [];
for (const p of profiles) {
  if (p.weightKg !== WEIGHTS[0]) continue;
  const base = out[key(p)].join(",");
  for (const w of WEIGHTS.slice(1)) {
    const other = out[key({ ...p, weightKg: w })].join(",");
    if (other !== base) { problems.push(`체중만 다른데 상위 추천이 다름: ${key(p)} → ${w}kg`); break; }
  }
}

// 2. 불변식 — 국내 정가를 모르는 신발(priceKrw 비어 있음, 2026-12-14)은 추천에 안 나오고, 정가가 들어오면 따로 켜지 않아도 후보가 된다
const noPrice = MANUAL_SHOES.filter((s) => s.priceKrw === undefined);
for (const s of noPrice) {
  const hit = Object.entries(out).find(([, ids]) => ids.includes(s.id));
  if (hit) problems.push(`국내 정가 미확인인데 추천에 나옴: ${s.id} (${hit[0]})`);
  if (isRecommendable(withFootTypes(s))) problems.push(`국내 정가 미확인인데 추천 후보: ${s.id}`);
  // 트레일(terrain "trail", 2026-12-15)은 정가가 들어와도 도로 달리기 추천 후보가 되면 안 된다 — 반대로 묻는다
  if (s.terrain === "trail") {
    if (isRecommendable(withFootTypes({ ...s, priceKrw: 1 }))) problems.push(`트레일인데 정가를 넣으면 추천 후보가 됨: ${s.id}`);
  } else if (!isRecommendable(withFootTypes({ ...s, priceKrw: 1 }))) problems.push(`정가를 넣어도 추천 후보가 안 됨: ${s.id}`);
}

// 3. 불변식 — 막 시작한 사람이 용도를 고르지 않았으면 상위 4켤레에 대회 전용 신발(uses 가 racing 하나뿐)이 없다 (2026-12-16, recommend.ts 1차 거르기)
const byId = new Map(MANUAL_SHOES.map((s) => [s.id, s]));
for (const p of profiles) {
  if (p.level !== "beginner" || p.use) continue;
  const race = out[key(p)].filter((id) => { const u = byId.get(id)?.uses ?? []; return u.length > 0 && u.every((x) => x === "racing"); });
  if (race.length) { problems.push(`초보(용도 미선택) 상위 추천에 대회 전용 신발: ${key(p)} → ${race.join(",")}`); }
}

// 4. 불변식 — 용도를 고르지 않으면 상위 4켤레가 용도별 자리(일상·장거리·빠른 훈련·대회, 초보는 일상·장거리·빠른 훈련·일상)를 따른다 (2026-12-16)
//    자리를 못 채운 칸은 전체 순위 다음 신발이 들어갈 수 있어(브랜드·평발 규칙이 먼저) 그 칸은 recommendShoes 가 「…용으로 골랐어요」를 달지 않는다.
//    그래서 「자리 표시가 달린 카드는 그 용도가 있다」와 「자리 표시가 4칸 중 3칸 이상」을 함께 본다
let slotShort = 0;
for (const p of profiles) {
  if (p.use) continue;
  const S = SLOT_USES ?? { default: ["daily", "long", "tempo", "racing"], beginner: ["daily", "long", "tempo", "daily"] };
  const slots = p.level === "beginner" ? S.beginner : S.default;
  const recs = recommendShoes(p).primary;
  let tagged = 0;
  recs.forEach((r, i) => {
    const tag = r.reasons[0] ?? "";
    if (!tag.endsWith("용으로 골랐어요")) return;
    tagged++;
    const u = byId.get(r.shoe.id)?.uses ?? r.shoe.uses;
    if (!u.includes(slots[i])) problems.push(`용도별 자리와 다름: ${key(p)} ${i + 1}번 자리 ${slots[i]} ← ${r.shoe.id}(${u.join("+")})`);
  });
  if (tagged < 3) slotShort++;
}
if (slotShort) problems.push(`용도별 자리 표시가 3칸 미만인 프로필 ${slotShort}개`);

// 5. 불변식 — 막 시작한 단계는 점수가 같으면 싼 신발이 앞이다(예산을 고르지 않아도, 2026-12-16 hyun 님)
//    rankAllShoes 순서에서 「맞음·점수·현행 여부」가 같은 이웃끼리 가격이 내려가지 않는다. 여성판 대표 카드 문제를 피하려고 성별 미선택만 본다
for (const p of profiles) {
  if (p.level !== "beginner" || p.gender) continue;
  const list = rankAllShoes(p);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    // 2026-12-16: 동점은 순위 점수(rawScore)로 가린다. 보이는 score(%)는 반올림·100 상한·폭 모름 보정 때문에 같아 보여도 순위 점수가 달라,
    //   용도를 고른 프로필을 넣자 옛 코드·새 코드 모두에서 거짓 실패가 났다(예: 같은 % 인데 순위 점수가 높은 비싼 신발이 앞)
    if (a.fits !== b.fits || a.rawScore !== b.rawScore) continue;
    // 2026-12-16 hyun 님: 같은 점수면 현행 모델이 먼저(7번) — 가격 비교는 현행끼리 · 이전 세대끼리만
    if (!!byId.get(a.id)?.successor !== !!byId.get(b.id)?.successor) continue;
    // 2026-12-16: 느낌을 고른 프로필은 가격 앞에 「느낌에 맞는 개수 → (가벼움) 270mm 무게」가 온다(9번) — 그것까지 같은 이웃끼리만 가격을 본다
    if (p.feel?.length) {
      const sa = byId.get(a.id), sb = byId.get(b.id);
      if (feelMatchesFn(sa, p.feel).length !== feelMatchesFn(sb, p.feel).length) continue;
      if (p.feel.includes("light") && (sa.weightSizeMm === 270 ? sa.weightG : -1) !== (sb.weightSizeMm === 270 ? sb.weightG : -1)) continue;
    }
    const pa = byId.get(a.id)?.priceKrw, pb = byId.get(b.id)?.priceKrw;
    if (pa != null && pb != null && pa > pb) { problems.push(`초보인데 같은 점수에서 비싼 신발이 앞: ${key(p)} ${a.id}(${pa}) > ${b.id}(${pb})`); break; }
  }
}

// 6. 불변식 — 공식몰에서 안 보이는 신발(official.json listed:false)은 추천 4켤레에 없다 (2026-12-16 hyun 님 「출시가 되어 있는 모델 위주」)
//    후속 모델이 사이트에 있든 없든. 목록·상세에는 남는다(여기서는 추천만 본다)
for (const p of profiles) {
  const hit = recommendShoes(p).primary.find((r) => officialOf(r.shoe.id)?.listed === false);
  if (hit) { problems.push(`공식몰에서 안 보이는 신발이 추천됨: ${key(p)} ${hit.shoe.id}`); }
}

// 7. 불변식 — 현행 모델 먼저 (2026-12-16 hyun 님)
//    (가) 목록 순서(rankAllShoes): 맞음·순위 점수(rawScore)가 같은 이웃에서 이전 세대(successor 있음)가 현행 앞에 오지 않는다.
//        여성판 대표 카드 문제를 피하려고 성별 미선택만 본다
//    (나) 용도별 자리: 자리 표시가 달린 이전 세대 카드가 있으면, 그 용도의 현행 후보(맞음 · 아직 안 뽑힘)가 없어야 한다.
//        평발은 안정화 상한 규칙이 현행 후보를 막을 수 있어 뺀다
const prevGen = (id) => !!byId.get(id)?.successor;
let curFirstOrder = 0, curFirstSlot = 0;
for (const p of profiles) {
  if (p.gender) continue;
  const list = rankAllShoes(p);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    if (a.fits !== b.fits || a.rawScore !== b.rawScore) continue;
    if (prevGen(a.id) && !prevGen(b.id)) { curFirstOrder++; break; }
  }
  if (p.use || p.footType === "flat") continue;
  const S = SLOT_USES ?? { default: ["daily", "long", "tempo", "racing"], beginner: ["daily", "long", "tempo", "daily"] };
  const slots = p.level === "beginner" ? S.beginner : S.default;
  const recs = recommendShoes(p).primary;
  const pickedIds = new Set(recs.map((r) => r.shoe.id));
  recs.forEach((r, i) => {
    if (!(r.reasons[0] ?? "").endsWith("용으로 골랐어요") || !prevGen(r.shoe.id)) return;
    const alt = list.find((x) => x.fits && !pickedIds.has(x.id) && !prevGen(x.id) && (byId.get(x.id)?.uses ?? []).includes(slots[i])
      && !(p.level === "beginner" && (byId.get(x.id)?.uses ?? []).every((u) => u === "racing")));
    if (alt) curFirstSlot++;
  });
}
if (curFirstOrder) problems.push(`같은 점수에서 이전 세대가 현행 모델 앞에 온 프로필 ${curFirstOrder}개`);
if (curFirstSlot) problems.push(`용도별 자리에 현행 후보가 있는데 이전 세대를 뽑은 칸 ${curFirstSlot}개`);

// 8. 불변식 — 추천 4켤레에 이전 세대가 있으면, 그 프로필의 현행 후보(발볼·용도·예산이 맞음)가 4켤레보다 적어야 한다 (2026-12-16)
//    recommend.ts 의 「현행으로 4켤레를 못 채울 때만 이전 세대를 뒤에 붙인다」. 현행 후보 수는 rankAllShoes 의 fits 로 센다(성별 미선택만 —
//    목록은 여성판을 공용판 카드로 합쳐 센다). 초보·용도 미선택의 대회 전용 거르기는 rankAllShoes 에 없어 용도를 고른 프로필만 본다
let prevWhileCurrent = 0;
for (const p of profiles) {
  if (p.gender || !p.use) continue;
  const prevIn = out[key(p)].filter((id) => byId.get(id)?.successor);
  if (!prevIn.length) continue;
  const fitsCurrent = rankAllShoes(p).filter((x) => x.fits && !byId.get(x.id)?.successor).length;
  if (fitsCurrent >= 4) { prevWhileCurrent++; if (prevWhileCurrent <= 3) problems.push(`현행 후보 ${fitsCurrent}켤레인데 이전 세대 추천: ${key(p)} → ${prevIn.join(",")}`); }
}
if (prevWhileCurrent > 3) problems.push(`…현행 후보가 4켤레 이상인데 이전 세대가 추천된 프로필 모두 ${prevWhileCurrent}개`);

// 9. 불변식 — 「좋아하는 신발 느낌」 (2026-12-16)
//    (가) 같은 맞음·순위 점수·현행 여부의 이웃에서, 느낌에 맞는 개수가 적은 신발이 많은 신발 앞에 오지 않는다(rankAllShoes 순서)
//    (나) 느낌을 골라도 순위 점수가 더 높은 신발이 아래로 가지 않는다 — 같은 맞음끼리 rawScore 가 내려가기만 한다
//    (다) 느낌만 다르고 나머지가 같은 프로필의 「느낌 없음」과 비교해, 고른 4켤레가 모두 같은 순위 점수 집합 안에서만 바뀐다 — 아래 (나)로 갈음
//    느낌을 고르지 않은 프로필은 스냅샷(맨 아래)으로 변화 0 을 본다
const feelMatches = feelMatchesFn;
let feelOrderBad = 0, scoreOrderBad = 0;
for (const p of feelProfiles) {
  const list = rankAllShoes(p);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    if (a.fits !== b.fits) continue;
    if (b.rawScore > a.rawScore) { scoreOrderBad++; break; }
    if (a.rawScore !== b.rawScore || !!byId.get(a.id)?.successor !== !!byId.get(b.id)?.successor) continue;
    const ma = feelMatches(byId.get(a.id), p.feel).length, mb = feelMatches(byId.get(b.id), p.feel).length;
    if (mb > ma) { feelOrderBad++; if (feelOrderBad <= 3) problems.push(`느낌에 덜 맞는 신발이 앞: ${key(p)} ${a.id}(${ma}) > ${b.id}(${mb})`); break; }
  }
}
if (feelOrderBad > 3) problems.push(`…느낌에 덜 맞는 신발이 앞에 온 프로필 모두 ${feelOrderBad}개`);
if (scoreOrderBad) problems.push(`느낌을 골랐는데 순위 점수가 높은 신발이 아래로 간 프로필 ${scoreOrderBad}개`);

if (process.argv.includes("--write")) {
  if (problems.length) {
    console.error(`불변식 실패 ${problems.length}건 — 스냅샷을 쓰지 않음\n  ` + problems.slice(0, 5).join("\n  "));
    process.exit(1);
  }
  writeFileSync(SNAP, JSON.stringify(out, null, 0).replace(/\],"/g, '],\n"') + "\n");
  console.log(`스냅샷 갱신: ${Object.keys(out).length}개 프로필 → lib/shoes/engine-snapshot.json`);
  process.exit(0);
}

if (!existsSync(SNAP)) problems.push("스냅샷 없음 — npm run engine:snapshot");
else {
  const snap = JSON.parse(readFileSync(SNAP, "utf8"));
  const diffs = Object.keys(out).filter((k) => (snap[k] ?? []).join(",") !== out[k].join(","));
  if (diffs.length) {
    problems.push(
      `상위 추천(4켤레)이 스냅샷과 다른 프로필 ${diffs.length}/${Object.keys(out).length}개 — 의도한 변경이면 \`npm run engine:snapshot\` 후 커밋 메시지에 이유를 적을 것`,
      ...diffs.slice(0, 5).map((k) => `  ${k}: ${(snap[k] ?? []).join(",")} → ${out[k].join(",")}`)
    );
  }
}

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`추천 엔진 ${Object.keys(out).length}개 프로필 — 체중 독립 · 국내 정가 미확인 ${noPrice.length}켤레 제외 · 스냅샷 일치`);
