#!/usr/bin/env node
/**
 * 지금 파는 신발의 빈 칸 세기 (2026-12-23)
 *
 *   npm run gaps              묶음별 켤레 수와 id 목록
 *   npm run gaps -- --json    같은 내용을 JSON 으로 (전후 비교용)
 *
 * 현행 = 분류된 신발(SHOES) 중 이전 세대(isPrevGen) · 단종(isDiscontinued) 이 아닌 것. 여성판도 한 켤레로 센다.
 * 사진은 두 가지로 센다 — imageUrl 칸이 빈 것과, 그중 다듬은 사진(photos.json)도 없어 화면에 사진이 안 나오는 것(photoSrc).
 * 가격은 화면이 쓰는 값(labels.ts shownPrice) 기준. 세기만 하고 실패로 만들지 않는다.
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url);
const load = (p) => jiti.import(path.join(ROOT, p));
const { SHOES } = await load("lib/shoes/data.ts");
const { isPrevGen } = await load("lib/shoes/recommend.ts");
const { isDiscontinued } = await load("lib/shoes/market.ts");
const { shownPrice } = await load("lib/shoes/labels.ts");
const { photoSrc } = await load("lib/shoes/photos.ts");
const { NEW_FAMILIES } = await load("lib/shoes/auto.ts");
const { SPECS } = await load("lib/shoes/specs.ts");
const { isRecommendable, withFootTypes } = await load("lib/shoes/types.ts");

const cur = SHOES.filter((s) => !isPrevGen(s) && !isDiscontinued(s.id));
const pick = (f) => cur.filter(f).map((s) => s.id).sort();
const groups = {
  "A 사진 — imageUrl 없음": pick((s) => !s.imageUrl),
  "A 사진 — 저장소에도 없음": pick((s) => !photoSrc(s)),
  "C 밑창 두께": pick((s) => s.stackHeightMm == null),
  "C 앞뒤 굽 차이": pick((s) => s.heelDropMm == null),
  "C 무게 잰 사이즈": pick((s) => s.weightSizeMm == null),
  "C 발볼 폭": pick((s) => !s.widthOptions.length),
  "D 푹신함": pick((s) => s.softness == null),
  "B 화면 가격 없음": pick((s) => shownPrice(s).krw === undefined),
  "B 화면 가격 추정(약)": pick((s) => shownPrice(s).estimated),
  // 분류 전 신발은 SHOES 에 없다(auto.ts NEW_FAMILIES)
  "E 분류 전": NEW_FAMILIES.map((s) => s.id).sort(),
  "E 분류 전 — 밑창 두께 없음": NEW_FAMILIES.filter((s) => !SPECS[s.id]?.stack).map((s) => s.id).sort(),
};
const recommendable = cur.map(withFootTypes).filter(isRecommendable).length;

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ current: cur.length, recommendable, groups }, null, 2));
} else {
  console.log(`현행 ${cur.length}켤레 · 그중 추천 후보 ${recommendable}켤레\n`);
  for (const [k, ids] of Object.entries(groups)) console.log(`${k}: ${ids.length}\n  ${ids.join(" ") || "—"}\n`);
}
