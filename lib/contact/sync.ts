/**
 * 상담 서버(RelayOps)와의 약속 (2026-12-26) — 받은 것의 모양을 보는 순수 함수. 비밀값도 DB 도 쓰지 않는다.
 * 같은 글이 RelayOps 쪽에도 있어 한쪽만 바꾸지 않는다. 모양이 틀리면 null 이고 입구는 400 으로 답한다.
 * 400 은 보내는 쪽이 멈추고 사람을 부르는 답이라, 약속에 없는 이유로 거절하지 않는다.
 */
export const LIMIT_MAX = 50;
export const LIMIT_DEFAULT = 20;
const REPLY_MAX = 4000;
/** replyRef 와 labelRef 는 약속에 모양이 없어 글자로만 본다. DB 열쇠로 쓰니 길이만 막는다 */
const REF_MAX = 200;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/;
/** A1 부터 E6 까지. E 는 6 이 끝이고 앞 글자는 끝 번호가 약속에 없어 한 자리 숫자를 모두 받는다 */
const TYPE = /^(?:[A-D][1-9]|E[1-6]|UNKNOWN)$/;
const CURSOR = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z)_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/** DB 가 못 담는 글자(NUL, 짝 없는 대리 문자)가 있으면 몇 번을 다시 보내도 저장되지 않는다. 그래서 모양이 틀린 것으로 본다 */
const text = (v: unknown): v is string => typeof v === "string" && !/\u0000|\p{Cs}/u.test(v);
const ref = (v: unknown): v is string => text(v) && v.trim().length > 0 && v.length <= REF_MAX;
const uuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const time = (v: unknown): v is string => {
  if (typeof v !== "string" || !ISO.test(v) || Number.isNaN(Date.parse(v))) return false;
  // 2월 30일처럼 달력에 없는 날은 Date 가 다음 달로 넘긴다
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDate() === d;
};
const none = (v: unknown): v is null | undefined => v === null || v === undefined;
const obj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function readPull(q: URLSearchParams): { after: string | null; at: string | null; id: string | null; limit: number } | null {
  const after = q.get("after");
  const raw = q.get("limit");
  const limit = raw === null ? LIMIT_DEFAULT : /^\d{1,2}$/.test(raw) ? Number(raw) : 0;
  if (limit < 1 || limit > LIMIT_MAX) return null;
  if (!after) return { after, at: null, id: null, limit };
  const m = after.match(CURSOR);
  return m && time(m[1]) ? { after, at: m[1], id: m[2], limit } : null;
}

export type ReplyIn = {
  replyRef: string; inquiryRef: string; body: string; createdAt: string; editedAt: string | null; deleted: boolean; status: "answered" | "closed";
};

export function readReply(b: unknown): ReplyIn | null {
  if (!obj(b)) return null;
  const deleted = none(b.deleted) ? false : b.deleted;
  if (typeof deleted !== "boolean") return null;
  // 지운 답은 내용이 비어 와도 된다
  const body = deleted && none(b.body) ? "" : b.body;
  const editedAt = none(b.editedAt) ? null : b.editedAt;
  if (!ref(b.replyRef) || !uuid(b.inquiryRef) || !text(body) || !time(b.createdAt)) return null;
  // 글자 수는 DB 의 char_length 와 같게 센다. 그림 글자 하나를 둘로 세면 약속보다 일찍 거절한다
  if ([...body].length > REPLY_MAX || (!deleted && !body.trim())) return null;
  if (editedAt !== null && !time(editedAt)) return null;
  // 지웠는데 지운 시각이 없으면 먼저 온 답을 바꾸지 못한다. 조용히 넘기면 지운 답이 화면에 남는다
  if (deleted && editedAt === null) return null;
  if (b.status !== "answered" && b.status !== "closed") return null;
  return { replyRef: b.replyRef, inquiryRef: b.inquiryRef, body, createdAt: b.createdAt, editedAt, deleted, status: b.status };
}

export type LabelIn = {
  labelRef: string; inquiryRef: string; source: "ai" | "human"; type: string; confidence: number | null; rejected: boolean | null;
  reason: string | null; modelVersion: string | null; category: string | null; createdAt: string;
};

export function readLabel(b: unknown): LabelIn | null {
  if (!obj(b)) return null;
  if (!ref(b.labelRef) || !uuid(b.inquiryRef) || !time(b.createdAt)) return null;
  if (typeof b.type !== "string" || !TYPE.test(b.type)) return null;
  const reason = none(b.reason) ? null : b.reason;
  const category = none(b.category) ? null : b.category;
  if ((reason !== null && !text(reason)) || (category !== null && !text(category))) return null;
  const base = { labelRef: b.labelRef, inquiryRef: b.inquiryRef, type: b.type, reason, category, createdAt: b.createdAt };
  if (b.source === "human") {
    if (!none(b.confidence) || !none(b.rejected) || !none(b.modelVersion)) return null;
    return { ...base, source: "human", confidence: null, rejected: null, modelVersion: null };
  }
  if (b.source !== "ai") return null;
  if (typeof b.confidence !== "number" || !(b.confidence >= 0 && b.confidence <= 1)) return null;
  if (typeof b.rejected !== "boolean" || !text(b.modelVersion) || !b.modelVersion.trim()) return null;
  return { ...base, source: "ai", confidence: b.confidence, rejected: b.rejected, modelVersion: b.modelVersion };
}
