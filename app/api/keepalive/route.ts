import { createClient } from "@supabase/supabase-js";
import { serverDb } from "@/lib/talk/server";
import { logDb, notInstalled } from "@/lib/contact/server";
import { CONTACT_KEEP } from "@/lib/contact/shared";

/**
 * Supabase 자동 정지 방지 (2026-09-23) — Vercel Cron 이 하루 한 번 부른다 (`vercel.json`).
 *
 * 왜: 무료 플랜은 7일간 활동이 적으면 프로젝트를 정지한다(공식 문서 확인, 2026-08 기록).
 *   2026-08 에는 게시판 한 곳만 죽었지만, 2026-09-23 부터 **신발 52 · 대회 55 · 홈**이
 *   전부 이 DB 를 읽는다. 정지되면 그 전부에 「불러오지 못했어요」가 뜬다.
 *
 * 무엇을: 가장 가벼운 읽기 하나(`community_posts` 에서 id 1개).
 *
 * ⚠️ 한계: "하루 한 번 API 읽기가 정지를 막는다"는 건 널리 쓰이는 방법이지 Supabase 가
 *    보장한 조건이 아니다(정지 판정 기준은 공개되지 않음). 막히지 않으면 대시보드에서 직접 재개.
 *
 * 읽기는 브라우저에 이미 노출된 anon 키·URL 을 그대로 쓴다.
 *
 * 2026-12-24: 커뮤니티의 5년 지난 원문과 IP 지우기를 여기에 붙였다(hyun 님 결정, 새 서비스 없이 하루 한 번).
 * DB 함수 community_purge_old() 가 5년 지난 줄만 지운다. 누가 이 주소를 여러 번 불러도 결과가 같다.
 * 2026-12-26: 문의의 오래된 IP, 비밀번호 값, 원문 지우기(contact_purge_old)도 여기서 부른다. 기간은 CONTACT_KEEP.
 * `CRON_SECRET` 을 Vercel 에 설정하면 그때부터는 Cron 호출만 받는다.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return Response.json({ ok: false, reason: "supabase env missing" }, { status: 500 });
  }

  const started = Date.now();
  const { error } = await createClient(url, key).from("community_posts").select("id").limit(1);
  const ms = Date.now() - started;

  if (error) {
    // 실패를 성공으로 찍지 않는다 — Vercel Cron 로그에서 500 으로 보여야 정지를 알아챈다
    console.error("[keepalive] Supabase 조회 실패", error);
    return Response.json({ ok: false, error: error.message, code: error.code, ms }, { status: 500 });
  }

  // 지우기가 실패해도 정지 방지 읽기는 이미 됐다. 그래도 Cron 로그에 보이게 500 으로 낸다
  const db = serverDb();
  if (!db) return Response.json({ ok: true, ms, purged: null, reason: "service key missing" });
  // 한쪽이 실패해도 다른 쪽은 지운다
  const purge = await db.rpc("community_purge_old");
  const contact = await db.rpc("contact_purge_old", { p_ip_days: CONTACT_KEEP.ipDays, p_raw_years: CONTACT_KEEP.rawYears });
  // 문의 SQL 을 아직 안 돌렸으면 지울 것도 없다. 실패로 세지 않는다
  const contactFailed = contact.error && !notInstalled(contact.error);
  if (contactFailed) logDb("오래된 문의 정보 지우기", contact.error!);
  if (purge.error) {
    console.error("[keepalive] 커뮤니티 5년 지난 원문 지우기 실패", purge.error);
    return Response.json({ ok: false, step: "purge", ms }, { status: 500 });
  }
  if (contactFailed) return Response.json({ ok: false, step: "contact purge", ms }, { status: 500 });
  return Response.json({ ok: true, ms, purged: purge.data, contactPurged: contact.error ? null : contact.data });
}
