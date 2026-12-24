import { adminCookie, adminPwOk, adminReady, clientIp, isAdmin, NOT_READY, say, serverDb } from "@/lib/talk/server";
import { TALK_MAX } from "@/lib/talk/shared";

/**
 * 운영자 화면의 서버 길 (2026-12-24). 암호는 환경 변수 COMMUNITY_ADMIN_PASSWORD.
 * 원문은 여기서만 나간다. IP 와 비밀번호 섞은 값은 운영자에게도 보내지 않는다.
 */
const PAGE = 50;

type Reported = { target_type: string; target_id: string; reports: number; last_at: string; reasons: { reason: string | null; at: string }[] };

export async function GET(req: Request) {
  if (!isAdmin(req)) return say("운영자 암호가 필요해요.", 401);
  const db = serverDb();
  if (!db) return say(NOT_READY, 503);
  const q = new URL(req.url).searchParams;
  const filter = q.get("filter");
  const from = Math.max(0, Number(q.get("from")) || 0);
  // 확인 안 한 신고 수. 못 세면 0 으로 보이게 하지 않고 null 로 보낸다
  const counting = db.rpc("community_report_count").then(({ data, error }) => {
    if (error) console.error("[community] 신고 수 조회 실패", error.message);
    return error ? null : (data as { targets: number; reports: number }[])[0];
  });
  let reported: Reported[] | null = null;
  if (filter === "reports") {
    const r = await db.rpc("community_report_list", { p_from: from, p_limit: PAGE });
    if (r.error) {
      console.error("[community] 신고 목록 조회 실패", r.error.message);
      return say("신고 목록을 불러오지 못했어요.", 500);
    }
    reported = r.data as Reported[];
  }
  const base = db.from("community_private").select("target_type, target_id, nickname, original, hidden_reason, created_at");
  const { data: priv, error } = await (
    reported ? base.in("target_id", reported.map((r) => r.target_id))
    : (filter === "hidden" ? base.not("hidden_reason", "is", null) : base)
        .order("created_at", { ascending: false }).range(from, from + PAGE - 1)
  );
  if (error) {
    console.error("[community] 운영자 목록 조회 실패", error.message);
    return say(NOT_READY, 500);
  }
  const ids = (t: string) => priv.filter((r) => r.target_type === t).map((r) => r.target_id as string);
  const [p, c] = await Promise.all([
    db.from("community_posts").select("id, tag, question, body, is_operator, deleted_at, hidden_at").in("id", ids("post")),
    db.from("community_comments").select("id, post_id, body, is_operator, deleted_at, hidden_at").in("id", ids("comment")),
  ]);
  if (p.error || c.error) {
    console.error("[community] 운영자 목록 조회 실패", (p.error ?? c.error)!.message);
    return say(NOT_READY, 500);
  }
  const pub = new Map<string, { tag?: string; post_id?: string; shown: string; is_operator: boolean; deleted_at: string | null; hidden_at: string | null }>();
  for (const r of p.data) pub.set(r.id, { ...r, shown: [r.question, r.body].filter(Boolean).join("\n\n") });
  for (const r of c.data) pub.set(r.id, { ...r, shown: r.body });
  const rows = priv.map((r) => {
    const x = pub.get(r.target_id);
    const rep = reported?.find((t) => t.target_id === r.target_id && t.target_type === r.target_type);
    return {
      type: r.target_type, id: r.target_id, postId: x?.post_id ?? r.target_id, tag: x?.tag ?? null,
      nickname: r.nickname, original: r.original, shown: x?.shown ?? "", operator: x?.is_operator ?? false,
      deletedAt: x?.deleted_at ?? null, hiddenAt: x?.hidden_at ?? null,
      hiddenReason: r.hidden_reason, createdAt: r.created_at,
      report: rep ? { count: rep.reports, lastAt: rep.last_at, reasons: rep.reasons } : null,
    };
  });
  // 신고 목록은 마지막 신고가 최근인 순서
  if (reported) {
    const at = new Map(reported.map((r, i) => [r.target_id, i]));
    rows.sort((a, b) => at.get(a.id)! - at.get(b.id)!);
  }
  return Response.json({ ok: true, rows, more: (reported ?? priv).length === PAGE, reports: await counting });
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return say("요청을 읽지 못했어요.", 400);
  const db = serverDb();
  if (!db || !adminReady()) {
    console.error("[community] 운영자 화면 환경 변수가 없음 (SUPABASE_SERVICE_ROLE_KEY · COMMUNITY_ADMIN_PASSWORD)");
    return say("운영자 화면에 필요한 환경 변수가 없어요.", 503);
  }

  if (b.action === "login") {
    const ip = clientIp(req) ?? "0.0.0.0";
    const { data: open, error } = await db.rpc("community_admin_begin", { p_ip: ip });
    if (error) {
      console.error("[community] 운영자 암호 확인 실패", error.message);
      return say(NOT_READY, 500);
    }
    if (!open) return say("암호를 5번 틀려서 10분 동안 막혔어요.", 429);
    if (!adminPwOk(String(b.password ?? ""))) return say("암호가 달라요.", 403);
    await db.rpc("community_admin_ok", { p_ip: ip });
    return Response.json({ ok: true }, { headers: { "Set-Cookie": adminCookie(true) } });
  }
  if (b.action === "logout") return Response.json({ ok: true }, { headers: { "Set-Cookie": adminCookie(false) } });
  if (!isAdmin(req)) return say("운영자 암호가 필요해요.", 401);

  const text = typeof b.text === "string" ? b.text.normalize("NFC").trim() : "";
  if (b.action === "notice" || b.action === "reply") {
    if (!text) return say("내용을 적어 주세요.", 400);
    if (text.length > TALK_MAX) return say(`${TALK_MAX}자까지 쓸 수 있어요.`, 400);
  }
  const type = b.type === "comment" ? "comment" : "post";
  const own = { p_nickname: "운영자", p_text: text, p_original: text, p_ip: null, p_pw_hash: null, p_is_operator: true };
  const r =
    b.action === "notice" ? await db.rpc("community_write_post", { p_tag: "공지", ...own })
    : b.action === "reply" ? await db.rpc("community_write_comment", { p_post_id: b.id, ...own })
    : b.action === "delete" ? await db.rpc("community_delete", { p_type: type, p_id: b.id })
    : b.action === "checked" ? await db.rpc("community_report_done", { p_type: type, p_id: b.id, p_until: b.until ?? null })
    : b.action === "restore" ? await db.rpc("community_restore", { p_type: type, p_id: b.id })
    : null;
  if (!r) return say("없는 동작이에요.", 400);
  if (r.error) {
    console.error("[community] 운영자 동작 실패", r.error.message);
    return say("처리하지 못했어요. 숨긴 글에는 답글을 달 수 없어요.", 500);
  }
  // 0건이면 다른 창에서 이미 확인한 것이다
  if (b.action === "checked") return Response.json({ ok: true });
  if (b.action === "delete" && r.data) {
    // 운영자가 지웠으면 그 글의 신고도 확인한 것이다. 실패해도 목록에 남을 뿐이라 삭제는 된 것으로 답한다
    const done = await db.rpc("community_report_done", { p_type: type, p_id: b.id });
    if (done.error) console.error("[community] 신고 확인 처리 실패", done.error.message);
  }
  return r.data ? Response.json({ ok: true }) : say("이미 지워진 글이에요.", 404);
}
