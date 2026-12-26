import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverDb } from "@/lib/talk/server";
import { CODE_CHARS, CODE_LEN } from "@/lib/contact/shared";

/**
 * 문의 서버 쪽 (2026-12-26) — 클라이언트에서 import 하지 않는다.
 * 기록에는 어느 일이 실패했는지와 오류 번호만 남긴다. DB 오류 글에는 넣으려던 줄이 통째로 실려 올 수 있다.
 */

export const newCode = () => Array.from({ length: CODE_LEN }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");

/**
 * 없는 번호나 막힌 번호에도 같은 시간을 쓰려고 맞춰 보는 가짜 값. 어떤 비밀번호와도 맞지 않는다.
 * 앞의 숫자는 lib/talk/server.ts 의 hashPw 와 같아야 걸리는 시간이 같다.
 */
export const DECOY = ["scrypt", 17, 8, 1, Buffer.alloc(16).toString("base64"), Buffer.alloc(32).toString("base64")].join("$");

type DbError = { code?: string; message: string };

/** 표나 함수가 아직 없음 = SQL(supabase/2026-12-26_contact.sql)을 안 돌림 */
export const notInstalled = (e: DbError) => ["PGRST202", "PGRST205", "42P01", "42883"].includes(e.code ?? "");

export const logDb = (what: string, e: DbError) => console.error(`[contact] ${what} 실패`, e.code || "번호 없음");

// ─── 상담 서버 입구 ───────────────────────────────────────────
const digest = (v: string) => createHash("sha256").update(v).digest();

/** 약속: 모든 응답에 no-store */
export const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const badShape = () => reply({ error: "bad request" }, 400);

/** DB 오류를 약속의 번호로. 값이 잘못된 것(22 로 시작)은 다시 보내도 같으므로 400 */
export function dbFailed(what: string, e: DbError) {
  logDb(what, e);
  if (notInstalled(e)) return reply({ error: "not ready" }, 503);
  return e.code?.startsWith("22") ? badShape() : reply({ error: "failed" }, 500);
}

/** 입구 3개가 같이 지나는 문: 비밀값이 없으면 503, 다르면 401, 그 다음에야 내용을 본다 */
export async function syncRoute(req: Request, run: (db: SupabaseClient) => Promise<Response>): Promise<Response> {
  const secret = process.env.CONTACT_SYNC_SECRET?.trim();
  if (!secret) return reply({ error: "not ready" }, 503);
  const given = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  if (!timingSafeEqual(digest(given), digest(secret))) return reply({ error: "unauthorized" }, 401);
  const db = serverDb();
  if (!db) return reply({ error: "not ready" }, 503);
  try {
    return await run(db);
  } catch (e) {
    console.error("[contact] 상담 서버 입구에서 예상 못 한 오류", e instanceof Error ? e.name : "");
    return reply({ error: "failed" }, 500);
  }
}
