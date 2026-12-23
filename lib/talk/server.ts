import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 커뮤니티 서버 쪽 (2026-12-24) — 서버 열쇠를 쓰는 코드는 여기를 지난다. 클라이언트에서 import 하지 않는다.
 * IP 는 DB 로만 보내고 어떤 응답에도 싣지 않는다(운영자 화면 포함).
 */

export function serverDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const say = (message: string, status: number) => Response.json({ ok: false, message }, { status });
export const NOT_READY = "지금은 저장할 수 없어요. 적은 내용은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.";

/** Vercel 이 붙이는 머리말. 없거나 IP 모양이 아니면 null */
export function clientIp(req: Request): string | null {
  const raw = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const ip = raw.trim();
  return isIP(ip) ? ip : null;
}

// ─── 비밀번호 — OWASP Password Storage Cheat Sheet 의 scrypt 권장값 (2026-12-24 원문 확인) ───
// N=2^17, r=8, p=1. 한 번에 128MiB 를 쓴다. Node 기본 상한(32MiB)보다 커서 maxmem 을 올린다.
const LOG_N = 17, R = 8, P = 1;

function derive(pw: string, salt: Buffer, logN: number, r: number, p: number): Promise<Buffer> {
  return new Promise((ok, no) =>
    scrypt(pw.normalize("NFC"), salt, 32, { N: 2 ** logN, r, p, maxmem: 256 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k)))
  );
}

export async function hashPw(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const k = await derive(pw, salt, LOG_N, R, P);
  return ["scrypt", LOG_N, R, P, salt.toString("base64"), k.toString("base64")].join("$");
}

export async function checkPw(pw: string, stored: string): Promise<boolean> {
  const [kind, n, r, p, salt, key] = stored.split("$");
  if (kind !== "scrypt" || !key) return false;
  const want = Buffer.from(key, "base64");
  const got = await derive(pw, Buffer.from(salt, "base64"), Number(n), Number(r), Number(p));
  return want.length === got.length && timingSafeEqual(want, got);
}

// ─── 운영자 — 암호를 맞히면 서명한 쿠키를 준다. 암호를 바꾸면 전에 준 쿠키는 모두 못 쓴다 ───
const COOKIE = "talk_op";
const HOURS = 12;
const sign = (v: string, secret: string) => createHmac("sha256", secret).update(`talk_op:${v}`).digest("hex");
const same = (a: string, b: string) => {
  const x = createHmac("sha256", "cmp").update(a).digest(), y = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(x, y);
};

export const adminReady = () => Boolean(process.env.COMMUNITY_ADMIN_PASSWORD);
export const adminPwOk = (pw: string) => adminReady() && same(pw, process.env.COMMUNITY_ADMIN_PASSWORD!);

export function adminCookie(on: boolean): string {
  const exp = String(Date.now() + HOURS * 3600_000);
  const v = on ? `${exp}.${sign(exp, process.env.COMMUNITY_ADMIN_PASSWORD!)}` : "";
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${v}; Path=/api/community; HttpOnly; SameSite=Strict; Max-Age=${on ? HOURS * 3600 : 0}${secure}`;
}

export function isAdmin(req: Request): boolean {
  const secret = process.env.COMMUNITY_ADMIN_PASSWORD;
  const raw = req.headers.get("cookie")?.match(/(?:^|;\s*)talk_op=([^;]+)/)?.[1];
  if (!secret || !raw) return false;
  const [exp, sig] = raw.split(".");
  return Boolean(sig) && Number(exp) > Date.now() && same(sig, sign(exp, secret));
}
