import { badShape, dbFailed, reply, syncRoute } from "@/lib/contact/server";
import { maskContacts } from "@/lib/contact/mask";
import { readReply } from "@/lib/contact/sync";

/** 답 받기 (2026-12-26) — 같은 답이 두 번 오거나 순서가 바뀌어 와도 결과가 같다. 판정은 DB 함수 contact_save_reply 가 한다 */
export async function POST(req: Request) {
  return syncRoute(req, async (db) => {
    const r = readReply(await req.json().catch(() => null));
    if (!r) return badShape();
    const { data, error } = await db.rpc("contact_save_reply", {
      p_reply_ref: r.replyRef, p_inquiry_id: r.inquiryRef, p_body: r.body, p_body_masked: maskContacts(r.body),
      p_created_at: r.createdAt, p_edited_at: r.editedAt, p_deleted: r.deleted, p_status: r.status,
    });
    if (error) return dbFailed("답 받기", error);
    if (data === "unknown") return reply({ error: "unknown inquiryRef" }, 404);
    // 같은 replyRef 가 다른 문의에 이미 있다
    return data === "ok" ? reply({ ok: true }) : badShape();
  });
}
