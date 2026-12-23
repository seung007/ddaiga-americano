/**
 * 욕설 낱말 목록 (2026-12-24) — 올리는 순간에 걸리는 글자만 ○ 로 바꾼다. AI 가 없어도 이것만으로 돈다.
 *
 * 러닝 글이라 발 · 새끼발가락 · 신발 이야기가 많다. 붙여 쓴 "혹시발볼" "다시발이" 가 걸리지 않게
 * 앞뒤 글자를 본다. 목록을 고치면 `node scripts/check-talk.mjs` 가 가릴 말과 그대로 둘 말을 함께 확인한다.
 * 뜻이 여럿인 말(보지 마세요, 자지 않고, 걸레 등)은 넣지 않는다. 문맥이 필요한 말은 AI 가 본다.
 */

/** 글자 사이에 끼운 기호나 숫자(시1발, 병.신)까지 본다. 띄어쓰기는 보지 않는다 */
const S = "[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z\\s]{0,2}";
const j = (w: string) => [...w].join(S);

const NOT_FOOT = "(?!\\s*(?:발|손|고양이|강아지|돼지))";

const RULES: RegExp[] = [
  new RegExp(`(?<![혹다역즉잠몇택출전표접임일동연원박])${j("시발")}(?![점역볼목가바등뒤톱])`, "g"),
  new RegExp(`(?<![저가날글솜])(?:${["씨발", "씨팔", "씨바", "씨빨", "쓰발"].map(j).join("|")})(?![볼목바등뒤톱])`, "g"),
  new RegExp(`(?:${["개", "씹", "쌍", "병신", "미친", "호로", "썅"].map((w) => j(w)).join("|")})${S}\\s?${j("새끼")}${NOT_FOOT}`, "g"),
  new RegExp(`(?<![가-힣])(?:이|그|저)\\s?${j("새끼")}${NOT_FOOT}`, "g"),
  new RegExp(`(?<![질])${j("병신")}(?![경고])`, "g"),
  new RegExp(["지랄", "좆", "존나", "썅", "쌍년", "쌍놈", "미친놈", "미친년", "니미럴", "니애미", "느금마", "엿먹어", "창녀", "섹스", "씹새", "씹할", "씹년"].map(j).join("|"), "g"),
  new RegExp(`(?<![0-9])${j("개년")}(?!\\s*계획)`, "g"),
  /ㅅㅂ|ㅆㅂ|ㅂㅅ|ㅄ|ㅈㄹ|ㅈㄴ|ㄱㅅㄲ/g,
  /\bfuck\w*|\bshit\w*|\bbitch\w*/gi,
];

export type Flags = boolean[];

export function wordFlags(text: string): Flags {
  const f: Flags = new Array(text.length).fill(false);
  for (const re of RULES) for (const m of text.matchAll(re)) f.fill(true, m.index, m.index + m[0].length);
  return f;
}

/** 표시한 자리만 ○ 로. 나머지 글자는 손대지 않는다 */
export function applyFlags(text: string, f: Flags): string {
  let out = "";
  for (let i = 0; i < text.length; i++) out += f[i] && !/\s/.test(text[i]) ? "○" : text[i];
  return out;
}
