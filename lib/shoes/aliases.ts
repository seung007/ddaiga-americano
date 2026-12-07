/**
 * 러닝화 한글 이름 · 커뮤니티 애칭 (2026-09-26)
 *
 * 왜: 러닝 오픈채팅 2곳(2026-06-25~09-23, 메시지 약 1만 6천 줄) 전수 분석에서 사람들은 신발을
 * 공식명이 아니라 **애칭으로** 부른다 — 「노블」 110회, 「슈블」 91회, 「에보슬」 68회, 「프로4」 42회.
 * 초보는 그 말을 못 알아들어 대화에 끼지 못했고(「말쿠가 모지?」), 우리 `/shoes` 에는 검색창조차 없었다.
 *
 * 두 종류를 나눠 둔다 — 섞으면 "커뮤니티가 이렇게 부른다"는 말이 거짓이 된다.
 *   · `ko`   : 한글 표기. 검색용. 우리가 적은 음역이라 근거가 필요 없다
 *   · `nick` : **위 채팅에서 실제로 쓰인 것만.** 괄호 안은 2026-09-26 집계 횟수(메시지 본문 기준, 닉네임 제외).
 *             추측으로 늘리지 말 것. 새로 넣으려면 실제 사용처를 주석에 남긴다
 *
 * 모델명이 아니라 **계열**에 붙인다(정규식). 세대가 바뀌어도 애칭은 그대로 쓰이기 때문.
 * 세대가 박힌 애칭(「프로4」「알파3」)은 그 세대 정규식에만 붙인다.
 */
type Alias = { match: RegExp; ko: string[]; nick?: string[] };

const ALIASES: Alias[] = [
  { match: /Novablast/, ko: ["노바블라스트"], nick: ["노블(110)", "노바(68)"] },
  { match: /Superblast/, ko: ["슈퍼블라스트"], nick: ["슈블(91)"] },
  // 2026-09-28 세대 애칭 — 같은 채팅 2곳, 메시지 본문에서 「노블 6」「슈블 3」처럼 띄어 쓴 것도 셈
  { match: /Novablast 6/, ko: [], nick: ["노블6(32)", "노바6(12)"] },
  { match: /Superblast 3/, ko: [], nick: ["슈블3(44)"] },
  { match: /Adios Pro 4/, ko: ["아디오스 프로 4"], nick: ["프로4(42)", "아프4(6)", "아디프로4(4)"] },
  { match: /Alphafly 3/, ko: ["알파플라이 3"], nick: ["알파플(14)", "알파3(7)"] },
  { match: /Vaporfly/, ko: ["베이퍼플라이"], nick: ["베이퍼(18)"] },
  { match: /Pegasus/, ko: ["페가수스"], nick: ["페가(7)"] },
  { match: /Gel-Kayano/, ko: ["젤카야노", "카야노"], nick: ["젤카(18)"] },
  { match: /Endorphin Speed/, ko: ["엔돌핀 스피드"], nick: ["엔스(5)"] },
  { match: /Velocity NITRO/, ko: ["벨로시티 나이트로"], nick: ["벨나(1)"] },
  { match: /Adrenaline/, ko: ["아드레날린"], nick: ["아드"] },
  { match: /Gel-Nimbus/, ko: ["젤님버스", "님버스"] },
  { match: /Gel-Cumulus/, ko: ["젤큐뮬러스", "큐뮬러스", "큐물러스"] }, // 「큐물러스」는 아식스 한국몰·KREAM 표기
  { match: /GT-2000/, ko: ["GT2000"] },
  { match: /MetaSpeed Sky/, ko: ["메타스피드 스카이"] },
  { match: /Jolt/, ko: ["졸트"] },
  { match: /Glycerin/, ko: ["글리세린"] },
  { match: /Ghost/, ko: ["고스트"] },
  { match: /Beast/, ko: ["비스트"] },
  { match: /Clifton/, ko: ["클리프톤"] },
  { match: /Bondi/, ko: ["본디"] },
  { match: /Arahi/, ko: ["아라히"] },
  { match: /Mach/, ko: ["마하"] },
  { match: /Rocket X/, ko: ["로켓X"] },
  { match: /Kinvara/, ko: ["킨바라"] },
  { match: /Triumph/, ko: ["트라이엄프"] },
  { match: /Guide/, ko: ["가이드"] },
  { match: /Ride/, ko: ["라이드"] },
  { match: /Endorphin Pro/, ko: ["엔돌핀 프로"] },
  { match: /1080/, ko: ["1080", "프레시폼 1080"] },
  { match: /860/, ko: ["860"] },
  { match: /520/, ko: ["520"] },
  { match: /Rebel/, ko: ["레벨"] },
  { match: /SuperComp Elite/, ko: ["슈퍼컴프 엘리트", "SC 엘리트", "SC Elite"] }, // 뉴발란스 한국몰 표기가 「SC 엘리트」(2026-09-28)
  { match: /Adizero Boston/, ko: ["보스턴"] },
  { match: /Ultraboost/, ko: ["울트라부스트"] },
  { match: /InfinityRN/, ko: ["인피니티런"] },
  { match: /Revolution/, ko: ["레볼루션"] },
  { match: /Wave Rider/, ko: ["웨이브 라이더"] },
  { match: /Wave Sky/, ko: ["웨이브 스카이"] },
  { match: /Wave Inspire/, ko: ["웨이브 인스파이어"] },
  { match: /Cloudmonster/, ko: ["클라우드몬스터"] },
  { match: /Cloudrunner/, ko: ["클라우드러너"] },
  { match: /KIPRUN/, ko: ["킵런"] },
  // 2026-09-27 신모델 33종 — 한글 표기만(검색용). 애칭은 채팅에서 확인된 것만 넣는 규칙이라 에보 SL 하나만 붙였다
  //   (「에보슬」 68회는 이 파일 머리 주석의 같은 집계). 나머지는 확인된 애칭이 없어 비움
  { match: /Evo SL/, ko: ["에보 SL"], nick: ["에보슬(68)"] },
  { match: /Vomero/, ko: ["보메로"] },
  { match: /MetaSpeed Edge/, ko: ["메타스피드 엣지"] },
  { match: /Tokyo/, ko: ["도쿄"] },
  { match: /Magic Speed/, ko: ["매직스피드", "매직 스피드"] },
  { match: /Endorphin Elite/, ko: ["엔돌핀 엘리트"] },
  { match: /Endorphin Azura/, ko: ["엔돌핀 아주라", "아주라"] },
  { match: /Hurricane/, ko: ["허리케인"] },
  { match: /Neo Vista/, ko: ["네오 비스타", "네오비스타"] },
  { match: /Neo Zen/, ko: ["네오 젠", "네오젠"] },
  { match: /Wave Rebellion/, ko: ["웨이브 리벨리온", "리벨리온"] },
  { match: /Zoom Fly/, ko: ["줌플라이", "줌 플라이"], nick: ["줌플(5)"] },
  { match: /Streakfly/, ko: ["스트릭플라이"] },
  { match: /Structure/, ko: ["스트럭처"] },
  { match: /Winflo/, ko: ["윈플로"] },
  { match: /Downshifter/, ko: ["다운시프터"] },
  { match: /Journey Run/, ko: ["저니 런", "저니런"] },
  { match: /Premium/, ko: ["프리미엄"] },
  { match: / Plus$/, ko: ["플러스"] },
  { match: / Max /, ko: ["맥스"] },
  { match: /Flex/, ko: ["플렉스"] },
  // 2026-09-27 2차 16종 — 한글 표기만
  { match: /Cloudsurfer/, ko: ["클라우드서퍼"] },
  { match: /Cloudboom/, ko: ["클라우드붐"] },
  { match: /Hyper/, ko: ["하이퍼"] },
  { match: /More v/, ko: ["모어"] },
  { match: /880/, ko: ["880"] },
  { match: /MagMax/, ko: ["맥맥스"] },
  { match: /Supernova/, ko: ["슈퍼노바"] },
  { match: /Rise/, ko: ["라이즈"] },
  { match: /Prima/, ko: ["프리마"] },
  { match: /MetaSpeed Ray/, ko: ["메타스피드 레이"] },
];

const BRAND_KO: Record<string, string[]> = {
  Asics: ["아식스"],
  Nike: ["나이키"],
  Adidas: ["아디다스"],
  Hoka: ["호카"],
  Brooks: ["브룩스"],
  "New Balance": ["뉴발란스", "뉴발"],
  Saucony: ["써코니", "사코니"],
  Mizuno: ["미즈노"],
  On: ["온러닝", "온"],
  Puma: ["푸마", "퓨마"],
  Decathlon: ["데카트론"],
  Salomon: ["살로몬"], // 2026-12-07 자동 확인 신발로 들어온 브랜드(공식몰 salomon.co.kr 표기)
};

function aliasesOf(model: string): Alias[] {
  return ALIASES.filter((a) => a.match.test(model));
}

/** 상세 페이지 표시용 — 채팅에서 실제로 쓰인 애칭만, 횟수 표기는 뺀다 */
export function nicknamesOf(model: string): string[] {
  return aliasesOf(model).flatMap((a) => (a.nick ?? []).map((n) => n.replace(/\(\d+\)$/, "")));
}

/**
 * 낱말 단위 영문 ↔ 한글 표기 (2026-12-07) — 검색 전용, 화면에 보이지 않는다.
 *
 * 왜: 자동 확인 신발이 들어오면서 위 ALIASES(계열 정규식)에 없는 이름이 65개 생겼다. 영문 이름(Cloudsoma)은 한글로,
 * 한글 이름(에어로 블레이즈)은 영문으로 못 찾았다. 계열마다 정규식을 늘리는 대신 이름을 낱말로 나눠 서로 바꾼다.
 * 한글은 공식몰이 쓰는 표기를 먼저 쓴다(푸마는 상품 주소의 한글, 아식스·살로몬·뉴발란스·나이키는 한국몰 상품명).
 * 영문은 그 한글 이름의 브랜드 영문 표기. 둘 다 검색 열쇠일 뿐이라 틀려도 잘못된 정보가 화면에 나가지는 않는다 —
 * 대신 찾아야 할 신발을 못 찾는다. 그래서 scripts/check-search.mjs 가 「찾아야 하는 것 / 나오면 안 되는 것」을 같이 본다.
 */
const WORDS: [string, string[]][] = [
  // 미즈노
  ["hyperwarp", ["하이퍼워프"]], ["maximizer", ["맥시마이저"]], ["neo", ["네오"]], ["accera", ["아세라"]],
  ["cosmo", ["코스모"]], ["daichi", ["다이치"]], ["sky", ["스카이"]], ["prime", ["프라임"]], ["wave", ["웨이브"]],
  ["horizon", ["호라이즌"]], ["prophecy", ["프로페시"]],
  // 공통
  ["elite", ["엘리트"]], ["pro", ["프로"]], ["pure", ["퓨어"]], ["max", ["맥스"]], ["ultra", ["울트라"]],
  ["trail", ["트레일"]], ["trainer", ["트레이너"]], ["fly", ["플라이"]], ["zoom", ["줌"]], ["zoomx", ["줌x", "줌엑스"]],
  // 뉴발란스
  ["amaste", ["아마스테"]], ["hierro", ["이에로"]], ["ellipse", ["엘립스"]], ["sc", ["에스씨"]],
  // 나이키
  ["alphafly", ["알파플라이"]], ["rival", ["라이벌"]], ["ultrafly", ["울트라플라이"]], ["zegama", ["제가마"]],
  ["pegasus", ["페가수스"]], ["quest", ["퀘스트"]], ["acg", ["에이씨지"]],
  // 온
  ["cloudsoma", ["클라우드소마"]], ["cloudultra", ["클라우드울트라"]], ["lightspray", ["라이트스프레이"]],
  // 푸마(상품 주소의 한글 표기)
  ["darter", ["다터"]], ["deviate", ["디비에이트"]], ["nitro", ["나이트로"]], ["rc", ["알씨"]], ["hello", ["헬로"]],
  ["sunrise", ["선라이즈"]], ["fastfwd", ["패스트포워드"]], ["fastr", ["패스트알"]], ["fasttrac", ["패스트트랙"]],
  ["magnify", ["매그니파이"]], ["voyage", ["보야지"]], ["foreverrun", ["포에버런"]],
  // 써코니
  ["endorphin", ["엔돌핀"]], ["omni", ["옴니"]], ["paramount", ["파라마운트"]], ["xodus", ["엑소더스"]],
  // 아식스(한국몰 한글 상품명)
  ["fujispeed", ["후지스피드"]], ["gel", ["젤"]], ["trabuco", ["트라부코"]], ["venture", ["벤처"]],
  ["glideride", ["글라이드라이드"]], ["metafuji", ["메타후지"]], ["sonicblast", ["소닉블라스트"]], ["contend", ["컨텐드"]],
  ["tenka", ["텐카"]], ["meta", ["메타"]], ["slick", ["슬릭"]], ["megablast", ["메가블라스트"]],
  ["blazeblast", ["블레이즈블라스트"]], ["yogiri", ["요기리"]], ["speed", ["스피드"]], ["slowkushi", ["슬로우쿠시"]],
  // 살로몬(한국몰 한글 상품명)
  ["aero", ["에어로"]], ["blaze", ["블레이즈"]], ["glide", ["글라이드"]], ["gravel", ["그래블"]], ["grvl", ["그래블"]],
  ["phantasm", ["판타즘"]], ["slab", ["에스랩"]],
];
const EN_TO_KO = new Map(WORDS);
const KO_TO_EN = new Map<string, string[]>();
for (const [en, kos] of WORDS) for (const k of kos) KO_TO_EN.set(k, [...(KO_TO_EN.get(k) ?? []), en]);

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_.·/()]/g, "");

/** 이름을 낱말로 — 「Fast-FWD NITRO」 「S/LAB 판타즘」 처럼 붙임표·빗금으로 이어진 것은 붙인 낱말도 같이 본다 */
function wordsOf(model: string): string[] {
  const raw = model.split(/[\s()]+/).filter(Boolean);
  return [...new Set([...raw.flatMap((w) => w.split(/[-/]/)), ...raw].map(norm).filter(Boolean))];
}

/** 낱말 바꾸기로 만든 다른 표기 — 「Deviate NITRO 4」 → 「디비에이트나이트로4」, 「에어로 블레이즈 4」 → 「aeroblaze4」 */
function translatedNames(model: string): string[] {
  const parts = model.split(/[\s()]+/).filter(Boolean).map((w) => norm(w));
  const pick = (w: string, dict: Map<string, string[]>) => dict.get(w)?.[0] ?? w;
  return [...new Set([parts.map((w) => pick(w, EN_TO_KO)).join(""), parts.map((w) => pick(w, KO_TO_EN)).join("")])];
}

// 한글 초성 — 「ㅋㄹㅇㄷ」로 클라우드를 찾는다
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
function choOf(s: string): string {
  let out = "";
  for (const ch of s) {
    const c = ch.charCodeAt(0) - 0xac00;
    out += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
  }
  return out;
}
const isCho = (s: string) => /^[ㄱ-ㅎ]+$/.test(s);

/** 검색용 문자열 — 영문명 · 한글명 · 낱말 바꾼 이름 · 애칭 · 브랜드 한글명 · 초성. 조각은 「|」로 나눈다 */
export function searchKeyOf(brand: string, model: string): string {
  const words = wordsOf(model);
  const parts = [
    brand, model, ...(BRAND_KO[brand] ?? []),
    ...aliasesOf(model).flatMap((a) => [...a.ko, ...(a.nick ?? [])]),
    ...translatedNames(model),
    ...words.flatMap((w) => [...(EN_TO_KO.get(w) ?? []), ...(KO_TO_EN.get(w) ?? [])]),
  ].map((p) => norm(p.replace(/\(\d+\)/g, ""))).filter(Boolean);
  const uniq = [...new Set(parts)];
  return [...uniq, ...uniq.filter((p) => /[가-힣]/.test(p)).map(choOf)].join("|");
}

/** 한 글자 차이(바꿈·빠짐·더함)까지 — 길이 5 이상 낱말만. 짧은 말은 오타 허용이 엉뚱한 신발을 끌어온다 */
function nearOnce(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

/** 검색어 조각 하나 — typo 가 true 면 한 글자 틀린 것까지 본다 */
export type PreparedQuery = { t: string; typo: boolean }[];

/**
 * 검색어를 조각으로 나누고, 조각마다 오타 허용 여부를 정한다.
 * 오타는 그 조각이 어느 신발에도 그대로 없을 때만 허용한다 — 「trail」을 쳤는데 Trainer 가, 「glide」를 쳤는데
 * Guide 가 딸려 오지 않게(2026-12-07 검색 시험에서 실제로 나왔다). allKeys 를 안 주면 길이만 보고 허용한다.
 */
export function prepareQuery(query: string, allKeys?: Iterable<string>): PreparedQuery {
  const keys = allKeys ? [...allKeys] : null;
  return query.split(/\s+/).map(norm).filter(Boolean).map((t) => ({
    t,
    typo: !isCho(t) && t.length >= 5 && !(keys && keys.some((k) => k.includes(t))),
  }));
}

function tokenMatches(key: string, { t, typo }: { t: string; typo: boolean }): boolean {
  if (key.includes(t)) return true; // 부분 입력(「clo」「클라우」) · 붙여 쓴 이름 · 초성
  if (!typo) return false;
  // 오타 — 조각마다 같은 길이 ±1 구간과 비교
  return key.split("|").some((p) => {
    for (let len = t.length - 1; len <= t.length + 1; len++)
      for (let s = 0; s + len <= p.length; s++) if (nearOnce(t, p.slice(s, s + len))) return true;
    return false;
  });
}

/** 준비한 검색어로 매칭 — 조각이 전부 맞아야 한다(「아식스 노블」 → 아식스 AND 노블) */
export function matchesPrepared(key: string, pq: PreparedQuery): boolean {
  return pq.every((tok) => tokenMatches(key, tok));
}

/** 검색어 매칭 — allKeys(전체 신발 검색 문자열)를 주면 오타 허용이 정확한 결과를 밀어내지 않는다 */
export function matchesQuery(key: string, query: string, allKeys?: Iterable<string>): boolean {
  return matchesPrepared(key, prepareQuery(query, allKeys));
}

/**
 * 화면용 한글 이름 (2026-12-07) — 상세 페이지 title · H1 · description · 구조화 데이터 alternateName.
 *
 * 왜: 국내 검색은 네이버가 중심이고 사이트로 들어오는 검색어도 한글인데(app/sitemap.ts 「호카 브룩스 비교」 주석),
 * 상세 페이지 제목은 영문뿐이었다. 검색(searchKeyOf)과 **같은 사전**을 쓴다 — 사전을 두 벌 두면 검색과 화면 표기가 어긋난다.
 *
 * 규칙
 *   · 괄호 밖 모델명에 한글이 있으면(한국몰 이름) 모델명은 그대로
 *   · 영문이면 ALIASES 의 ko 첫 값(낱말 경계에 맞을 때만 — 「More v6」의 /More v/ 처럼 낱말 중간에서 끊기면 쓰지 않는다),
 *     남은 낱말은 WORDS. 사전에 없는 낱말은 영문 그대로(억지로 옮기지 않는다). 숫자·버전(4, v15, 5X)은 그대로
 *   · 괄호 안((여성) (Wide))은 바꾸지 않는다
 *   · 괄호 밖 모델명에 한글이 하나도 안 생기면 null(브랜드 한글만으로는 한글 이름으로 치지 않는다)
 *   · 앞에 브랜드 한글(BRAND_KO 첫 값, 없으면 영문)
 */
const HANGUL = /[가-힣]/;
const isAlnum = (ch: string | undefined) => !!ch && /[A-Za-z0-9]/.test(ch);

function koWord(token: string): string {
  if (HANGUL.test(token) || /^[vV]?\d/.test(token)) return token;
  const whole = EN_TO_KO.get(norm(token))?.[0];
  if (whole) return whole;
  const parts = token.split(/([-/])/);
  if (parts.length === 1) return token;
  const done = parts.map((p, i) => (i % 2 ? p : EN_TO_KO.get(norm(p))?.[0] ?? p));
  const allKo = done.every((p, i) => i % 2 === 1 || p !== parts[i]);
  return allKo ? done.filter((_, i) => i % 2 === 0).join(" ") : done.join("");
}

export function koNameOf(brand: string, model: string): string | null {
  const brandKo = BRAND_KO[brand]?.[0] ?? brand;
  // 바꾸지 않을 구간: 괄호, 그리고 ALIASES 로 바꾼 자리
  type Span = { s: number; e: number; out: string };
  const fixed: Span[] = [];
  for (const m of model.matchAll(/\([^)]*\)/g)) fixed.push({ s: m.index, e: m.index + m[0].length, out: m[0] });
  const outside = model.replace(/\([^)]*\)/g, "");
  if (HANGUL.test(outside)) return `${brandKo} ${model}`;

  const overlaps = (s: number, e: number) => fixed.some((f) => s < f.e && e > f.s);
  const hits: Span[] = [];
  for (const a of ALIASES) {
    const ko = a.ko[0];
    if (!ko) continue;
    for (const m of model.matchAll(new RegExp(a.match.source, "g"))) {
      const s = m.index, e = s + m[0].length;
      if (isAlnum(model[s]) && isAlnum(model[s - 1])) continue; // 낱말 중간에서 시작
      if (isAlnum(model[e - 1]) && isAlnum(model[e])) continue; // 낱말 중간에서 끝남
      const lead = m[0].match(/^\s*/)![0], tail = m[0].match(/\s*$/)![0];
      hits.push({ s, e, out: `${lead}${ko}${tail}` });
    }
  }
  // 긴 것부터 — 「Wave Rider」가 「Ride」보다 먼저
  hits.sort((x, y) => y.e - y.s - (x.e - x.s) || x.s - y.s);
  for (const h of hits) if (!overlaps(h.s, h.e)) fixed.push(h);
  fixed.sort((x, y) => x.s - y.s);

  let out = "", at = 0, gotKo = false;
  const free = (text: string) => text.split(/(\s+)/).map((t) => (/^\s*$/.test(t) ? t : koWord(t))).join("");
  for (const f of fixed) {
    const piece = free(model.slice(at, f.s));
    const isParen = f.out.startsWith("(");
    if (HANGUL.test(piece) || (!isParen && HANGUL.test(f.out))) gotKo = true;
    out += piece + f.out;
    at = f.e;
  }
  const rest = free(model.slice(at));
  if (HANGUL.test(rest)) gotKo = true;
  out += rest;
  return gotKo ? `${brandKo} ${out.replace(/\s+/g, " ").trim()}` : null;
}

/**
 * 한글 이름 옆에 붙이는 영문 이름 — 괄호 밖 모델명만((여성) 같은 꼬리표는 한글 이름 쪽에 이미 있다).
 * 모델명이 한국몰 한글 이름이면 브랜드 영문만 남는다(「살로몬 에어로 블레이즈 4 (Salomon)」).
 */
export function enNameOf(brand: string, model: string): string {
  const bare = model.replace(/\s*\([^)]*\)/g, "").trim();
  return HANGUL.test(bare) ? brand : `${brand} ${bare}`;
}

/** H1 용 — koNameOf 에서 앞의 브랜드 한글을 뗀 이름(「호카 클리프톤 10」 → 「클리프톤 10」). 브랜드는 H1 윗줄에 따로 있다 */
export function koModelOf(brand: string, model: string): string | null {
  const ko = koNameOf(brand, model);
  if (!ko) return null;
  const head = `${BRAND_KO[brand]?.[0] ?? brand} `;
  return ko.startsWith(head) ? ko.slice(head.length) : ko;
}
