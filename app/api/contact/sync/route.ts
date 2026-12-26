import { badShape, dbFailed, reply, syncRoute } from "@/lib/contact/server";
import { readPull } from "@/lib/contact/sync";

/**
 * 가져가기 (2026-12-26) — 상담 서버가 새 문의와 이어 쓴 글을 가져간다. GET /api/contact/sync?after=<커서>&limit=<1~50>
 * 가린 사본만 나간다. 순서와 10초는 DB 함수 contact_sync_list 가 지킨다.
 */
type Row = { ref: string; kind: "inquiry" | "message"; inquiry_ref: string; subject: string | null; body: string; created_at: string; cursor: string };

export async function GET(req: Request) {
  return syncRoute(req, async (db) => {
    const q = readPull(new URL(req.url).searchParams);
    if (!q) return badShape();
    const { data, error } = await db.rpc("contact_sync_list", {
      p_after: q.after, p_after_at: q.at, p_after_id: q.id, p_limit: q.limit,
    });
    if (error) return dbFailed("가져가기", error);
    const rows = data as Row[];
    return reply({
      items: rows.map((r) => ({
        ref: r.ref, kind: r.kind, inquiryRef: r.inquiry_ref,
        ...(r.kind === "inquiry" ? { subject: r.subject } : {}),
        body: r.body, createdAt: new Date(r.created_at).toISOString(),
      })),
      nextCursor: rows.at(-1)?.cursor ?? q.after,
    });
  });
}
