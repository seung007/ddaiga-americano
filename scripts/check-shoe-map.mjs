#!/usr/bin/env node
/**
 * Shoe Map 검사 (2026-12-24) — 거르기 · 영업 시간 붙이기 · 순서 · 호출 수 · 메뉴 · 저장 금지.
 * 카카오 응답은 여기 넣지 않는다(저장할 수 없다). 아래 가짜 응답의 이름·좌표·번호는 지어낸 시험용 값이다.
 * 예외 하나: 온 규칙의 이름 8개는 운영자가 화면에서 보고 검사에 넣으라고 적어 준 글자다(2026-12-24). 주소·좌표는 지어냈다.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url);
const C = await jiti.import(path.join(ROOT, "lib/shoe-map/core.ts"));
const { nearestStore, searchView } = await jiti.import(path.join(ROOT, "lib/shoe-map/search.ts"));
const { spread, pinSize } = await jiti.import(path.join(ROOT, "lib/shoe-map/spread.ts"));
const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
const data = JSON.parse(read("lib/shoe-map/stores.json"));

const fails = [];
const eq = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${what}: ${JSON.stringify(got)} (기대 ${JSON.stringify(want)})`); };
const ok = (what, v) => { if (!v) fails.push(what); };

// ── 자료 파일 ──
const NAME_IDS = new Set(C.NAMES.map((n) => n.id));
for (const r of data.stores) {
  const at = `stores.json n=${r.n} ${r.name}`;
  ok(`${at}: brand 「${r.brand}」가 이름 목록에 없음`, NAME_IDS.has(C.rowBrand(r.brand)));
  ok(`${at}: 서울 주소가 아님`, /^서울특별시 /.test(r.address));
  if (r.lat != null) ok(`${at}: 좌표가 서울 밖`, C.inSeoul(r, null));
  if (r.hours) ok(`${at}: 영업 시간에 기준 날짜나 출처가 없음`, /^\d{4}-\d{2}-\d{2}$/.test(r.hoursAsOf ?? "") && !!r.hoursSource);
  for (const k of ["place_url", "place_name", "category_name", "road_address_name", "address_name"]) ok(`${at}: 카카오 응답 칸 ${k} 이 들어 있음`, !(k in r));
}
eq("이름 개수", [C.NAMES.length, NAME_IDS.size], [27, 27]);
const rows = C.slimRows(data.stores);
const saved = C.savedStores(rows);
eq("예비 목록 수 = 좌표가 있는 줄", saved.length, data.stores.filter((r) => r.lat != null).length);
// 이름은 「브랜드 지점」 꼴 — 브랜드만 있는 이름은 매장이 하나뿐인 곳만, 한 브랜드 안에서 같은 이름은 없어야 한다
const perBrand = (b) => rows.filter((r) => r.brand === b).length;
for (const r of rows) {
  ok(`이름 「${r.name}」이 브랜드로 시작하지 않음`, r.name === r.brand || r.name.startsWith(`${r.brand} `));
  ok(`이름 「${r.name}」에 지점이 없음`, r.name !== r.brand || perBrand(r.brand) === 1);
  ok(`이름 「${r.name}」에 등록용 약자나 메모가 남음`, !/BCC|BCS|OCC|OCS|ISC|\/|코리아|등록/.test(r.name));
  ok(`이름 「${r.name}」이 두 번 나옴`, rows.filter((x) => x.name === r.name).length === 1);
}

// ── 겹친 핀 ──
const crowd = (name, pts, W, H, blocked = []) => {
  const size = pinSize(pts.length), out = spread(pts, size, W, H, blocked);
  let hit = 0;
  for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y) < size) hit++;
  eq(`${name}: 겹친 핀`, hit, 0);
  ok(`${name}: 화면 밖으로 잘린 번호`, out.every((p) => p.x >= size / 2 && p.y >= size / 2 && p.x <= W - size / 2 && p.y <= H - size / 2));
  ok(`${name}: 확대 단추나 로고를 가림`, out.every((p) => !blocked.some((b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h)));
  return out;
};
const same = Array.from({ length: 9 }, () => ({ x: 200, y: 240 }));
const nine = crowd("한 건물에 9곳", same, 390, 490);
eq("한 건물: 1번은 제자리", nine[0], { x: 200, y: 240 });
ok("한 건물: 나머지는 가까이", nine.every((p) => Math.hypot(p.x - 200, p.y - 240) < 70));
eq("떨어진 핀은 움직이지 않음", spread([{ x: 100, y: 100 }, { x: 140, y: 100 }], 26, 390, 490), [{ x: 100, y: 100 }, { x: 140, y: 100 }]);
// 저장한 매장을 가장 멀리 본 배율로 — 확대 단추와 로고 자리를 피하고, 제자리에서 너무 밀리지 않아야 한다
for (const [name, W, H] of [["휴대폰", 390, 490], ["넓은 화면", 984, 528]]) {
  const mpp = 32, m = 111_195, k = Math.cos((37.55 * Math.PI) / 180);
  const pts = saved
    .map((s) => ({ x: W / 2 + ((s.lng - 126.978) * m * k) / mpp, y: H / 2 - ((s.lat - 37.5665) * m) / mpp }))
    .filter((p) => p.x > 0 && p.y > 0 && p.x < W && p.y < H)
    .sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
  const out = crowd(`가장 먼 배율 ${name}`, pts, W, H, [{ x: W - 44, y: 10, w: 34, h: 66 }, { x: 0, y: H - 26, w: 90, h: 26 }]);
  const moved = out.map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y)).sort((a, b) => a - b);
  ok(`가장 먼 배율 ${name}: 핀이 너무 밀림(${Math.round(moved[moved.length >> 1])}px)`, pts.length > 40 && moved[moved.length >> 1] < 45);
}

// ── 거르기 ──
const P = (place_name, category_name = "가정,생활 > 패션 > 신발", road = "서울 중구 시험로 1", over = {}) => ({
  id: place_name + road, place_name, category_name, phone: "", address_name: "서울 중구 시험동 1", road_address_name: road, x: "126.978", y: "37.5665", place_url: "http://place.map.kakao.com/1", ...over,
});
const ON_SHOP = "스포츠,레저 > 스포츠용품";
const keep = (id, ...a) => C.keepPlace(C.nameOf(id), P(...a));
for (const [id, n, c] of [
  ["나이키", "나이키 시험점"], ["나이키", "NIKE 시험"], ["ABC마트", "ABC마트 시험점"], ["ABC마트", "ABC 마트 시험점"], ["무신사 킥스", "무신사킥스 시험"],
  ["온", "온러닝 시험점"], ["온", "On 스토어 시험"], ["온", "온스토어 한남", ON_SHOP], ["온", "온스토어 롯데월드몰", ON_SHOP], ["온", "온 스토어 더현대 서울", ON_SHOP], ["온", "온스토어 도산", ON_SHOP], ["SOW", "SOW 시험점"], ["브룩스", "브룩스 시험점"], ["호카", "호카 시험점"],
  ["온유어마크", "온유어마크 시험점", "음식점 > 카페"], ["아디다스", "아디다스 시험점"],
]) ok(`보여야 함: ${id} ← ${n}`, keep(id, n, c));
for (const [id, n, c, road] of [
  ["나이키", "나이키골프 시험점"], ["나이키", "나이키 키즈 시험점"], ["나이키", "나이키 물류창고"], ["나이키", "시험 신발 가게"], ["나이키", "나이키 시험점", undefined, "경기 성남시 분당구 시험로 1"],
  ["아디다스", "아디다스 오리지널스 시험점"], ["아디다스", "아디다스오리지널 시험점"], ["아식스", "오니츠카타이거 아식스 시험점"], ["아식스", "아식스 스윔 시험점"], ["푸마", "라푸마 시험점"], ["푸마", "푸마 세탁"],
  ["브룩스", "브룩스브라더스 시험점"], ["브룩스", "브룩스피자"], ["브룩스", "브룩스 시험", "음식점 > 카페"], ["호카", "호카상점"], ["써코니", "소코니"], ["살로몬", "살로몬 스키대여"],
  ["온", "온유어마크 시험점"], ["온", "온 유어 마크"], ["온", "온누리약국", "의료,건강 > 약국"], ["온", "온 카페", "음식점 > 카페"], ["온", "온천 신발"], ["온", "온 옷가게", "가정,생활 > 패션 > 의류판매"],
  // 분류까지 맞아도 이름에서 걸러야 한다
  ...["온더리스트", "온더스팟OTS", "온앤더뷰티", "온더타임라인"].flatMap((n) => [["온", n], ["온", n, ON_SHOP], ["온", n, "가정,생활 > 패션 > 의류판매"]]),
  ["SOW", "Sowon 신발"], ["SOW", "SOW 카페", "음식점 > 카페"], ["폴더", "폴더 사진관", "서비스,산업 > 사진"], ["나이키", "나이키코리아", "서비스,산업 > 제조업"],
]) ok(`빠져야 함: ${id} ← ${n} (${c ?? "신발"})`, !keep(id, n, c, road));

// ── 주소 · 영업 시간 ──
eq("도로명 열쇠", ["서울 강남구 시험대로 401", "서울특별시 강남구 시험대로 401 7층", "서울 송파구 시험로34길 67-1", "서울 강남구 시험대로 지하 396", "서울 종로구 시험동 4", "서울 강남구 시험대로12길 3"].map(C.roadKey),
  ["강남구 시험대로 401", "강남구 시험대로 401", "송파구 시험로34길 67-1", "강남구 시험대로 지하396", null, "강남구 시험대로12길 3"]);
eq("영업 시간 글", [C.hoursText({ hours: "10:30~20:00", hoursAsOf: "2026-03-27" }), C.hoursText({ hours: "10:30-20:00" }), C.hoursText({})], ["10:30~20:00 (2026년 3월 기준)", "10:30~20:00", undefined]);
const store = (o = {}) => C.toStore(C.nameOf(o.brand ?? "나이키"), P(o.name ?? "나이키 시험점", undefined, o.road ?? "서울 중구 시험로 1", { id: o.id ?? "a", ...o.over }));
const row = (o = {}) => ({ n: 1, brand: "나이키", name: "x", address: "서울특별시 중구 시험로 1", hours: "10:00~20:00", hoursAsOf: "2026-03-01", closed: "명절", phone: "02-000-0000", ...o });
const near = { lat: 37.5665, lng: 126.978 }, far = { lat: 37.5675, lng: 126.978 }; // 약 111m
const h = (s, r) => C.attachHours(s, r).map((x) => x.hours ?? null);
eq("주소가 같으면 붙는다", h([store()], [row()]), ["10:00~20:00 (2026년 3월 기준)"]);
eq("75m 안이면 붙는다", h([store()], [row(near)]), ["10:00~20:00 (2026년 3월 기준)"]);
eq("75m 밖이면 안 붙는다", h([store()], [row(far)]), [null]);
eq("브랜드가 다르면 안 붙는다", h([store()], [row({ brand: "푸마" })]), [null]);
eq("건물번호가 다르면 안 붙는다", h([store()], [row({ address: "서울특별시 중구 시험로 12" })]), [null]);
eq("파일에 후보가 둘이면 안 붙는다", h([store()], [row(), row({ n: 2 })]), [null]);
eq("카카오에 같은 매장 후보가 둘이면 안 붙는다", h([store(), store({ id: "b" })], [row()]), [null, null]);
eq("오리지널스 줄의 시간은 안 붙는다", h([store()], [row({ skipHours: true })]), [null]);
ok("오리지널스 줄에 표시가 없음", rows.filter((r) => /오리지널/.test(r.name)).length > 0 && rows.filter((r) => /오리지널/.test(r.name)).every((r) => r.skipHours));
eq("전화는 카카오 값이 먼저", C.attachHours([store({ over: { phone: "02-111-1111" } })], [row()])[0].phone, "02-111-1111");
eq("카카오맵 주소", [C.placeUrl(store()), C.placeUrl({ ...store(), placeUrl: undefined, name: "가,나" })], ["https://place.map.kakao.com/1", `https://map.kakao.com/link/map/${encodeURIComponent("가 나")},37.5665,126.978`]);

// ── 순서 · 쪽 ──
const box = { south: 37.5, north: 37.6, west: 126.9, east: 127.1 };
const at = (key, lat) => ({ key, brand: "나이키", name: key, address: "", lat, lng: 126.978 });
eq("가까운 순, 화면 밖은 뺌", C.listNear([at("멀다", 37.59), at("밖", 37.7), at("가깝다", 37.567)], box, near).map((s) => s.key), ["가깝다", "멀다"]);
eq("쪽", [C.pageCount(0), C.pageCount(10), C.pageCount(11), C.pageOf(9), C.pageOf(10), C.pageWindow(1, 3), C.pageWindow(6, 9), C.pageWindow(9, 9)], [1, 1, 2, 1, 2, [1, 2, 3], [4, 5, 6, 7, 8], [5, 6, 7, 8, 9]]);
eq("거리 글", [C.distanceText(4), C.distanceText(324), C.distanceText(994), C.distanceText(996), C.distanceText(1249)], ["10m", "320m", "990m", "1.0km", "1.2km"]);

// ── 호출 수 ──
const view = (lat, radius) => ({ center: { lat, lng: 126.978 }, radius, bounds: box });
const fake = (perTerm, fail = () => false) => {
  const log = [];
  const fn = async (term, center, radius, page) => {
    log.push(term);
    if (fail(term, log.length)) return { ok: false };
    const all = Array.from({ length: perTerm }, (_, i) => P(`${term} ${i}`, undefined, undefined, { id: `${term}${i}`, y: String(center.lat + (i / perTerm) * (radius / 111_195)) }));
    return { ok: true, places: all.slice((page - 1) * 15, page * 15), hasNext: page * 15 < Math.min(45, perTerm) || (page === 3 && perTerm > 45) };
  };
  return Object.assign(fn, { log });
};
{
  const cache = new Map(), f = fake(3);
  const terms = C.NAMES.reduce((n, x) => n + x.terms.length, 0);
  const a = await searchView(C.NAMES, view(37.5665, 3000), rows, cache, f);
  eq("전체는 검색어마다 한 번", [a.calls, terms, a.failed, a.limited], [27, 27, "none", false]);
  eq("조금 옮기면 다시 부르지 않음", (await searchView(C.NAMES, view(37.5695, 3000), rows, cache, f)).calls, 0);
  eq("확대하면 다시 부르지 않음", (await searchView(C.NAMES, view(37.5665, 1000), rows, cache, f)).calls, 0);
  eq("브랜드 하나로 좁히면 다시 부르지 않음", (await searchView([C.nameOf("나이키")], view(37.5665, 3000), rows, cache, f)).calls, 0);
  eq("멀리 옮기면 다시 부름", (await searchView([C.nameOf("나이키")], view(37.62, 3000), rows, cache, f)).calls, 1);
  eq("돌아오면 다시 부르지 않음", (await searchView([C.nameOf("나이키")], view(37.5665, 3000), rows, cache, f)).calls, 0);
}
{
  const cache = new Map(), f = fake(60), one = [C.nameOf("나이키")];
  const a = await searchView(one, view(37.5665, 3000), rows, cache, f);
  eq("45곳 한도에 걸리면 알림", [a.calls, a.limited, a.stores.length], [3, true, 45]);
  eq("한도에 걸려도 조금 옮긴 것은 다시 부르지 않음", (await searchView(one, view(37.5695, 3000), rows, cache, f)).calls, 0);
  ok("한도에 걸린 뒤 확대하면 다시 불러야 함", (await searchView(one, view(37.5665, 2800), rows, cache, f)).calls > 0);
}
{
  const f = fake(3, () => true);
  const a = await searchView(C.NAMES, view(37.5665, 3000), rows, new Map(), f);
  ok(`전부 실패하면 나머지를 부르지 않아야 함(부른 수 ${a.calls})`, a.failed === "all" && a.calls <= 9);
  const b = await searchView(C.NAMES, view(37.5665, 3000), rows, new Map(), fake(3, (t) => t === "푸마"));
  eq("하나만 실패", [b.failed, b.stores.some((s) => s.brand === "나이키")], ["some", true]);
}

// ── 브랜드가 지도에 없을 때 가장 가까운 곳 ──
{
  const on = C.nameOf("온"), M = 111_195, mid = C.SEOUL;
  const town = (list) => {
    const log = [];
    const all = list.map(([name, lat, cat = ON_SHOP]) => P(name, cat, undefined, { id: name, y: String(lat) }));
    const fn = async (term, c, radius, page) => {
      log.push(`${term} ${radius} ${page}`);
      const d = (p) => Math.abs(Number(p.y) - c.lat) * M;
      const hit = all.filter((p) => d(p) <= radius).sort((a, b) => d(a) - d(b)).slice(0, 45);
      return { ok: true, places: hit.slice((page - 1) * 15, page * 15), hasNext: page * 15 < hit.length };
    };
    return Object.assign(fn, { log });
  };
  const at = (lat) => ({ lat, lng: mid.lng });
  const cache = new Map(), f = town([["온더리스트", mid.lat + 0.01, "가정,생활 > 패션 > 의류판매"], ["온스토어 가", mid.lat - 0.035], ["온스토어 나", mid.lat - 0.06]]);
  await searchView([on], view(mid.lat, 3000), rows, cache, f);
  const a = await nearestStore(on, mid, cache, f);
  eq("가장 가까운 한 곳(섞인 가게는 건너뜀)", [a.store?.name, Math.round(a.distance / 100), a.calls, a.failed], ["온스토어 가", 39, 1, false]);
  eq("이어서 옮겨도 다시 부르지 않음", (await nearestStore(on, at(mid.lat + 0.03), cache, f)).calls, 0);
  eq("그 매장으로 가도 다시 부르지 않음", (await searchView([on], view(mid.lat - 0.035, 1500), rows, cache, f)).calls, 0);
  const b = await nearestStore(on, at(mid.lat + 0.13), new Map(), town([["온스토어 끝", mid.lat - 0.12]]));
  eq("서울 끝에서는 서울 가운데로 한 번 더", [b.store?.name, b.calls], ["온스토어 끝", 2]);
  const none = new Map(), g = town([["온더리스트", mid.lat]]);
  const c = await nearestStore(on, at(mid.lat + 0.05), none, g);
  eq("넓게 찾아도 없음", [c.store, c.calls, c.failed], [null, 2, false]);
  eq("없다는 것을 안 뒤에는 부르지 않음", (await nearestStore(on, at(mid.lat - 0.05), none, g)).calls, 0);
  const d = await nearestStore(on, mid, new Map(), async () => ({ ok: false }));
  eq("실패는 없음과 다르게", [d.store, d.failed, d.calls], [null, true, 1]);
}

// ── 내 위치 ──
eq("서울인지: 동 이름이 먼저, 없으면 네모", [
  C.inSeoul({ lat: 37.51, lng: 127.1 }, { city: "서울특별시", name: "" }), C.inSeoul({ lat: 37.594, lng: 127.13 }, { city: "경기도", name: "" }),
  C.inSeoul({ lat: 37.2, lng: 127.1 }, null), C.inSeoul({ lat: 37.51, lng: 127.1 }, null),
], [true, false, false, true]);
ok("내 위치는 높은 정확도로, 예전 위치를 다시 쓰지 않음", /enableHighAccuracy: true, timeout: [\d_]+, maximumAge: 0 /.test(read("components/shoe-map/ShoeMap.tsx")));

// ── 저장 금지 — 카카오 응답이 지나가는 파일에 저장·전송 코드가 없는지 ──
const files = [...readdirSync(path.join(ROOT, "lib/shoe-map")).filter((f) => f.endsWith(".ts")).map((f) => `lib/shoe-map/${f}`), ...readdirSync(path.join(ROOT, "components/shoe-map")).map((f) => `components/shoe-map/${f}`), "app/shoe-map/page.tsx"];
for (const f of files) {
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "");
  const hit = src.match(/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\(|sendBeacon|XMLHttpRequest|supabase|console\.|dataLayer|\bgtag\(|\bcaches\b/i);
  if (hit) fails.push(`${f}: 저장하거나 보내는 코드 「${hit[0]}」 — 카카오 응답은 화면 메모리에만 둔다`);
  for (const m of src.matchAll(/gtagEvent\(([\s\S]*?)\);/g)) if (!/^"shoe_map_search", \{ brand: [\w.]+, count: [\w.]+ \}$/.test(m[1].trim())) fails.push(`${f}: 분석 이벤트에는 고른 브랜드와 결과 수만 — ${m[1]}`);
  // GA4 는 바깥 주소로 가는 a 링크의 주소를 자동으로 모은다(향상된 측정). 그 주소에 매장 이름·좌표·장소 ID 가 들어 있다
  if (/<a\b/.test(src.replace(/<a href="https:\/\/www\.openstreetmap\.org\/copyright">/, ""))) fails.push(`${f}: a 링크 대신 button + window.open — GA4 가 바깥 링크 주소를 모은다`);
}

// ── 메뉴 여섯 개 — 머리글과 휴대폰이 같은 순서인지 ──
const menu = (f, v) => [...(read(f).match(new RegExp(`const ${v}:[^=]*= \\[([\\s\\S]*?)\\n\\];`))?.[1] ?? "").matchAll(/^\s*\["(\/[a-z-]+)", "([^"]+)"\]/gm)].map((m) => `${m[1]} ${m[2]}`);
const want = ["/shoes 러닝화", "/races 대회", "/injury 가이드", "/community 커뮤니티", "/courses 코스", "/shoe-map Shoe Map"];
eq("머리글 메뉴", menu("components/SiteHeader.tsx", "NAV"), want);
eq("휴대폰 메뉴", menu("components/MobileNav.tsx", "LINKS"), want);

if (fails.length) {
  console.log(`실패 ${fails.length}건\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`통과 — 매장 ${data.stores.length}줄 · 예비 목록 ${saved.length}곳 · 이름 ${C.NAMES.length}개`);
