/** 받침 여부 — 한글은 글자로, 숫자는 읽는 소리(영·일·삼·육·칠·팔은 받침)로, 영문은 l·m·n 끝만 받침으로 본다 */
function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return "013678".includes(ch);
  return /[lmnLMN]/.test(ch);
}
/** 조사 붙이기: josa("고스트 18", "을", "를") */
export const josa = (word: string, withB: string, withoutB: string) => word + (hasBatchim(word) ? withB : withoutB);
