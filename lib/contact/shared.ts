/**
 * 문의 — 화면과 서버가 같이 쓰는 값 (2026-12-26). 비밀값이 필요한 것은 lib/contact/server.ts 에만 둔다.
 */
export { PW_MAX, PW_MIN, talkDate } from "@/lib/talk/shared";

export const SUBJECT_MAX = 160;
export const BODY_MAX = 4000;

/**
 * 보관 기간. hyun 님 확인 전의 임시 값이고 여기 한 곳만 고치면 된다.
 * 지우는 함수(contact_purge_old)를 부를 때와 개인정보 처리방침 4항의 문장이 같이 쓴다.
 */
export const CONTACT_KEEP = { ipDays: 30, rawYears: 5 };

/** 문의 번호 — 손으로 옮겨 적으므로 헷갈리는 0 O 1 I L 을 뺀 31자에서 8자. 화면에는 ABCD-2345 로 보인다 */
export const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LEN = 8;
const CODE = new RegExp(`^[${CODE_CHARS}]{${CODE_LEN}}$`);

export const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** 소문자, 띄어쓰기, 붙임표를 섞어 적어도 받는다. 번호 모양이 아니면 null */
export function readCode(v: unknown): string | null {
  const code = typeof v === "string" ? v.toUpperCase().replace(/[^0-9A-Z]/g, "") : "";
  return CODE.test(code) ? code : null;
}

export type ContactItem = { from: "me" | "operator"; body: string; at: string; edited: boolean };
export type ContactThread = {
  code: string; subject: string; body: string; status: "received" | "answered" | "closed"; createdAt: string; thread: ContactItem[];
};

/** 서버 길 호출. 실패는 화면에 그대로 보여 줄 문장으로 돌려준다 */
export async function contactPost<T extends object>(path: string, body: unknown): Promise<({ ok: true } & T) | { ok: false; message: string }> {
  try {
    const r = await fetch(`/api/contact/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch (e) {
    console.error("[contact] 요청 실패", e);
    return { ok: false, message: "연결이 안 됐어요. 적은 내용은 그대로 있으니 잠시 뒤에 다시 눌러 주세요." };
  }
}
