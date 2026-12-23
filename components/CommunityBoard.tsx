"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import KeepNote from "@/components/KeepNote";
import ReportButton from "@/components/ReportButton";
import { gtagEvent } from "@/lib/gtag";
import { forgetReaction, hasReacted, rememberReaction } from "@/lib/community";
import {
  isTab, postHref, PW_MIN, rollNick, TABS, tabOfTag, tagsOf, TALK_MAX, talkDate, talkPost,
  type TabKey, type WriteResult,
} from "@/lib/talk/shared";

/**
 * 커뮤니티 (2026-12-24) — 묻고 운영자가 답하던 게시판을, 방문자끼리 이야기하는 화면으로 바꿨다.
 *
 * · 탭 4개: 공지 · 러닝 이야기 · 러닝화 이야기 · 사이트 이야기. 첫 화면은 공지. 글 수는 보여 주지 않는다
 * · 이야기 탭은 눌러 들어가지 않는다. 글 전체와 답글이 한 화면에 있고 바로 아래에서 답글을 쓴다
 * · 공지만 제목 목록 → /community/[id]. 그 화면도 이 파일이 그린다(noticeId)
 * · 읽기는 공개 열쇠로 바로, 쓰기 · 지우기 · 추천은 서버 길(/api/community/*)로
 * · data-clarity-mask: 방문 기록 도구(Microsoft Clarity)가 화면 글자를 가져가므로, 이 화면의 글자는
 *   브라우저에서 지운 뒤 보내게 한다. 글 내용을 바깥 회사로 보내지 않기로 했다(2026-12-24)
 * · 조회 실패를 글이 없는 것처럼 보이게 하지 않는다. 예시 글을 넣지 않는다
 */

type Reply = { id: string; nickname: string; body: string; created_at: string; is_operator: boolean };
type Post = {
  id: string; nickname: string; question: string; body: string | null; tag: string; created_at: string;
  likes: number | null; is_operator: boolean; deleted_at: string | null; community_comments: Reply[];
};
type Target = { type: "post" | "comment"; id: string; replies: number };

const COLS =
  "id, nickname, question, body, tag, created_at, likes, is_operator, deleted_at, community_comments(id, nickname, body, created_at, is_operator)";
const PAGE = 30;
/** 알림 주소로 들어온 글을 찾을 때 한 번에 읽는 수 */
const DEEP = 300;
const HOUR = 3600_000;

const ICON: Record<TabKey, React.ReactNode> = {
  notice: <path d="M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21a2 2 0 004 0" />,
  run: <><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V10M10 3.5h4" /></>,
  shoe: <path d="M3 18v-7l4 1.5L10 8l4.5 5.5 4.5 1a2 2 0 012 2V18z" />,
  site: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
};

const FIELD =
  "rounded-[10px] border border-[#c9cdd2] bg-white px-3 text-base text-[#171717] placeholder:text-[#5f6368] focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";
const MAIN =
  "min-h-11 shrink-0 rounded-xl bg-emerald-600 px-4 text-base font-bold text-white hover:bg-emerald-700 disabled:bg-gray-300";
const ACT = "min-h-11 pr-2.5 text-sm text-[#5f6368]";

const Op = () => <span className="rounded bg-[#171717] px-1.5 text-[13px] font-semibold text-white">운영자</span>;

/** 쓰는 만큼 늘어나는 칸 */
function Grow({ value, onChange, label, placeholder, autoFocus }: {
  value: string; onChange: (v: string) => void; label: string; placeholder: string; autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [value]);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <textarea
      ref={ref} rows={1} maxLength={TALK_MAX} value={value} aria-label={label} placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${FIELD} block w-full resize-none overflow-hidden py-[9px] leading-relaxed placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap`}
    />
  );
}

/** 글쓰기와 답글 쓰기가 같이 쓰는 칸 — 내용 · 자동 닉네임 · 비밀번호 */
function WriteForm({ label, placeholder, button, autoFocus, send, className }: {
  label: string; placeholder: string; button: string; autoFocus?: boolean; className?: string;
  send: (v: { text: string; nickname: string; password: string }) => Promise<string | null>;
}) {
  const [text, setText] = useState("");
  const [pw, setPw] = useState("");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 서버가 그린 화면과 어긋나지 않게 닉네임은 화면이 뜬 뒤에 뽑는다
  useEffect(() => setNick(rollNick()), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!text.trim()) return setError("내용을 한 줄이라도 적어 주세요.");
    if (pw.length < PW_MIN) return setError("비밀번호를 4자 이상 넣어 주세요.");
    setError("");
    setBusy(true);
    const failed = await send({ text, nickname: nick, password: pw });
    setBusy(false);
    // 실패하면 적은 내용을 지우지 않는다
    if (failed) return setError(failed);
    setText("");
    setPw("");
    setNick(rollNick(nick));
  }

  return (
    <form onSubmit={submit} className={`grid gap-2 ${className ?? ""}`}>
      <Grow value={text} onChange={setText} label={label} placeholder={placeholder} autoFocus={autoFocus} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="whitespace-nowrap">
          <b className="mr-0.5">{nick}</b>
          <button type="button" onClick={() => setNick(rollNick(nick))} className="min-h-11 px-1.5 font-semibold text-emerald-600">
            다시 뽑기
          </button>
        </span>
        <input
          type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)}
          aria-label="비밀번호, 지울 때 써요" placeholder="비밀번호 4자 이상"
          className={`${FIELD} h-11 w-[168px] min-w-0`}
        />
        <span className="ml-auto text-sm tabular-nums text-[#5f6368]">{text.length}/{TALK_MAX}</span>
        <button disabled={busy} className={MAIN}>{busy ? "올리는 중" : button}</button>
      </div>
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
      <KeepNote />
    </form>
  );
}

export default function CommunityBoard({ noticeId }: { noticeId?: string }) {
  const router = useRouter();
  /** null = 주소를 아직 안 읽음 */
  const [tab, setTab] = useState<TabKey | null>(noticeId ? "notice" : null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<"loading" | "failed" | "ok">("loading");
  const [limit, setLimit] = useState(PAGE);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [replying, setReplying] = useState<string | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(0);
  const [toast, setToast] = useState("");
  const [target, setTarget] = useState<Target | null>(null);
  const [delPw, setDelPw] = useState("");
  const [delError, setDelError] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const jump = useRef<string | null>(null);
  const seq = useRef(0);

  // 첫 화면은 공지. 알림 주소(?tab=run#post-…)로 오면 그 탭과 그 글
  useEffect(() => {
    if (noticeId) return;
    const t = new URLSearchParams(window.location.search).get("tab");
    const id = window.location.hash.match(/^#post-(.+)$/)?.[1];
    if (id) {
      jump.current = id;
      setLimit(DEEP);
      setOpen({ [id]: true });
    }
    setTab(isTab(t) ? t : "notice");
  }, [noticeId]);

  const load = useCallback(async () => {
    if (!tab) return;
    const my = ++seq.current;
    if (!supabaseConfigured) return setStatus("failed");
    const base = supabase.from("community_posts").select(COLS);
    const { data, error } = await (noticeId ? base.eq("id", noticeId) : base.in("tag", tagsOf(tab)))
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "community_comments", ascending: true })
      .limit(limit);
    if (my !== seq.current) return;
    if (error) {
      // 주소가 글번호 모양이 아니면 없는 글이다
      if (noticeId && error.code === "22P02") {
        setPosts([]);
        return setStatus("ok");
      }
      console.error("[community] 글 조회 실패", error);
      return setStatus("failed");
    }
    const rows = data as unknown as Post[];
    // 전에 나간 /community/글번호 알림이 이야기 글이면 그 탭의 그 자리로 보낸다
    if (noticeId && rows[0] && tabOfTag(rows[0].tag) !== "notice") {
      return router.replace(postHref(tabOfTag(rows[0].tag), rows[0].id));
    }
    setMore(rows.length === limit);
    // 지운 글은 답글이 있을 때만 자리를 남긴다
    setPosts(rows.filter((p) => !p.deleted_at || p.community_comments.length > 0));
    setLiked(Object.fromEntries(rows.map((p) => [p.id, hasReacted(`like:${p.id}`)])));
    setNow(Date.now());
    setStatus("ok");
  }, [tab, limit, noticeId, router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (status !== "ok" || !jump.current) return;
    const el = document.getElementById(`post-${jump.current}`);
    jump.current = null;
    if (el) el.scrollIntoView({ block: "center" });
    else setToast("찾는 글이 지워졌거나 아직 보이지 않아요");
  }, [status, posts]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function pick(k: TabKey) {
    if (noticeId) return router.push(k === "notice" ? "/community" : `/community?tab=${k}`);
    if (k === tab) return;
    window.history.replaceState(null, "", k === "notice" ? "/community" : `/community?tab=${k}`);
    setPosts([]);
    setStatus("loading");
    setLimit(PAGE);
    setReplying(null);
    setTab(k);
  }

  const done = (r: Extract<WriteResult, { ok: true }>, what: string) =>
    setToast(r.masked ? "거친 말은 가리고 올렸어요" : `${what} 올렸어요`);

  async function writePost(v: { text: string; nickname: string; password: string }) {
    const r = await talkPost<WriteResult>("post", { ...v, tab });
    if (!r.ok) return r.message;
    // 매개변수 이름은 GA4 에 등록돼 있는 from · tag 를 그대로 쓴다 (2026-09-13)
    gtagEvent("board_write_complete", { from: "community", tag: current.tag });
    done(r, "글을");
    await load();
    return null;
  }

  async function writeReply(postId: string, v: { text: string; nickname: string; password: string }) {
    const r = await talkPost<WriteResult>("comment", { ...v, postId });
    if (!r.ok) return r.message;
    gtagEvent("comment_submit", { from: "community", tag: current.tag });
    done(r, "답글을");
    setOpen((o) => ({ ...o, [postId]: true }));
    setReplying(null);
    await load();
    return null;
  }

  async function like(p: Post) {
    const on = !liked[p.id];
    const apply = (yes: boolean, n: number) => {
      setLiked((l) => ({ ...l, [p.id]: yes }));
      setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, likes: n } : x)));
      (yes ? rememberReaction : forgetReaction)(`like:${p.id}`);
    };
    const before = p.likes ?? 0;
    apply(on, Math.max(0, before + (on ? 1 : -1)));
    const r = await talkPost<{ ok: true; likes: number | null }>("like", { id: p.id, on });
    if (!r.ok) {
      apply(!on, before);
      setToast(r.message);
    } else if (typeof r.likes === "number") apply(on, r.likes);
  }

  function askDelete(t: Target) {
    setTarget(t);
    setDelPw("");
    setDelError("");
    dialog.current?.showModal();
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (!target || delBusy) return;
    if (!delPw) return setDelError("비밀번호를 넣어 주세요.");
    setDelBusy(true);
    const r = await talkPost<{ ok: true }>("delete", { type: target.type, id: target.id, password: delPw });
    setDelBusy(false);
    if (!r.ok) return setDelError(r.message);
    dialog.current?.close();
    setToast(target.type === "post" ? "글을 지웠어요" : "답글을 지웠어요");
    await load();
  }

  const current = TABS.find((t) => t.key === (tab ?? "notice"))!;
  const list = tab === "notice" && !noticeId;

  return (
    <main data-clarity-mask="true" className="mx-auto w-full max-w-3xl px-5 pb-20 text-base leading-relaxed text-[#171717] [overflow-wrap:anywhere] [word-break:keep-all]">
      {noticeId
        ? <p className="mb-2 mt-8 text-[34px] font-bold leading-[1.15]">커뮤니티</p>
        : <h1 className="mb-2 mt-8 text-[34px] font-bold leading-[1.15]">커뮤니티</h1>}
      <p>러닝, 러닝화, 이 사이트까지 편하게 이야기하는 곳이에요.</p>

      <div role="group" aria-label="이야기 종류" className="mt-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <button
              key={t.key} type="button" aria-pressed={on} onClick={() => pick(t.key)}
              className={`flex min-h-11 items-center gap-1.5 rounded-xl pl-[11px] pr-3.5 transition-[transform,box-shadow] duration-100 motion-reduce:transition-none ${
                on ? "bg-emerald-600 text-white shadow-[0_2px_0_#00543b]"
                  : "bg-[#e6f4ee] text-emerald-600 shadow-[0_2px_0_#007a5533] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#007a5533]"
              }`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[19px] w-[19px] shrink-0 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {ICON[t.key]}
              </svg>
              <b className={`whitespace-nowrap text-[15px] ${on ? "" : "text-[#171717]"}`}>{t.label}</b>
            </button>
          );
        })}
      </div>

      {tab && tab !== "notice" && (
        <WriteForm key={tab} label="글 내용" placeholder={current.placeholder} button="올리기" send={writePost}
          className="mt-3.5 rounded-[14px] bg-[#f4f5f5] p-2.5" />
      )}

      {noticeId && (
        <Link href="/community" className="mt-1.5 inline-flex min-h-11 items-center text-[#5f6368]">‹ 공지 목록으로</Link>
      )}

      {status === "loading" && <p className="py-12 text-center text-[#5f6368]">불러오는 중이에요</p>}

      {status === "failed" && (
        <div role="alert" className="py-12 text-center">
          <p className="font-semibold">글을 불러오지 못했어요</p>
          <button type="button" onClick={() => { setStatus("loading"); void load(); }} className={`${MAIN} mt-3`}>다시 불러오기</button>
        </div>
      )}

      {status === "ok" && posts.length === 0 && (
        <p className="py-12 text-center text-[#5f6368]">
          {noticeId ? "없는 글이거나 지워진 글이에요." : list ? "아직 공지가 없어요." : "아직 글이 없어요. 위 칸에 첫 이야기를 남겨 주세요."}
        </p>
      )}

      {status === "ok" && list && posts.filter((p) => !p.deleted_at).map((p) => (
        <Link key={p.id} href={postHref("notice", p.id)} className="group block border-b border-[#e5e7eb] py-4">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#5f6368]">
            <Op /><time dateTime={p.created_at}>{talkDate(p.created_at)}</time><span>답글 {p.community_comments.length}</span>
          </span>
          <strong className="mt-0.5 block text-[17px] leading-snug group-hover:text-emerald-600">{p.question.split("\n")[0]}</strong>
        </Link>
      ))}

      {status === "ok" && !list && posts.map((p) => {
        const gone = Boolean(p.deleted_at);
        const cs = open[p.id] ? p.community_comments : p.community_comments.slice(-2);
        const older = p.community_comments.length - cs.length;
        return (
          <article key={p.id} id={`post-${p.id}`} className="scroll-mt-20 border-b border-[#e5e7eb] py-[18px]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#5f6368]">
              {!gone && (p.is_operator ? <Op /> : <b className="text-[15px] text-[#171717]">{p.nickname}</b>)}
              <time dateTime={p.created_at}>{talkDate(p.created_at)}</time>
              {!gone && now - Date.parse(p.created_at) < HOUR && (
                <span className="rounded bg-[#d92d20] px-[5px] font-bold text-white">새 글</span>
              )}
            </div>
            <p className={`mb-0.5 mt-1.5 whitespace-pre-wrap text-[17px] leading-[1.7] ${gone ? "text-[#5f6368]" : ""}`}>
              {gone ? "글쓴이가 삭제한 글이에요" : [p.question, p.body].filter(Boolean).join("\n\n")}
            </p>
            <div className="flex items-center gap-1">
              {!gone && (
                <button type="button" aria-pressed={Boolean(liked[p.id])} onClick={() => like(p)}
                  className={`${ACT} ${liked[p.id] ? "font-bold !text-emerald-600" : ""}`}>
                  추천 {p.likes ?? 0}
                </button>
              )}
              <button type="button" aria-expanded={replying === p.id} onClick={() => setReplying(replying === p.id ? null : p.id)} className={ACT}>
                답글 쓰기
              </button>
              {!gone && !p.is_operator && (
                <button type="button" onClick={() => askDelete({ type: "post", id: p.id, replies: p.community_comments.length })} className={`${ACT} ml-auto !pr-0 pl-2.5`}>
                  삭제
                </button>
              )}
              {!gone && !p.is_operator && <ReportButton targetType="post" targetId={p.id} className={`${ACT} min-w-11 !pr-0 pl-2.5`} />}
            </div>
            {p.community_comments.length > 0 && (
              <div className="ml-0.5 grid gap-2.5 border-l-[3px] border-[#e5e7eb] pl-3.5">
                {older > 0 && (
                  <button type="button" onClick={() => setOpen((o) => ({ ...o, [p.id]: true }))} className="min-h-11 text-left text-sm font-semibold text-emerald-600">
                    이전 답글 {older}개 보기
                  </button>
                )}
                {cs.map((c) => (
                  <div key={c.id}>
                    <div className="flex flex-wrap items-center gap-x-2.5 text-[13px] text-[#5f6368]">
                      {c.is_operator ? <Op /> : <b className="text-[15px] text-[#171717]">{c.nickname}</b>}
                      <time dateTime={c.created_at}>{talkDate(c.created_at)}</time>
                      {!c.is_operator && (
                        <button type="button" aria-label={`${c.nickname} 답글 삭제`} onClick={() => askDelete({ type: "comment", id: c.id, replies: 0 })} className="ml-auto min-h-11 min-w-11 text-right text-sm">
                          삭제
                        </button>
                      )}
                      {!c.is_operator && <ReportButton targetType="comment" targetId={c.id} className="min-h-11 min-w-11 text-right text-sm" />}
                    </div>
                    <p className="whitespace-pre-wrap">{c.body}</p>
                  </div>
                ))}
              </div>
            )}
            {replying === p.id && (
              <WriteForm label="답글" placeholder="편하게 한마디 남겨 주세요" button="등록" autoFocus send={(v) => writeReply(p.id, v)} className="mt-2.5" />
            )}
          </article>
        );
      })}

      {status === "ok" && more && !noticeId && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="mt-4 min-h-11 w-full rounded-xl border border-[#e5e7eb] font-semibold">
          지난 글 더 보기
        </button>
      )}

      <dialog ref={dialog} aria-labelledby="del-h" className="m-auto w-[min(440px,calc(100%-2rem))] rounded-[20px] px-5 py-6 text-[#171717] backdrop:bg-black/50">
        <form onSubmit={remove} className="grid gap-3">
          <h2 id="del-h" className="text-[21px] font-bold">지울까요?</h2>
          <p>{target && target.replies > 0 ? "답글이 있어서 글 내용만 지워지고 답글은 남아요." : `지운 ${target?.type === "comment" ? "답글" : "글"}은 되돌릴 수 없어요.`}</p>
          <input type="password" autoComplete="off" value={delPw} onChange={(e) => setDelPw(e.target.value)}
            aria-label="쓸 때 넣은 비밀번호" placeholder="쓸 때 넣은 비밀번호" className={`${FIELD} h-11 w-full`} />
          {delError && <p role="alert" className="text-sm text-[#b42318]">{delError}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 flex-1 rounded-xl border border-[#e5e7eb]">취소</button>
            <button disabled={delBusy} className={`${MAIN} flex-1`}>{delBusy ? "확인하는 중" : "지우기"}</button>
          </div>
        </form>
      </dialog>

      <div role="status" className={toast ? "fixed bottom-7 left-1/2 z-[1200] w-max max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#171717] px-[18px] py-[11px] text-white" : "sr-only"}>
        {toast}
      </div>
    </main>
  );
}
