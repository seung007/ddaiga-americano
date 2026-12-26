/**
 * 연락처 가리기 (2026-12-26) — 전화번호와 이메일 꼴만 자리 이름으로 바꾼다. 이름, 주소, 메신저 아이디는 못 가린다.
 * 상담 서버로 나가는 사본과 5년 뒤에 남는 글이 이 결과다. 고치면 `node scripts/check-contact.mjs` 가
 * 가릴 것과 그대로 둘 것(기록, 페이스, 날짜, 가격)을 함께 확인한다.
 */

/** 번호 사이에 끼는 것. 줄바꿈은 넣지 않는다 */
const S = "[ \\t.,\\-\\u2010-\\u2015\\u2212~·ㅡ_/()]{0,3}";

const PHONES = [
  // +82 10 1234 5678 처럼 나라 번호로 시작하는 것
  new RegExp(`\\+\\d{1,3}(?:${S}\\d){7,12}(?!\\d)`, "g"),
  // 82-10-1234-5678
  new RegExp(`(?<!\\d)82${S}0?1[016789]${S}\\d{3,4}${S}\\d{4}(?!\\d)`, "g"),
  // 010 011 016 017 018 019, 02, 031~064, 070, 080, 050X
  new RegExp(`(?<!\\d)\\(?(?:01[016789]|02|0[3-6][1-5]|0[78]0|050\\d)${S}\\d{3,4}${S}\\d{4}(?!\\d)`, "g"),
];

const EMAILS = [
  /[A-Za-z0-9._%+-]{1,64} ?[@＠] ?(?:[A-Za-z0-9-]{1,63}\.){1,4}[A-Za-z]{2,24}/g,
  // 뒤를 줄여 적은 것: abc@naver
  /[A-Za-z0-9._%+-]{1,64} ?[@＠] ?(?:naver|gmail|daum|hanmail|kakao|nate|hotmail|outlook|icloud)(?![A-Za-z0-9])/gi,
];

export function maskContacts(text: string): string {
  let t = text;
  for (const re of EMAILS) t = t.replace(re, "[이메일]");
  for (const re of PHONES) t = t.replace(re, "[전화번호]");
  return t;
}
