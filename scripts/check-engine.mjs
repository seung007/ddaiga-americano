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
 *    · 체중은 한 방향만 쓴다(2026-12-26 hyun 결정, recommend.ts softFirst). 전에는 「체중은 순위에 안 쓴다」(2026-10-06)였다.
 *      61kg 이상과 체중 안 고름은 서로 같아야 하고, 60kg 이하에서 달라지는 것은 푹신한 편 신발이 앞으로 오는 것뿐이어야 한다. 키는 순위에 안 쓴다.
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
// 2026-12-17: 스냅샷과 순서 불변식은 수집기 파일(official.json · market.json)을 뺀 채로 잰다(recommend.ts FEED_FROZEN 머리말) —
//   수집기가 신발을 「안 보임」으로 적는 날 스냅샷이 어긋나 수집기 푸시까지 막히는 일을 없앤다. 수집기 파일이 들어간 동작은 6번이 따로 본다(LIVE)
process.env.ENGINE_FREEZE_FEED = "1";
const { recommendShoes, rankAllShoes, SLOT_USES, feelMatches: feelMatchesFn, isPrevGen } = await jiti.import(path.join(ROOT, "lib/shoes/recommend.ts"));
const { MANUAL_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { isRecommendable, withFootTypes } = await jiti.import(path.join(ROOT, "lib/shoes/types.ts"));
const { officialOf } = await jiti.import(path.join(ROOT, "lib/shoes/official.ts"));
// 2026-12-16 단종(소프트 딜리트) · 판매처 가격 파일(market.json) · 화면 가격(shownPrice)
const { isDiscontinued } = await jiti.import(path.join(ROOT, "lib/shoes/market.ts"));
const { pickPrice, priceKrwOf, hasWide, widthWords } = await jiti.import(path.join(ROOT, "lib/shoes/labels.ts"));
const MARKET_EMPTY = Object.keys(JSON.parse(readFileSync(path.join(ROOT, "lib/shoes/market.json"), "utf8"))).length === 0;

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

// 1. 불변식 — 체중은 한 방향만 (2026-12-26, recommend.ts softFirst)
//    모든 프로필에서 키·체중만 바꿔 본다. 용도를 고른 프로필은 스냅샷에 68kg 하나뿐이라 여기서 따로 계산한다. 체중은 화면 선택지의 값 전부 + 경계 60·61
//    (가) 61kg 이상끼리, 그리고 체중을 안 고른 사람은 상위 추천 · 더 보기 · 목록 순서가 모두 같다. 키만 바꿔도 같다
//    (나) 60kg 이하: 적합도(score)는 모든 신발이 그대로다. 푹신한 편끼리, 나머지끼리의 순서도 그대로고, 푹신한 편 신발이 나머지보다 뒤로 가지 않는다.
//         용도를 고른 사람의 상위 4켤레에 새로 들어온 신발은 모두 푹신한 편이다. 용도를 안 고른 사람은 용도별 자리와 「브랜드 겹치지 않게」가
//         함께 걸려(예: 장거리 자리에 뉴발란스 푹신한 편이 들어오면 대회 자리의 뉴발란스가 다른 브랜드로 바뀐다) 푹신한 편 수가 줄지 않는지로 본다
//    (다) 60kg 이하라도 느낌에서 단단한 쪽을 고르면 (가)와 같다
const problems = [];
let lightProfiles = 0, lightChanged = 0, nanLists = 0;
{
  const { WEIGHT_OPTIONS } = await jiti.import(path.join(ROOT, "lib/shoes/profileOptions.ts"));
  const kgs = [...new Set([60, 61, ...WEIGHTS, ...Object.values(WEIGHT_OPTIONS).flat().map((o) => o.kg)])].sort((a, b) => a - b);
  const LIGHT = kgs.filter((k) => k <= 60), HEAVY = kgs.filter((k) => k > 60);
  if (LIGHT.length < 3 || HEAVY.length < 3) problems.push("체중 불변식: 화면 선택지의 체중을 못 읽음");
  const shoe = new Map(MANUAL_SHOES.map((s) => [s.id, s]));
  const womens = new Map(MANUAL_SHOES.filter((s) => s.variantOf).map((s) => [s.variantOf, s]));
  const run = (p) => {
    const r = recommendShoes(p);
    // 목록은 여성판을 공용판 id 로 돌려준다 — 여성이면 여성판의 푹신함으로 본다
    const list = rankAllShoes(p).map((x) => ({ id: x.id, score: x.score, raw: x.rawScore, soft: ((p.gender === "female" && womens.get(x.id)) || shoe.get(x.id)).softness === "soft" }));
    return { top: r.primary.map((x) => x.shoe), all: [...r.primary, ...r.more].map((x) => x.shoe.id).join(","), list, order: list.map((x) => x.id).join(",") };
  };
  const seen = new Set();
  const fail = new Map();
  const bad = (kind, p) => fail.set(kind, [...(fail.get(kind) ?? []), key(p)]);
  for (const p of profiles) {
    const { heightCm, weightKg, ...rest } = p;
    const k = JSON.stringify(rest);
    if (seen.has(k)) continue;
    seen.add(k);
    const base = run(rest); // 키·체중을 안 고른 사람
    const same = (q) => { const r = run(q); return r.all === base.all && r.order === base.order; };
    if (HEAVY.some((w) => !same({ ...rest, heightCm: 171, weightKg: w }))) bad("61kg 이상인데 체중을 안 고른 사람과 추천이 다름", p);
    if (HEIGHTS.some((h) => !same({ ...rest, heightCm: h }) || !same({ ...rest, heightCm: h, weightKg: HEAVY[0] }))) bad("키만 다른데 추천이 다름", p);
    if (rest.feel?.includes("firm")) {
      if (LIGHT.some((w) => !same({ ...rest, heightCm: 171, weightKg: w }))) bad("단단한 쪽을 골랐는데 체중으로 추천이 바뀜", p);
      continue;
    }
    lightProfiles++;
    const light = LIGHT.map((w) => run({ ...rest, heightCm: 171, weightKg: w }));
    const L = light[0];
    if (light.some((x) => x.all !== L.all || x.order !== L.order)) bad("60kg 이하끼리 추천이 다름", p);
    if (HEIGHTS.some((h) => { const x = run({ ...rest, heightCm: h, weightKg: LIGHT[0] }); return x.all !== L.all || x.order !== L.order; })) bad("60kg 이하에서 키만 다른데 추천이 다름", p);
    // 답이 발볼 「보통」뿐이면(용도·경험·예산·평발 없음) 폭을 모르는 신발의 만점이 0 이라 점수가 NaN 이고 목록 순서가 정해지지 않는다.
    //   2026-12-26 전부터 있던 일이고 화면에서는 용도가 필수라 나오지 않는다. 그 프로필만 목록 비교를 건너뛴다(상위 4켤레는 본다)
    if (base.list.some((x) => Number.isNaN(x.raw))) nanLists++;
    else {
      const scoreOf = new Map(base.list.map((x) => [x.id, x.score]));
      if (L.list.some((x) => scoreOf.get(x.id) !== x.score)) bad("60kg 이하에서 적합도가 바뀜", p);
      const part = (r, soft) => r.list.filter((x) => x.soft === soft).map((x) => x.id).join(",");
      if (part(L, true) !== part(base, true) || part(L, false) !== part(base, false)) bad("60kg 이하에서 푹신한 편끼리 또는 나머지끼리의 순서가 바뀜", p);
      const ahead = (r) => { let n = 0; const m = new Map(); for (const x of r.list) { if (x.soft) m.set(x.id, n); else n++; } return m; };
      const before = ahead(base);
      if ([...ahead(L)].some(([id, n]) => n > before.get(id))) bad("60kg 이하에서 푹신한 편 신발이 뒤로 감", p);
    }
    const had = new Set(base.top.map((s) => s.id));
    const softs = (r) => r.top.filter((s) => s.softness === "soft").length;
    if (rest.use && L.top.some((s) => !had.has(s.id) && s.softness !== "soft")) bad("60kg 이하에서 푹신한 편이 아닌 신발이 상위 4켤레에 새로 들어옴", p);
    if (softs(L) < softs(base)) bad("60kg 이하인데 상위 4켤레의 푹신한 편이 줄어듦", p);
    if (L.top.map((s) => s.id).join(",") !== base.top.map((s) => s.id).join(",")) lightChanged++;
  }
  // 규칙이 꺼진 채 통과하지 않게 — 60kg 이하에서 바뀐 프로필이 하나도 없으면 실패
  if (nanLists > 6) problems.push(`점수가 NaN 이라 목록 비교를 건너뛴 프로필이 ${nanLists}개(전에는 6개)`);
  if (!lightChanged) problems.push("60kg 이하인데 상위 추천이 바뀐 프로필이 하나도 없음 — 규칙이 걸리지 않는다");
  for (const [kind, ks] of fail) problems.push(`${kind}: ${ks.length}개 프로필 — ${ks.slice(0, 2).join(" / ")}`);
}

// 2. 불변식 — 국내 정가를 모르는 신발(priceKrw 비어 있음, 2026-12-14)은 추천에 안 나오고, 정가가 들어오면 따로 켜지 않아도 후보가 된다
const noPrice = MANUAL_SHOES.filter((s) => s.priceKrw === undefined);
// 2026-12-23 priceSourceUrl: 가격을 읽은 상품 주소. 가격 · 확인일 없이 주소만 있거나 https 가 아니면 잡는다
for (const s of MANUAL_SHOES)
  if (s.priceSourceUrl !== undefined && (!/^https:\/\/[^\s"]+$/.test(s.priceSourceUrl) || s.priceKrw === undefined || !s.priceCheckedAt))
    problems.push(`priceSourceUrl 이 https 주소가 아니거나 가격 · 확인일이 없음: ${s.id}`);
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
// 이전 세대 판정은 엔진과 같은 함수(2026-12-16: successor 칸 + 공식몰 newerModel 이 추천 후보일 때)
const prevGen = (id) => (byId.has(id) ? isPrevGen(byId.get(id)) : false);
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
    if (a.discontinued !== b.discontinued || a.fits !== b.fits || a.rawScore !== b.rawScore) continue;
    // 2026-12-16 hyun 님: 같은 점수면 현행 모델이 먼저(7번) — 가격 비교는 현행끼리 · 이전 세대끼리만
    if (prevGen(a.id) !== prevGen(b.id)) continue;
    // 2026-12-16: 느낌을 고른 프로필은 가격 앞에 「느낌에 맞는 개수 → (가벼움) 270mm 무게」가 온다(9번) — 그것까지 같은 이웃끼리만 가격을 본다
    if (p.feel?.length) {
      const sa = byId.get(a.id), sb = byId.get(b.id);
      if (feelMatchesFn(sa, p.feel).length !== feelMatchesFn(sb, p.feel).length) continue;
      if (p.feel.includes("light") && (sa.weightSizeMm === 270 ? sa.weightG : -1) !== (sb.weightSizeMm === 270 ? sb.weightG : -1)) continue;
    }
    // 2026-12-16: 가격은 화면에 보이는 값(priceKrwOf) — 추천이 쓰는 값과 같다
    const pa = byId.get(a.id)?.priceKrw, pb = byId.get(b.id)?.priceKrw; // 스냅샷 쪽은 원장 가격(FEED_FROZEN)
    if (pa != null && pb != null && pa > pb) { problems.push(`초보인데 같은 점수에서 비싼 신발이 앞: ${key(p)} ${a.id}(${pa}) > ${b.id}(${pb})`); break; }
  }
}

// 6. 불변식 — 단종(isDiscontinued: 공식몰 listed:false, 공식몰 기록이 없으면 판매처 available:false)은 추천 4켤레·더 보기에 없고,
//    목록 순위(rankAllShoes)에서는 지우지 않고 맨 뒤 — 단종이 단종 아닌 신발 앞에 오지 않고, 「맞음」이 아니다 (2026-12-16 hyun 님 소프트 딜리트)
//    이 번호만 수집기 파일을 넣은 실제 동작(LIVE)으로 본다 — 스위치를 끄고 모듈을 새로 읽는다. 스냅샷과 견주지 않으므로 수집기 값이 바뀌어도 실패하지 않는다
delete process.env.ENGINE_FREEZE_FEED;
const live = createJiti(import.meta.url, { moduleCache: false });
const LIVE = await live.import(path.join(ROOT, "lib/shoes/recommend.ts"));
process.env.ENGINE_FREEZE_FEED = "1";
let discInRec = 0, discBeforeLive = 0, discFits = 0, liveShort = 0;
for (const p of profiles) {
  const r = LIVE.recommendShoes(p);
  const hit = [...r.primary, ...r.more].find((x) => isDiscontinued(x.shoe.id));
  if (hit) { discInRec++; if (discInRec <= 3) problems.push(`단종 신발이 추천·더 보기에 나옴: ${key(p)} ${hit.shoe.id}`); }
  if (r.primary.length < 4) liveShort++;
  const list = LIVE.rankAllShoes(p);
  if (list.some((x, i) => i > 0 && list[i - 1].discontinued && !x.discontinued)) discBeforeLive++;
  if (list.some((x) => x.discontinued && x.fits)) discFits++;
  if (list.some((x) => x.discontinued !== isDiscontinued(x.id))) problems.push(`목록 순위의 단종 표시가 판정과 다름: ${key(p)}`);
}
if (discInRec > 3) problems.push(`…단종 신발이 추천·더 보기에 나온 프로필 모두 ${discInRec}개`);
if (discBeforeLive) problems.push(`목록 순위에서 단종이 단종 아닌 신발 앞에 온 프로필 ${discBeforeLive}개`);
if (discFits) problems.push(`목록 순위에서 단종이 「조건에 맞음」인 프로필 ${discFits}개`);

// 7. 불변식 — 현행 모델 먼저 (2026-12-16 hyun 님)
//    (가) 목록 순서(rankAllShoes): 맞음·순위 점수(rawScore)가 같은 이웃에서 이전 세대(successor 있음)가 현행 앞에 오지 않는다.
//        여성판 대표 카드 문제를 피하려고 성별 미선택만 본다
//    (나) 용도별 자리: 자리 표시가 달린 이전 세대 카드가 있으면, 그 용도의 현행 후보(맞음 · 아직 안 뽑힘)가 없어야 한다.
//        평발은 안정화 상한 규칙이 현행 후보를 막을 수 있어 뺀다
let curFirstOrder = 0, curFirstSlot = 0;
for (const p of profiles) {
  if (p.gender) continue;
  const list = rankAllShoes(p);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    if (a.discontinued !== b.discontinued || a.fits !== b.fits || a.rawScore !== b.rawScore) continue;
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
  const prevIn = out[key(p)].filter((id) => prevGen(id));
  if (!prevIn.length) continue;
  const fitsCurrent = rankAllShoes(p).filter((x) => x.fits && !prevGen(x.id)).length;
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
    if (a.discontinued !== b.discontinued || a.fits !== b.fits) continue;
    if (b.rawScore > a.rawScore) { scoreOrderBad++; break; }
    if (a.rawScore !== b.rawScore || prevGen(a.id) !== prevGen(b.id)) continue;
    const ma = feelMatches(byId.get(a.id), p.feel).length, mb = feelMatches(byId.get(b.id), p.feel).length;
    if (mb > ma) { feelOrderBad++; if (feelOrderBad <= 3) problems.push(`느낌에 덜 맞는 신발이 앞: ${key(p)} ${a.id}(${ma}) > ${b.id}(${mb})`); break; }
  }
}
if (feelOrderBad > 3) problems.push(`…느낌에 덜 맞는 신발이 앞에 온 프로필 모두 ${feelOrderBad}개`);
if (scoreOrderBad) problems.push(`느낌을 골랐는데 순위 점수가 높은 신발이 아래로 간 프로필 ${scoreOrderBad}개`);

// 10. 가격 순서 단위 시험 — 판매처 파일(market.json)을 끼운 화면 가격 순서(labels.ts pickPrice, 2026-12-16)
//     ① 공식몰 자동 확인 → ② 판매처 정가(숫자만) → ③ 원장(추정이면 「약」) → ④ 판매처 판매가(「약」) → ⑤ 없음
{
  const L = { id: "t", priceKrw: 150000, priceCheckedAt: "2026-12-01" };
  const E = { id: "t", priceKrw: 150000, priceFromSeller: true, priceCheckedAt: "2026-12-01" };
  const N = { id: "t" };
  const cases = [
    ["공식몰 값이 판매처 정가보다 먼저", L, { listed: true, priceKrw: 160000 }, { listPriceKrw: 170000 }, 160000, false],
    ["공식몰 listed:false 면 공식몰 값을 쓰지 않음", L, { listed: false, priceKrw: 160000 }, null, 150000, false],
    ["판매처 정가가 원장 값보다 먼저", E, null, { listPriceKrw: 170000, salePriceKrw: 120000 }, 170000, false],
    ["판매처 정가가 없으면 원장(추정 「약」)", E, null, { salePriceKrw: 120000 }, 150000, true],
    ["원장 값이 판매처 판매가보다 먼저", L, null, { salePriceKrw: 120000 }, 150000, false],
    ["원장도 없으면 판매처 판매가(「약」)", N, null, { salePriceKrw: 120000 }, 120000, true],
    ["아무것도 없으면 미확인", N, null, null, undefined, false],
  ];
  for (const [label, s, o, m, krw, est] of cases) {
    const got = pickPrice(s, o, m);
    if (got.krw !== krw || got.estimated !== est) problems.push(`가격 순서 시험 실패: ${label} — 기대 ${krw}/${est}, 결과 ${got.krw}/${got.estimated}`);
  }
}
// 12. 발볼 폭은 성별로 읽는다 (2026-12-23, labels.ts widthLevel) — 여성은 B 보통 · D 넓음 · 2E 아주 넓음, 남성·공용은 D 보통 · 2E 넓음 · 4E 아주 넓음
//     여성 표에 4E 는 없다. 여성판에 4E 가 있으면 남성 폭이 들어간 것(Guide 19 여성판이 D·2E·4E 로 적혀 있었다)
{
  const cases = [
    ["female", ["B", "D"], true, "보통·넓게"], ["female", ["B"], false, "보통"], ["female", ["B", "D", "2E"], true, "보통·넓게·아주 넓게"],
    ["male", ["B", "D"], false, "좁게·보통"], ["unisex", ["D", "2E"], true, "보통·넓게"], ["unisex", ["D"], false, "보통"], ["unisex", [], false, ""],
  ];
  for (const [gender, widthOptions, wide, words] of cases) {
    const s = { gender, widthOptions };
    if (hasWide(s) !== wide || widthWords(s).join("·") !== words) problems.push(`폭 판정 ${gender} ${widthOptions.join("·")} — ${hasWide(s)} 「${widthWords(s).join("·")}」 (${wide} 「${words}」 이어야)`);
  }
  const { SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
  for (const s of SHOES) if (s.gender === "female" && s.widthOptions.includes("4E")) problems.push(`${s.id} — 여성판에 4E 가 있다(여성 폭 표에 없는 값)`);
  const wideWomen = { heightCm: 170, weightKg: 68, footType: "neutral", footWidth: "wide", gender: "female" };
  const fits = new Map(rankAllShoes(wideWomen).map((x) => [x.id, x.fits]));
  for (const s of MANUAL_SHOES) if (s.variantOf && hasWide(s) && fits.get(s.variantOf) !== true) problems.push(`${s.id} — 넓은 폭이 있는데 넓은 발볼 여성에게 안 맞음으로 나온다`);
}

// 11. 판매처 파일이 비어 있으면 화면 가격 = 원장 가격(공식몰 값이 다른 신발 없음, 12-16 측정 0켤레) — 스냅샷 변화 0 의 전제
if (MARKET_EMPTY) {
  const drift = MANUAL_SHOES.filter((s) => priceKrwOf(s) !== s.priceKrw && !(officialOf(s.id)?.listed && officialOf(s.id)?.priceKrw));
  if (drift.length) problems.push(`판매처 파일이 비었는데 화면 가격이 원장·공식몰과 다른 신발 ${drift.length}켤레: ${drift.slice(0, 3).map((s) => s.id).join(",")}`);
}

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
console.log(`추천 엔진 ${Object.keys(out).length}개 프로필 — 체중은 60kg 이하에서 푹신한 편만 앞으로(키·체중을 뺀 ${lightProfiles}개 중 ${lightChanged}개 바뀜) · 국내 정가 미확인 ${noPrice.length}켤레 제외 · 스냅샷 일치(수집기 파일 제외) · 실제 동작에서 추천이 4켤레 미만인 프로필 ${liveShort}개`);
