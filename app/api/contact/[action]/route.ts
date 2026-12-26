import type { SupabaseClient } from "@supabase/supabase-js";
import { checkPw, clientIp, hashPw, NOT_READY, say, serverDb } from "@/lib/talk/server";
import { DECOY, logDb, newCode } from "@/lib/contact/server";
import { maskContacts } from "@/lib/contact/mask";
import { BODY_MAX, PW_MAX, PW_MIN, readCode, SUBJECT_MAX, type ContactThread } from "@/lib/contact/shared";

/**
 * 방문자의 문의 길 (2026-12-26) — write(문의 쓰기) · more(이어 쓰기) · view(문의 보기).
 * Supabase 에 저장되면 접수가 끝난다. 다른 서버를 부르지 않는다. 상담 서버가 /api/contact/sync 로 가져간다.
 */
const TOO_FAST = "문의는 30초에 한 번 보낼 수 있어요. 잠시 뒤에 다시 눌러 주세요.";
const NOT_LOADED = "지금은 문의를 불러올 수 없어요. 잠시 뒤에 다시 눌러 주세요.";
/** 없는 번호, 틀린 비밀번호, 막힌 번호가 모두 이 문장과 403 이다. 나누면 있는 번호를 찾아낼 수 있다 */
const NO_MATCH = "문의 번호나 비밀번호가 맞지 않아요. 한 문의에 5번 틀리면 10분 동안 볼 수 없어요.";

/** DB 가 못 담는 글자(NUL, 짝 없는 대리 문자)는 뺀다 */
const clean = (v: unknown) =>
  typeof v === "string" ? v.normalize("NFC").replace(/\r\n/g, "\n").replace(/\u0000|\p{Cs}/gu, "").trim() : "";

/** 비밀번호를 섞기 전에 간격부터 본다. 마지막 판정은 DB 함수가 다시 한다 */
async function tooFast(db: SupabaseClient, ip: string | null): Promise<Response | null> {
  if (!ip) return null;
  const { data, error } = await db.from("contact_private").select("created_at")
    .eq("ip", ip).order("created_at", { ascending: false }).limit(1);
  if (error) {
    logDb("앞선 문의 조회", error);
    return say(NOT_READY, 503);
  }
  return data[0] && Date.now() - Date.parse(data[0].created_at) < 30_000 ? say(TOO_FAST, 429) : null;
}

/** 문의 번호와 비밀번호가 맞으면 문의의 id, 아니면 그대로 돌려줄 응답 */
async function open(db: SupabaseClient, b: Record<string, unknown>): Promise<string | Response> {
  const code = readCode(b.code);
  const pw = typeof b.password === "string" ? b.password.slice(0, PW_MAX) : "";
  if (!b.code || !pw) return say("문의 번호와 비밀번호를 넣어 주세요.", 400);
  // 번호 모양이 아니어도 DB 까지 가서 없는 번호와 같은 길을 지난다
  const { data, error } = await db.rpc("contact_pw_begin", { p_code: code ?? "" });
  if (error) {
    logDb("비밀번호 확인", error);
    return say(NOT_LOADED, 503);
  }
  const row = (data as { id: string; pw_hash: string | null }[])[0];
  const right = await checkPw(pw, row?.pw_hash ?? DECOY);
  if (!row?.pw_hash || !right) return say(NO_MATCH, 403);
  const ok = await db.rpc("contact_pw_ok", { p_id: row.id });
  if (ok.error) logDb("틀린 횟수 되돌리기", ok.error);
  return row.id;
}

async function thread(db: SupabaseClient, id: string): Promise<Response> {
  const { data, error } = await db.rpc("contact_view", { p_id: id });
  if (error || !data) {
    logDb("문의 읽기", error ?? { message: "", code: "없음" });
    return say(NOT_LOADED, 500);
  }
  return Response.json({ ok: true, inquiry: data as ContactThread }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return say("요청을 읽지 못했어요.", 400);
  if (action !== "write" && action !== "more" && action !== "view") return say("없는 주소예요.", 404);
  const db = serverDb();
  if (!db) {
    console.error("[contact] SUPABASE_SERVICE_ROLE_KEY 가 없어 문의를 처리하지 못함");
    return say(action === "view" ? NOT_LOADED : NOT_READY, 503);
  }

  if (action === "view") {
    const id = await open(db, b);
    return typeof id === "string" ? thread(db, id) : id;
  }

  const body = clean(b.body);
  if (!body) return say("내용을 한 줄이라도 적어 주세요.", 400);
  if (body.length > BODY_MAX) return say(`내용은 ${BODY_MAX}자까지 쓸 수 있어요.`, 400);
  const ip = clientIp(req);

  if (action === "write") {
    const subject = clean(b.subject).replace(/\s+/g, " ");
    const pw = typeof b.password === "string" ? b.password : "";
    if (!subject) return say("제목을 적어 주세요.", 400);
    if (subject.length > SUBJECT_MAX) return say(`제목은 ${SUBJECT_MAX}자까지 쓸 수 있어요.`, 400);
    if (pw.length < PW_MIN || pw.length > PW_MAX) return say("비밀번호를 4자 이상 넣어 주세요.", 400);
    const wait = await tooFast(db, ip);
    if (wait) return wait;
    const pwHash = await hashPw(pw);
    // 이미 있는 번호가 뽑히면 다시 뽑는다
    for (let left = 3; left > 0; left--) {
      const code = newCode();
      const { error } = await db.rpc("contact_write_inquiry", {
        p_code: code, p_subject: subject, p_body: body,
        p_subject_masked: maskContacts(subject), p_body_masked: maskContacts(body), p_ip: ip, p_pw_hash: pwHash,
      });
      if (!error) return Response.json({ ok: true, code }, { headers: { "Cache-Control": "no-store" } });
      if (error.code === "23505") continue;
      if (/too fast/.test(error.message)) return say(TOO_FAST, 429);
      logDb("문의 저장", error);
      break;
    }
    return say(NOT_READY, 503);
  }

  const wait = await tooFast(db, ip);
  if (wait) return wait;
  const id = await open(db, b);
  if (typeof id !== "string") return id;
  const { error } = await db.rpc("contact_write_message", { p_id: id, p_body: body, p_body_masked: maskContacts(body), p_ip: ip });
  if (error) {
    if (/too fast/.test(error.message)) return say(TOO_FAST, 429);
    if (/inquiry closed/.test(error.message)) return say("끝난 문의라 이어 쓸 수 없어요. 새 문의로 남겨 주세요.", 409);
    logDb("이어 쓴 글 저장", error);
    return say(NOT_READY, 503);
  }
  // 저장은 됐다. 다시 읽기만 실패했으면 실패로 답하지 않는다. 같은 글을 또 보내게 된다
  const now = await thread(db, id);
  return now.ok ? now : Response.json({ ok: true, inquiry: null }, { headers: { "Cache-Control": "no-store" } });
}
