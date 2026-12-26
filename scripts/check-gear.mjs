#!/usr/bin/env node
/**
 * 러닝 복장·용품 파일 검사 — lib/gear/gear.json · lib/gear/products/*.json · lib/gear/photos.json (2026-12-26)
 *
 * 이 파일들은 비공개 저장소 ddaiga-pipeline 의 pipeline/gear/export.py 가 쓴다. 칸·품목·호스트 목록은 계약 파일
 * lib/gear/gear.contract.json 에서 읽는다(check-market.mjs 와 같은 방식). 계약 파일이 없거나 · 깨졌거나 · 모르는 version 이면 exit 1.
 *
 * 실패로 잡는 것
 *  ① 모르는 칸 · 필수 칸 없음 · null·빈 글자·빈 목록(칸을 비우려면 칸을 뺀다)
 *  ② id 꼴이 다름 · 파일 전체에서 id 가 겹침 · itemId 가 품목 사전에 없음 · 파일 이름과 다른 품목 · part 가 품목 사전과 다름
 *  ③ tempBands 가 6구간 밖이거나 겹침 · 온도가 숫자나 "open" 이 아님 · tempBasis 가 계약 밖
 *  ④ 정가가 양의 정수가 아님 · 판매처 주소가 https 가 아니거나 호스트가 계약 밖
 *  ⑤ 사진: photo 칸 ↔ photos.json ↔ public/gear/photo 파일이 서로 맞지 않음
 *  ⑥ gear.json 의 files · counts 가 실제 파일과 다름 · 옷차림 표의 품목·구간·정도가 계약 밖
 *  ⑦ 파일 하나가 maxBytes 를 넘음
 * 판정 함수는 실제 파일을 보기 전에 시험 사례를 먼저 돌린다(SELFTEST).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "lib/gear");
function stop(msg) {
  console.error(`용품 파일 검사 중단: ${msg}`);
  process.exit(1);
}
function read(rel) {
  try {
    return JSON.parse(readFileSync(path.join(DIR, rel), "utf8"));
  } catch (e) {
    stop(`lib/gear/${rel} 을 읽지 못함 — ${e.code ?? e.message}`);
  }
}
const C = read("gear.contract.json");
if (C?.version !== 1) stop(`모르는 계약 version ${C?.version} (아는 것: 1)`);
for (const k of ["fields", "required", "genders", "tempBasis", "levels", "parts", "bands", "hosts"])
  if (!Array.isArray(C[k]) || !C[k].length) stop(`계약 파일의 ${k} 가 비어 있음`);
if (!C.required.every((k) => C.fields.includes(k))) stop("required 에 fields 밖의 칸이 있음");
const ID = new RegExp(C.idPattern);
const DATE = new RegExp(C.datePattern);
/** 사진을 받은 주소. 카페24 는 여러 쇼핑몰이 같이 쓰는 서버라 써코니 폴더까지 적는다 */
const isPhotoSrc = (v) => typeof v === "string" && C.photoSources.some((s) => v.startsWith(s));
const isUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === C.urlScheme && C.hosts.includes(u.hostname);
  } catch {
    return false;
  }
};

/** 상품 한 줄의 문제 목록 — 비면 통과. items: Map(품목 id → 부위) */
export function checkRow(r, { items, fileItem, today }) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return ["항목이 객체가 아님"];
  const out = [];
  for (const [k, v] of Object.entries(r)) {
    if (!C.fields.includes(k)) out.push(`모르는 칸 ${k}`);
    else if (v === null || v === "" || (Array.isArray(v) && !v.length)) out.push(`${k} 가 비어 있음 — 칸을 빼야 함`);
  }
  for (const k of C.required) if (!(k in r)) out.push(`필수 칸 ${k} 없음`);
  if ("id" in r && !ID.test(String(r.id))) out.push("id 꼴이 다름");
  if ("itemId" in r) {
    if (!items.has(r.itemId)) out.push(`품목 사전에 없는 itemId ${r.itemId}`);
    else if ("part" in r && r.part !== items.get(r.itemId)) out.push(`part 가 품목 사전과 다름(${r.part})`);
    if (fileItem && r.itemId !== fileItem) out.push(`다른 품목 파일에 있음(${r.itemId})`);
  }
  if (Array.isArray(r.tempBands)) {
    if (!r.tempBands.every((b) => C.bands.includes(b)) || new Set(r.tempBands).size !== r.tempBands.length) out.push("tempBands 가 6구간 밖이거나 겹침");
  } else if ("tempBands" in r) out.push("tempBands 가 목록이 아님");
  for (const k of ["tempMinC", "tempMaxC"]) if (k in r && r[k] !== "open" && !Number.isFinite(r[k])) out.push(`${k} 가 숫자나 open 이 아님`);
  if ("tempBasis" in r && !C.tempBasis.includes(r.tempBasis)) out.push(`모르는 tempBasis ${r.tempBasis}`);
  if ("gender" in r && !C.genders.includes(r.gender)) out.push(`모르는 gender ${r.gender}`);
  for (const k of ["listPriceKrw", "listRank"]) if (k in r && !(Number.isInteger(r[k]) && r[k] > 0)) out.push(`${k} 가 양의 정수가 아님`);
  for (const k of ["onSaleKr", "listed"]) if (k in r && typeof r[k] !== "boolean") out.push(`${k} 가 true/false 가 아님`);
  if ("tags" in r && !(Array.isArray(r.tags) && r.tags.every((t) => typeof t === "string" && t) && new Set(r.tags).size === r.tags.length)) out.push("tags 가 겹치거나 글자가 아님");
  if ("officialUrl" in r && !isUrl(r.officialUrl)) out.push("officialUrl 이 https 가 아니거나 허용 목록 밖");
  if ("buyLinks" in r && !(Array.isArray(r.buyLinks) && r.buyLinks.every((l) => l?.label && isUrl(l.url) && typeof l.isOfficial === "boolean"))) out.push("buyLinks 에 허용 목록 밖 주소나 빈 칸이 있음");
  if ("photo" in r && r.photo !== `${C.photoPath}${r.id}.webp`) out.push("photo 주소가 상품 id 와 다름");
  if ("firstSeen" in r && !(DATE.test(r.firstSeen) && r.firstSeen <= today)) out.push("firstSeen 형식 오류 또는 미래");
  return out;
}

// ── 자체 시험 ─────────────────────────────────────────────────────
const base = {
  id: "mizuno-32ya6b00", brand: "Mizuno", model: "그래픽 쇼트 슬리브", nameKo: "미즈노 그래픽 쇼트 슬리브", itemId: "short_sleeve", part: "상체", gender: "m",
  tempBands: ["b16", "b10"], tempMinC: 10, tempMaxC: "open", tempBasis: "품목 구간", listPriceKrw: 59000, tags: ["반사"], photo: "/gear/photo/mizuno-32ya6b00.webp",
  buyLinks: [{ label: "미즈노 공식몰", url: "https://kor.mizuno.com/product/detail.html?product_no=1", isOfficial: true }], onSaleKr: true, firstSeen: "2026-12-24", listed: true, listRank: 3,
};
const SELFTEST = [
  ["통과: 칸이 다 있음", base, true],
  ["통과: 필수 칸만", { id: "a-1", brand: "A", model: "B", itemId: "short_sleeve", tempBands: ["b16"] }, true],
  ["거절: 모르는 칸", { ...base, src: "x" }, false],
  ["거절: 사진 원본 주소", { ...base, imageUrl: "https://kor.mizuno.com/a.jpg" }, false],
  ["거절: 필수 칸 없음", { ...base, tempBands: undefined }, false],
  ["거절: 빈 글자", { ...base, nameKo: "" }, false],
  ["거절: 빈 목록", { ...base, tags: [] }, false],
  ["거절: 품목 사전 밖", { ...base, itemId: "backpack" }, false],
  ["거절: 다른 품목 파일", { ...base, itemId: "shorts", part: "하체" }, false],
  ["거절: 부위가 다름", { ...base, part: "하체" }, false],
  ["거절: 모르는 구간", { ...base, tempBands: ["b20"] }, false],
  ["거절: 겹친 구간", { ...base, tempBands: ["b16", "b16"] }, false],
  ["거절: 온도가 글자", { ...base, tempMinC: "10" }, false],
  ["거절: 0원", { ...base, listPriceKrw: 0 }, false],
  ["거절: 겹친 태그", { ...base, tags: ["반사", "반사"] }, false],
  ["거절: http 판매처", { ...base, buyLinks: [{ label: "x", url: "http://kor.mizuno.com/a", isOfficial: true }] }, false],
  ["거절: 허용 밖 판매처", { ...base, buyLinks: [{ label: "x", url: "https://www.nike.com/a", isOfficial: true }] }, false],
  ["거절: 다른 상품 사진", { ...base, photo: "/gear/photo/other.webp" }, false],
  ["거절: 미래 날짜", { ...base, firstSeen: "2027-02-01" }, false],
];
{
  const strip = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
  const ctx = { items: new Map([["short_sleeve", "상체"], ["shorts", "하체"]]), fileItem: "short_sleeve", today: "2026-12-31" };
  const fails = SELFTEST.filter(([, e, want]) => (checkRow(strip(e), ctx).length === 0) !== want).map(([label]) => label);
  for (const [src, want] of [["https://ecimg.cafe24img.com/pg2062b97563073024/sauconykorea/a.jpg", true], ["https://ecimg.cafe24img.com/pg1/othershop/a.jpg", false], ["https://image.a-rt.com/a.jpg", false]])
    if (isPhotoSrc(src) !== want) fails.push(`사진 주소 ${src}`);
  if (fails.length) {
    console.error(`용품 파일 검사기 자체 시험 실패 ${fails.length}/${SELFTEST.length}건\n  ` + fails.join("\n  "));
    process.exit(1);
  }
}

// ── 실제 파일 ─────────────────────────────────────────────────────
const bad = [];
const G = read("gear.json");
const items = new Map((G.items ?? []).map((i) => [i.id, i.part]));
for (const i of G.items ?? []) if (!i.nameKo || !C.parts.includes(i.part) || typeof i.temp !== "boolean") bad.push(`gear.json 품목 ${i.id}: 이름·부위·온도 칸 오류`);
if (JSON.stringify((G.bands ?? []).map((b) => b.id)) !== JSON.stringify(C.bands)) bad.push("gear.json: 6구간이 계약과 다름");
if (!(G.bands ?? []).every((b) => b.label && b.seasons?.length)) bad.push("gear.json: 구간 이름이나 계절 이름표가 없음");
for (const [i, cells] of Object.entries(G.outfit ?? {}))
  for (const [b, level] of Object.entries(cells)) if (!items.has(i) || !C.bands.includes(b) || !C.levels.includes(level)) bad.push(`gear.json 옷차림 표 ${i}/${b}: 계약 밖`);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const photos = existsSync(path.join(DIR, "photos.json")) ? read("photos.json") : {};
const wanted = new Map([...items.keys()].flatMap((i) => Array.from({ length: G.files?.[i] ?? 0 }, (_, n) => [`${i}${n ? `-${n + 1}` : ""}.json`, i])));
const files = readdirSync(path.join(DIR, "products"));
for (const f of files) if (!wanted.has(f)) bad.push(`products/${f}: gear.json 의 files 에 없는 파일`);
for (const f of ["gear.json", "photos.json", ...files.map((x) => `products/${x}`)]) {
  const size = existsSync(path.join(DIR, f)) ? statSync(path.join(DIR, f)).size : 0;
  if (size > C.maxBytes) bad.push(`${f}: ${size.toLocaleString()}바이트 — ${C.maxBytes.toLocaleString()} 를 넘음`);
}
const seen = new Set();
const count = {};
for (const [f, fileItem] of wanted) {
  for (const r of read(`products/${f}`)) {
    for (const msg of checkRow(r, { items, fileItem, today })) bad.push(`${r?.id}: ${msg}`);
    if (seen.has(r?.id)) bad.push(`${r.id}: id 가 겹침`);
    seen.add(r?.id);
    if (r?.photo && !photos[r.id]) bad.push(`${r.id}: photo 칸은 있는데 photos.json 에 없음`);
    if (!r?.photo && photos[r?.id]) bad.push(`${r.id}: photos.json 에 있는데 photo 칸이 없음`);
    const c = (count[fileItem] ??= Object.fromEntries(["all", ...C.bands].map((k) => [k, 0])));
    c.all++;
    for (const b of r?.tempBands ?? []) c[b]++;
  }
}
for (const i of items.keys()) {
  const got = count[i] ?? Object.fromEntries(["all", ...C.bands].map((k) => [k, 0]));
  for (const k of Object.keys(got)) if (G.counts?.[i]?.[k] !== got[k]) bad.push(`gear.json counts ${i}/${k}: ${G.counts?.[i]?.[k]} 인데 실제 ${got[k]}`);
}
const PHOTO_DIR = path.join(ROOT, "public", C.photoPath);
const shots = new Set(existsSync(PHOTO_DIR) ? readdirSync(PHOTO_DIR) : []);
for (const [id, p] of Object.entries(photos)) {
  if (!seen.has(id)) bad.push(`photos.json ${id}: 없는 상품`);
  if (!shots.has(`${id}.webp`)) bad.push(`photos.json ${id}: 사진 파일 없음`);
  if (!(p.w > 0 && p.h > 0 && DATE.test(p.checkedAt) && isPhotoSrc(p.src))) bad.push(`photos.json ${id}: 크기·날짜·주소 오류`);
}
for (const f of shots) if (!photos[f.replace(/\.webp$/, "")]) bad.push(`public/gear/photo/${f}: photos.json 에 없는 파일`);
if (bad.length) {
  console.error(`용품 파일 오류 ${bad.length}건\n  ` + bad.slice(0, 20).join("\n  "));
  process.exit(1);
}
console.log(`용품 ${seen.size}개 · 사진 ${Object.keys(photos).length}장 — 자체 시험 ${SELFTEST.length}건 통과`);
