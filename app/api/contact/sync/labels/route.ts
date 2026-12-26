import { badShape, dbFailed, reply, syncRoute } from "@/lib/contact/server";
import { readLabel } from "@/lib/contact/sync";

/** 분류 기록 받기 (2026-12-26) — 같은 labelRef 는 처음 것만 남는다 */
export async function POST(req: Request) {
  return syncRoute(req, async (db) => {
    const l = readLabel(await req.json().catch(() => null));
    if (!l) return badShape();
    const { data, error } = await db.rpc("contact_save_label", {
      p_label_ref: l.labelRef, p_inquiry_id: l.inquiryRef, p_source: l.source, p_type: l.type, p_confidence: l.confidence,
      p_rejected: l.rejected, p_reason: l.reason, p_model_version: l.modelVersion, p_category: l.category, p_created_at: l.createdAt,
    });
    if (error) return dbFailed("분류 기록 받기", error);
    return data === "ok" ? reply({ ok: true }) : reply({ error: "unknown inquiryRef" }, 404);
  });
}
