/**
 * 누른 반응 기억하기 (2026-09-23) — 신발 후기 · 대회 후기 · 커뮤니티 추천이 같이 쓴다.
 * 이 브라우저의 localStorage 에만 둔다. **서버 제한이 아님** (도배 방지로 과신하지 말 것)
 *
 * 2026-12-24: 글쓴이 토큰과 내 글 목록은 뺐다. 커뮤니티 글은 쓸 때 넣은 비밀번호로 본인이 지운다(lib/talk).
 *
 * ⚠️ localStorage 는 비공개 창·차단 설정에서 던지거나 비어 있음. 전부 try/catch.
 */


const REACTED_KEY = "ddaiga_reacted";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 불가 환경 — 기능만 줄어듦 */
  }
}

export function hasReacted(key: string) {
  return read<string[]>(REACTED_KEY, []).includes(key);
}

export function rememberReaction(key: string) {
  const list = read<string[]>(REACTED_KEY, []).filter((k) => k !== key);
  list.unshift(key);
  write(REACTED_KEY, list.slice(0, 300));
}

export function forgetReaction(key: string) {
  write(REACTED_KEY, read<string[]>(REACTED_KEY, []).filter((k) => k !== key));
}

export function timeAgo(dateStr: string) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "방금";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  return `${Math.floor(diff / 86400)}일 전`;
}
