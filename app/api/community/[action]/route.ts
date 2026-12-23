import { checkPw, clientIp, hashPw, NOT_READY, say, screen, serverDb } from "@/lib/talk/server";
import { isNick, isTab, PW_MAX, PW_MIN, TABS, TALK_MAX } from "@/lib/talk/shared";

/**
 * 커뮤니티 쓰기 길 (2026-12-24) — post · comment · delete · like.
 * 전에는 브라우저가 공개 열쇠로 표에 바로 썼다. 원문 · IP · 비밀번호를 다루려면 서버를 지나야 한다.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOO_FAST = "글과 답글은 30초에 한 번 올릴 수 있어요. 잠시 뒤에 다시 눌러 주세요.";

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return say("요청을 읽지 못했어요.", 400);
  const db = serverDb();
  if (!db) {
    console.error("[community] SUPABASE_SERVICE_ROLE_KEY 가 없어 쓰기를 처리하지 못함");
    return say(NOT_READY, 503);
  }

  if (action === "post" || action === "comment") {
    const text = typeof b.text === "string" ? b.text.normalize("NFC").replace(/\r\n/g, "\n").trim() : "";
    const pw = typeof b.password === "string" ? b.password : "";
    if (!text) return say("내용을 한 줄이라도 적어 주세요.", 400);
    if (text.length > TALK_MAX) return say(`${TALK_MAX}자까지 쓸 수 있어요.`, 400);
    if (pw.length < PW_MIN || pw.length > PW_MAX) return say("비밀번호를 4자 이상 넣어 주세요.", 400);
    if (!isNick(b.nickname)) return say("닉네임을 다시 뽑아 주세요.", 400);
    const tab = isTab(b.tab) && b.tab !== "notice" ? TABS.find((t) => t.key === b.tab)! : null;
    if (action === "post" && !tab) return say("어느 탭의 글인지 알 수 없어요.", 400);
    const postId = String(b.postId ?? "");
    if (action === "comment" && !UUID.test(postId)) return say("없는 글이에요.", 404);

    const ip = clientIp(req);
    let recent: string[] = [];
    if (ip) {
      // AI 를 부르기 전에 간격부터 본다. 마지막 판정은 DB 함수가 다시 한다
      const { data, error } = await db.from("community_private").select("original, created_at")
        .eq("ip", ip).order("created_at", { ascending: false }).limit(5);
      if (error) {
        console.error("[community] 앞선 글 조회 실패", error.message);
        return say(NOT_READY, 503);
      }
      if (data[0] && Date.now() - Date.parse(data[0].created_at) < 30_000) return say(TOO_FAST, 429);
      recent = data.map((r) => r.original as string);
    }

    const [s, hash] = await Promise.all([screen(text, recent), hashPw(pw)]);
    const common = {
      p_nickname: b.nickname, p_text: s.text, p_original: text, p_ip: ip, p_pw_hash: hash,
      p_hidden_reason: s.hidden, p_check_reason: s.check,
    };
    const { data: id, error } = action === "post"
      ? await db.rpc("community_write_post", { p_tag: tab!.tag, ...common })
      : await db.rpc("community_write_comment", { p_post_id: postId, ...common });
    if (error) {
      if (/too fast/.test(error.message)) return say(TOO_FAST, 429);
      if (/post not found/.test(error.message)) return say("없는 글이거나 지금은 볼 수 없는 글이에요.", 404);
      console.error("[community] 저장 실패", error.message);
      return say(NOT_READY, 500);
    }
    return Response.json({ ok: true, id, masked: s.masked, held: Boolean(s.hidden) });
  }

  const id = String(b.id ?? "");
  if (!UUID.test(id)) return say("없는 글이에요.", 404);

  if (action === "like") {
    const { data, error } = await db.rpc("community_like", { p_id: id, p_on: b.on === true });
    if (error) {
      console.error("[community] 추천 실패", error.message);
      return say(NOT_READY, 500);
    }
    return Response.json({ ok: true, likes: data });
  }

  if (action === "delete") {
    const type = b.type === "comment" ? "comment" : "post";
    const pw = typeof b.password === "string" ? b.password.slice(0, PW_MAX) : "";
    if (!pw) return say("비밀번호를 넣어 주세요.", 400);
    const { data, error } = await db.rpc("community_pw_begin", { p_type: type, p_id: id });
    if (error) {
      console.error("[community] 비밀번호 확인 실패", error.message);
      return say(NOT_READY, 500);
    }
    const row = (data as { pw_hash: string | null; locked_until: string | null }[])[0];
    if (!row) return say("비밀번호 없이 올라온 글이라 직접 지울 수 없어요.", 404);
    if (!row.pw_hash) return say("비밀번호를 5번 틀려서 10분 동안 막혔어요. 잠시 뒤에 다시 해 주세요.", 429);
    if (!(await checkPw(pw, row.pw_hash))) return say("비밀번호가 달라요. 다시 확인해 주세요.", 403);
    const del = await db.rpc("community_delete", { p_type: type, p_id: id });
    if (del.error) {
      console.error("[community] 지우기 실패", del.error.message);
      return say(NOT_READY, 500);
    }
    return del.data ? Response.json({ ok: true }) : say("이미 지워진 글이에요.", 404);
  }

  return say("없는 주소예요.", 404);
}
