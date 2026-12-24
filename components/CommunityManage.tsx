"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { postHref, tabOfTag, TALK_MAX, talkDate, talkPost } from "@/lib/talk/shared";

/** 커뮤니티 운영자 화면 (2026-12-24) — 공지 쓰기 · 운영자 답글 · 삭제 · 원문 보기 · 되살리기 · 신고 확인. IP 는 여기에도 오지 않는다 */

type Row = {
  type: "post" | "comment"; id: string; postId: string; tag: string | null; nickname: string; original: string; shown: string;
  operator: boolean; deletedAt: string | null; hiddenAt: string | null; hiddenReason: string | null; createdAt: string;
  report: { count: number; lastAt: string; reasons: { reason: string | null; at: string }[] } | null;
};
const FILTERS = [["all", "전체"], ["reports", "신고"], ["hidden", "숨긴 글"]] as const;
type Filter = (typeof FILTERS)[number][0];

const MAIN = "min-h-11 rounded-xl bg-emerald-600 px-4 font-bold text-white hover:bg-emerald-700 disabled:bg-gray-300";
const SUB = "min-h-11 rounded-xl border border-gray-300 px-3 text-sm font-semibold";
const FIELD = "w-full rounded-[10px] border border-[#c9cdd2] bg-white px-3 py-[9px]";

export default function CommunityManage() {
  const [state, setState] = useState<"loading" | "locked" | "open" | "failed">("loading");
  const [filter, setFilter] = useState<Filter>("all");
  const [rows, setRows] = useState<Row[]>([]);
  const [more, setMore] = useState(false);
  /** 확인 안 한 신고. null = 못 셈 */
  const [open, setOpen] = useState<{ targets: number; reports: number } | null>({ targets: 0, reports: 0 });
  const [pw, setPw] = useState("");
  const [notice, setNotice] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async (from = 0) => {
    try {
      const r = await fetch(`/api/community/manage?filter=${filter}&from=${from}`, { cache: "no-store" });
      if (r.status === 401) return setState("locked");
      const d = (await r.json()) as { ok: boolean; rows: Row[]; more: boolean; reports: { targets: number; reports: number } | null; message?: string };
      if (!d.ok) {
        setMsg(d.message ?? "");
        return setState("failed");
      }
      setRows((old) => (from ? [...old, ...d.rows] : d.rows));
      setMore(d.more);
      setOpen(d.reports);
      setState("open");
    } catch (e) {
      console.error("[community] 운영자 목록 실패", e);
      setState("failed");
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(body: Record<string, unknown>, ok: string) {
    if (busy) return false;
    setBusy(true);
    const r = await talkPost<{ ok: true }>("manage", body);
    setBusy(false);
    setMsg(r.ok ? ok : r.message);
    if (r.ok) await load();
    return r.ok;
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-20 text-base leading-relaxed text-[#171717] [overflow-wrap:anywhere] [word-break:keep-all]">
      <h1 className="mb-2 mt-8 text-[28px] font-bold leading-tight">커뮤니티 운영</h1>
      <p role="status" className="min-h-6 text-sm text-[#5f6368]">{msg}</p>

      {state === "loading" && <p className="py-12 text-center text-[#5f6368]">불러오는 중이에요</p>}
      {state === "failed" && (
        <div className="py-12 text-center">
          <p className="font-semibold">목록을 불러오지 못했어요</p>
          <button type="button" onClick={() => load()} className={`${MAIN} mt-3`}>다시 불러오기</button>
        </div>
      )}

      {state === "locked" && (
        <form className="mt-2 grid max-w-sm gap-3" onSubmit={async (e) => {
          e.preventDefault();
          if (await act({ action: "login", password: pw }, "")) setPw("");
        }}>
          <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="운영자 암호" placeholder="운영자 암호" className={FIELD} />
          <button disabled={busy || !pw} className={MAIN}>열기</button>
        </form>
      )}

      {state === "open" && (
        <>
          {open === null && <p role="alert" className="mb-3 text-sm text-[#b42318]">신고 수를 불러오지 못했어요.</p>}
          {open !== null && open.reports > 0 && (
            <button type="button" onClick={() => setFilter("reports")}
              className="mb-3 min-h-11 w-full rounded-xl bg-[#d92d20] px-4 py-2 text-left font-bold text-white">
              확인 안 한 신고 {open.reports}건 (글과 답글 {open.targets}개)
            </button>
          )}
          <form className="grid gap-2 rounded-[14px] bg-[#f4f5f5] p-2.5" onSubmit={async (e) => {
            e.preventDefault();
            if (await act({ action: "notice", text: notice }, "공지를 올렸어요")) setNotice("");
          }}>
            <textarea rows={4} maxLength={TALK_MAX} value={notice} onChange={(e) => setNotice(e.target.value)} aria-label="공지 내용" placeholder="공지 쓰기. 첫 줄이 목록에 제목으로 보여요" className={FIELD} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm tabular-nums text-[#5f6368]">{notice.length}/{TALK_MAX}</span>
              <button disabled={busy || !notice.trim()} className={MAIN}>공지 올리기</button>
            </div>
          </form>

          <div role="group" aria-label="목록 고르기" className="mt-5 flex flex-wrap gap-2">
            {FILTERS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
                className={`min-h-11 rounded-xl px-3.5 text-[15px] font-bold ${filter === k ? "bg-emerald-600 text-white" : "bg-[#e6f4ee]"}`}>
                {label}
              </button>
            ))}
            <button type="button" className={`${SUB} ml-auto`} onClick={() => { setRows([]); void act({ action: "logout" }, "잠갔어요"); }}>잠그기</button>
          </div>

          {rows.length === 0 && <p className="py-12 text-center text-[#5f6368]">{filter === "reports" ? "확인할 신고가 없어요." : "해당하는 글이 없어요."}</p>}
          {rows.map((r) => {
            const label = r.type === "post" ? r.tag ?? "글" : "답글";
            return (
              <article key={r.id} className="border-b border-[#e5e7eb] py-4">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#5f6368]">
                  <b className="text-[15px] text-[#171717]">{r.nickname}</b><span>{label}</span><span>{talkDate(r.createdAt)}</span>
                  {r.deletedAt && <span className="rounded bg-gray-200 px-1.5 font-semibold text-gray-800">지움</span>}
                  {r.hiddenAt && !r.deletedAt && <span className="rounded bg-[#d92d20] px-1.5 font-semibold text-white">숨김</span>}
                  {r.report && <span className="rounded bg-[#d92d20] px-1.5 font-semibold text-white">신고 {r.report.count}건</span>}
                </div>
                {r.hiddenReason && <p className="mt-1 text-sm text-[#b42318]">{r.hiddenReason}</p>}
                <p className="mt-1 whitespace-pre-wrap">{r.deletedAt ? "화면에서는 지워졌어요" : r.shown}</p>
                {(r.deletedAt || r.shown !== r.original) && (
                  <details className="mt-1">
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-emerald-600">원문 보기</summary>
                    <p className="whitespace-pre-wrap rounded-lg bg-[#f4f5f5] p-3">{r.original}</p>
                  </details>
                )}
                {r.report && (
                  <ul aria-label="신고 이유" className="mt-2 grid gap-1 rounded-lg bg-[#fef3f2] p-3 text-sm">
                    {r.report.reasons.map((x, i) => (
                      <li key={i} className="flex flex-wrap gap-x-2.5">
                        <time dateTime={x.at} className="text-[#5f6368]">{talkDate(x.at)}</time>
                        <span>{x.reason || "이유를 적지 않았어요"}</span>
                      </li>
                    ))}
                    {r.report.count > r.report.reasons.length && <li className="text-[#5f6368]">이전 신고 {r.report.count - r.report.reasons.length}건 더 있음</li>}
                  </ul>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.report && (
                    <button type="button" disabled={busy} className={SUB} onClick={() => act({ action: "checked", type: r.type, id: r.id, until: r.report!.lastAt }, "신고를 확인했어요")}>
                      확인했어요
                    </button>
                  )}
                  {!r.deletedAt && r.hiddenAt && (
                    <button type="button" disabled={busy} className={SUB} onClick={() => act({ action: "restore", type: r.type, id: r.id }, "되살렸어요")}>
                      되살리기
                    </button>
                  )}
                  {!r.hiddenAt && (
                    <button type="button" className={SUB} onClick={() => { setReplyTo(replyTo === r.id ? null : r.id); setReply(""); }}>운영자로 답글</button>
                  )}
                  {r.type === "post" && r.tag && !r.hiddenAt && !r.deletedAt && (
                    <Link href={postHref(tabOfTag(r.tag), r.id)} className={`${SUB} inline-flex items-center`}>화면에서 보기</Link>
                  )}
                  {!r.deletedAt && (
                    <button type="button" disabled={busy} className={`${SUB} text-[#b42318]`} onClick={() => {
                      if (window.confirm("화면에서 지울까요? 원문은 남아요.")) void act({ action: "delete", type: r.type, id: r.id }, "지웠어요");
                    }}>삭제</button>
                  )}
                </div>
                {replyTo === r.id && (
                  <form className="mt-2 grid gap-2" onSubmit={async (e) => {
                    e.preventDefault();
                    if (await act({ action: "reply", id: r.postId, text: reply }, "답글을 올렸어요")) setReplyTo(null);
                  }}>
                    <textarea rows={2} maxLength={TALK_MAX} value={reply} onChange={(e) => setReply(e.target.value)} aria-label="운영자 답글" className={FIELD} />
                    <button disabled={busy || !reply.trim()} className={`${MAIN} justify-self-end`}>등록</button>
                  </form>
                )}
              </article>
            );
          })}
          {more && <button type="button" onClick={() => load(rows.length)} className={`${SUB} mt-4 w-full`}>더 보기</button>}
        </>
      )}
    </main>
  );
}
