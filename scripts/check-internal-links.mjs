#!/usr/bin/env node
/**
 * 내부 링크 검사 — "이 페이지로 들어오는 링크가 있나"
 *
 * 왜 만들었나 (2026-09-06)
 * ───────────────────────
 * Search Console 실측: **색인 11 / 미색인 33**, 미색인 사유가 100%
 * "발견됨 — 현재 색인이 생성되지 않음"이다. `/courses` 를 직접 검사하니
 * **"참조 페이지: 감지된 페이지 없음"** 이라고 나왔다.
 *
 * 이건 기술적 차단이 아니다. robots.txt 도 sitemap 도 멀쩡하다.
 * 구글이 URL 을 **알고는 있는데 크롤할 가치를 못 느낀 것**이고, 그 판단의
 * 가장 큰 입력이 **사이트 안에서 그 페이지를 아무도 가리키지 않는다**는 사실이다.
 * sitemap 에 적는 것은 "존재한다"는 신고일 뿐 "중요하다"는 근거가 아니다.
 *
 * 그래서 sitemap 이 아니라 **링크**를 센다.
 *
 * 무엇을 실패로 보나
 * ─────────────────
 * ① 인바운드 0 (고아) — 헤더·푸터를 빼고 아무도 안 가리키는 페이지. **실패.**
 * ② sitemap 에 있는데 라우트가 없다 / 라우트가 있는데 sitemap 에 없다. **실패.**
 * ③ 존재하지 않는 경로로 거는 내부 링크(오타). **실패.**
 *
 * 헤더·푸터 링크는 왜 빼고 세나
 * ──────────────────────────
 * 전역 네비게이션은 **모든 페이지에 똑같이** 달린다. 그래서 페이지 사이의
 * 중요도 차이를 만들지 못하고, 검색엔진도 보일러플레이트로 깎아서 본다.
 * 여기서 알고 싶은 건 "본문에서 이 페이지를 가리키는가"다.
 * (그렇다고 헤더가 무의미하다는 뜻은 아니다 — 오늘 5개 페이지에 헤더가
 *  아예 없어서 나가는 링크가 0이었고, 그건 그것대로 고쳤다.)
 *
 * 한계 — 정적 분석이다
 * ──────────────────
 * 문자열로 적힌 경로와, 아래 DYNAMIC 에 등록한 템플릿만 본다.
 * 런타임에 조립되는 링크는 놓친다. **놓치는 쪽으로 틀리지, 있다고 지어내지는 않는다.**
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { stripComments } from "./lib/strip-comments.mjs";
import { join, relative } from "node:path";

const ROOT = process.cwd();

/**
 * 전역 네비게이션 — 여기 링크는 인바운드로 세지 않는다.
 * 2026-12-24: 휴대폰 메뉴(MobileNav)가 빠져 있어, 메뉴에만 있는 새 페이지(/shoe-map)가 본문 링크 없이 통과했다. 넣었다.
 */
const CHROME = ["components/SiteHeader.tsx", "components/SiteFooter.tsx", "components/MobileNav.tsx"];

/**
 * **일부러 연결하지 않은 라우트.** 이유를 반드시 적는다.
 *
 * 이 검사는 원래 "고아 페이지"와 "사이트맵 누락"을 실패로 잡는다. 옳은 규칙이다.
 * 다만 **의도적으로 발견 경로를 안 만드는 경우**가 있다 — 그때 검사를 통째로 끄면
 * 진짜 고아까지 놓치므로, 여기에 **한 줄씩 이유와 함께** 적는다.
 *
 * ⚠️ 이유 없이 추가하지 마라. 이 목록이 길어지면 검사가 의미를 잃는다.
 * 해제할 조건도 같이 적는다 — 안 적으면 영영 남는다.
 */
const INTENTIONALLY_UNLINKED = {
  // 2026-12-24: 커뮤니티 운영자 화면. 방문자에게 보일 이유가 없어 링크도 sitemap 도 두지 않는다(noindex, 암호로 막음).
  // 운영자용 메뉴가 생겨 거기서 링크하면 이 줄을 지운다.
  "/community/manage": "운영자만 주소로 들어가는 화면",
  // 2026-09-12: `/tier-list` 를 여기 넣었다가 **같은 날 뺐다.**
  // 내가 9/20 판정을 지키려고 혼자 보류했는데, 사용자는 "다 가져오자"고 했고
  // 나는 그 지시를 내 판단으로 덮었다. 오염은 §4-4 에 기록하고 페이지는 연결한다.
  // 판정을 지키는 방법은 페이지를 숨기는 게 아니라 **무엇이 바뀌었는지 적는 것**이다.
};

/**
 * 동적 라우트를 실제 경로로 펴는 규칙.
 * 지금은 /compare/[slug] 하나뿐이다. 늘어나면 여기에 추가한다.
 */
const DYNAMIC = [
  {
    route: "/compare/[slug]",
    // 사전 렌더링 대상 = lib/compares.ts 의 COMPARE_SLUGS
    expand: () => {
      const src = readFileSync(join(ROOT, "lib/compares.ts"), "utf8");
      return [...src.matchAll(/"([a-z0-9-]+-vs-[a-z0-9-]+)"/g)].map((m) => `/compare/${m[1]}`);
    },
    // 소스에서 이 형태를 보면 "compare 전체를 가리킨다"고 본다.
    templates: [/\/compare\/\$\{/],
  },
  // 2026-09-16: 대회 상세 — races.json 의 id 전부
  {
    route: "/races/[id]",
    expand: () =>
      JSON.parse(readFileSync(join(ROOT, "lib/races.json"), "utf8")).map((r) => `/races/${r.id}`),
    templates: [/\/races\/\$\{/],
  },
  // 2026-09-16: 러닝화 상세 — data.ts 의 id 전부
  {
    route: "/shoes/[id]",
    expand: () => {
      const src = readFileSync(join(ROOT, "lib/shoes/data.ts"), "utf8");
      return [...src.matchAll(/^\s{4}id: "([a-z0-9-]+)"/gm)].map((m) => `/shoes/${m[1]}`);
    },
    templates: [/\/shoes\/\$\{/],
  },
  // 2026-09-23: 커뮤니티 공지 상세 — **DB 에서 생기는 주소라 펼칠 정적 경로가 없다.**
  // noindex 이고 sitemap 대상도 아니다(app/community/[id]/page.tsx). 그래서 빈 목록으로 펴서
  // 고아·sitemap 검사에서 빠지게 한다. 정적 경로를 만들게 되면 여기를 고친다.
  {
    route: "/community/[id]",
    expand: () => [],
    templates: [/\/community\/\$\{/],
  },
  // 2026-12-26: 용품 부위·품목 목록 — gear.json 의 품목(상품이 있는 것)과 lib/gear/data.ts 의 부위 주소
  {
    route: "/gear/[slug]",
    expand: () => {
      const g = JSON.parse(readFileSync(join(ROOT, "lib/gear/gear.json"), "utf8"));
      const parts = readFileSync(join(ROOT, "lib/gear/data.ts"), "utf8").match(/PART_SLUG[^{]*\{([^}]*)\}/)[1];
      return [
        ...[...parts.matchAll(/: "([a-z-]+)"/g)].map((m) => `/gear/${m[1]}`),
        ...g.items.filter((i) => g.counts[i.id].all).map((i) => `/gear/${i.id.replaceAll("_", "-")}`),
      ];
    },
    templates: [/\/gear\/\$\{/, /itemPath\(/],
  },
  // 2026-12-26: 용품 상세 — noindex, sitemap 에 넣지 않고 요청이 올 때 만든다(운영자 기본값). 그래서 빈 목록으로 편다
  {
    route: "/gear/[slug]/[id]",
    expand: () => [],
    templates: [/itemPath\([^)]*\)\}\/\$\{/],
  },
  // 2026-10-13: 가이드 주제 페이지 — 한 주제가 lib/guide/listRules.ts 의 TOPIC_INLINE_MAX 를 넘을 때만 생긴다(지금 0개).
  // 이 검사는 .mjs 라 TS 규칙을 못 읽으므로 빈 목록으로 편다. 생기는 페이지는 허브의 「모두 보기」 링크와
  // sitemap.ts 가 **같은 함수(topicsWithPage)** 로 만든다 — 링크·사이트맵·페이지가 따로 놀 수 없다.
  // 2026-11-07: 내용 파일 가이드(lib/guide/content/<slug>.json → app/injury/[slug]). 파일 이름이 곧 주소다.
  //   들어오는 링크는 원장 lib/guide/articles.ts 의 href 문자열(허브·목록)이 센다. 글 안 링크는 check-content.mjs 가 본다.
  {
    route: "/injury/[slug]",
    expand: () => (existsSync(join(ROOT, "lib/guide/content")) ? readdirSync(join(ROOT, "lib/guide/content")) : []).filter((n) => n.endsWith(".json")).map((n) => `/injury/${n.slice(0, -5)}`),
    templates: [],
  },
  {
    route: "/injury/topic/[slug]",
    expand: () => [],
    templates: [/\/injury\/topic\/\$\{/],
  },
];

// ── 파일 수집 ───────────────────────────────────────────────
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

// ── 라우트 목록 ─────────────────────────────────────────────
const routes = new Set();
for (const f of walk(join(ROOT, "app"))) {
  if (!f.endsWith("page.tsx")) continue;
  const r = "/" + relative(join(ROOT, "app"), f).replace(/\\/g, "/").replace(/\/?page\.tsx$/, "");
  routes.add(r === "/" ? "/" : r.replace(/\/$/, ""));
}

// 동적 라우트는 펼친 실제 경로로 바꾼다
const dynamicRoutes = new Map(); // 실제경로 -> 원본 라우트
for (const d of DYNAMIC) {
  if (!routes.delete(d.route)) continue;
  for (const real of d.expand()) {
    routes.add(real);
    dynamicRoutes.set(real, d.route);
  }
}

// ── 링크 수집 ───────────────────────────────────────────────
const inbound = new Map([...routes].map((r) => [r, []]));
const broken = [];

const files = [...walk(join(ROOT, "app")), ...walk(join(ROOT, "components")), ...walk(join(ROOT, "lib"))];

for (const f of files) {
  const rel = relative(ROOT, f).replace(/\\/g, "/");
  if (CHROME.includes(rel)) continue;
  /**
   * **주석을 지우고 링크를 모은다.** (2026-09-08)
   *
   * `lib/brands.ts` 의 설명 주석에 백틱으로 적은 `/compare/[slug]` 를
   * 이 검사가 "없는 경로로 거는 링크"로 신고했다. 코드가 아니라 문장이다.
   * `check-cdn.mjs` 가 이미 같은 오탐을 맞았고 같은 처방을 썼다 —
   * 그래서 함수를 `scripts/lib/strip-comments.mjs` 로 뺐다.
   */
  const src = stripComments(readFileSync(f, "utf8"));
  const self = rel.startsWith("app/") ? "/" + rel.slice(4).replace(/\/?page\.tsx$/, "") : null;

  // 1) 문자열로 적힌 경로: href="/injury/knee-pain", href={"/tools"}, { href: "/tools/pace" }
  for (const m of src.matchAll(/["'`](\/[a-z0-9\-/[\]]*)["'`]/gi)) {
    let p = m[1].replace(/\/$/, "") || "/";
    if (p.startsWith("/api") || p.startsWith("/_")) continue;
    if (/\.(png|jpg|svg|ico|xml|txt|webp)$/i.test(p)) continue;
    if (p === self) continue; // 자기 자신은 안 센다
    if (routes.has(p)) inbound.get(p).push(rel);
    else if (/^\/(injury|tools|compare|community|courses|shoe-finder|login|privacy|terms)\b/.test(p))
      broken.push({ from: rel, to: p });
  }

  // 2) 템플릿 링크: href={`/compare/${slug}`} → 그 라우트 전체를 가리킨다고 본다
  for (const d of DYNAMIC) {
    if (!d.templates.some((re) => re.test(src))) continue;
    for (const [real, orig] of dynamicRoutes) {
      if (orig === d.route && real !== self) inbound.get(real).push(rel + " (템플릿)");
    }
  }
}

// ── sitemap 대조 ────────────────────────────────────────────
// sitemap.ts 는 URL 을 `${BASE_URL}/경로` 템플릿으로 만든다. 따옴표만 봐서는 안 잡힌다.
const sitemapSrc = readFileSync(join(ROOT, "app/sitemap.ts"), "utf8");
const sitemapPaths = new Set(
  [...sitemapSrc.matchAll(/\$\{BASE_URL\}(\/[a-z0-9\-/]*)/gi)].map((m) => m[1].replace(/\/$/, "") || "/")
);
// `${BASE_URL}/injury/${slug}` 처럼 목록을 map 하는 자리는 접두어 전체를 덮는 것으로 본다.
const sitemapPrefixes = [...sitemapSrc.matchAll(/\$\{BASE_URL\}(\/[a-z0-9-]+)\/\$\{/gi)].map((m) => m[1]);
const notInSitemap = [...routes].filter((r) => {
  if (r === "/login") return false; // 로그인은 색인 대상이 아니다
  if (sitemapPaths.has(r)) return false;
  return !sitemapPrefixes.some((p) => r.startsWith(p + "/"));
});

// ── 보고 ────────────────────────────────────────────────────
/**
 * 일부러 안 연결한 라우트는 실패에서 빼되 **화면에서 지우지 않는다.**
 * 아래에서 이유와 함께 따로 찍는다 — 안 보이면 해제를 잊는다.
 */
/**
 * ⚠️ 2026-09-12 — **면제가 낡아서 검사가 거짓말을 했다.**
 *
 * `/tier-list` 를 면제해 두고, 같은 날 다른 페이지에서 그 링크를 걸었다.
 * 그런데 검사는 여전히 "일부러 연결 안 한 라우트"라고 찍었다 —
 * 면제 목록에 있으면 **인바운드를 아예 안 봤기 때문**이다.
 *
 * 면제는 "지금 연결이 없다"는 상태에 붙은 것인데, 상태가 바뀌어도
 * 딱지가 그대로 남았다. **조용히 틀린 상태** — 이 저장소의 단골 실패다.
 *
 * 그래서 **면제도 검사한다.** 링크가 실제로 생겼으면 면제를 지우라고 실패시킨다.
 */
const excused = Object.keys(INTENTIONALLY_UNLINKED).filter((r) => routes.has(r));
const staleExcuses = excused.filter((r) => (inbound.get(r) ?? []).length > 0);
/**
 * 지난 대회 페이지 — `lib/races.past.json` 으로 옮겨진 대회. (2026-10-04)
 * 목록·sitemap 은 다가오는 대회만 싣는 게 설계(`upcomingRaces()`)라 링크가 끊기는 게 정상이다.
 * 페이지는 남긴다(「다녀왔어요」 반응, 이미 색인된 주소). 손으로 면제 목록에 적지 않아도 되게 데이터에서 읽는다.
 */
let PAST_RACE_PAGES = new Set();
try {
  PAST_RACE_PAGES = new Set(
    JSON.parse(readFileSync(join(ROOT, "lib/races.past.json"), "utf8")).map((r) => `/races/${r.id}`)
  );
} catch {
  /* 보관 파일이 없으면 지난 대회도 없다 */
}
const isExcused = (r) =>
  (Object.hasOwn(INTENTIONALLY_UNLINKED, r) && !staleExcuses.includes(r)) || PAST_RACE_PAGES.has(r);

const orphans = [...inbound]
  .filter(([k, v]) => v.length === 0 && !isExcused(k))
  .map(([k]) => k);
const thin = [...inbound].filter(([, v]) => v.length === 1).map(([k, v]) => `${k}  ← ${v[0]}`);

const bold = (s) => `\x1b[1m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

console.log(bold(`\n내부 링크 — 라우트 ${routes.size}개 (헤더·푸터 제외하고 셈)\n`));

if (orphans.length) {
  console.log(red(`고아 ${orphans.length}개 — 본문에서 아무도 안 가리킵니다`));
  for (const o of orphans) console.log(`  ✗ ${o}`);
  console.log(dim("  구글이 '발견됨 — 색인 생성 안 됨'으로 두는 페이지가 여기서 나옵니다.\n"));
}
if (broken.length) {
  console.log(red(`없는 경로로 거는 링크 ${broken.length}개`));
  for (const b of broken) console.log(`  ✗ ${b.to}  (${b.from})`);
  console.log();
}
const notInSitemapReal = notInSitemap.filter((p) => !isExcused(p));
if (notInSitemapReal.length) {
  console.log(red(`sitemap 에 빠진 라우트 ${notInSitemapReal.length}개`));
  for (const p of notInSitemapReal) console.log(`  ✗ ${p}`);
  console.log();
}
if (thin.length) {
  console.log(dim(`인바운드 1개뿐 (${thin.length}개) — 고아는 아니지만 얇습니다`));
  for (const t of thin) console.log(dim(`  · ${t}`));
  console.log();
}

/**
 * 면제한 것을 **반드시 보여준다.** 조용히 빼면 해제 조건을 아무도 기억 못 한다.
 * 이 저장소가 반복해서 당한 실패가 정확히 그것이다 — 조용히 지나가는 상태.
 */
if (staleExcuses.length) {
  console.log(red(`낡은 면제 ${staleExcuses.length}개 — 이미 링크가 걸렸습니다`));
  for (const r of staleExcuses) {
    console.log(`  ✗ ${r}  ← ${(inbound.get(r) ?? []).join(", ")}`);
  }
  console.log(
    dim("  INTENTIONALLY_UNLINKED 에서 빼고 sitemap 에 넣으세요. 안 그러면 검사가 거짓을 찍습니다.\n")
  );
}
const stillExcused = excused.filter((r) => !staleExcuses.includes(r));
if (stillExcused.length) {
  console.log(dim(`일부러 연결 안 한 라우트 ${stillExcused.length}개 (실패 아님)`));
  for (const r of stillExcused) {
    console.log(dim(`  · ${r}`));
    console.log(dim(`    ${INTENTIONALLY_UNLINKED[r]}`));
  }
  console.log();
}

const pastShown = [...routes].filter((r) => PAST_RACE_PAGES.has(r));
if (pastShown.length) console.log(dim(`지난 대회 페이지 ${pastShown.length}개 — 목록·sitemap 에서 빠지는 게 정상 (실패 아님)\n`));

const fail = orphans.length + broken.length + notInSitemapReal.length + staleExcuses.length;
console.log(fail ? red(`실패 ${fail}건`) : green(`통과 — 고아 없음, 끊긴 링크 없음, sitemap 일치`));
process.exit(fail ? 1 : 0);
