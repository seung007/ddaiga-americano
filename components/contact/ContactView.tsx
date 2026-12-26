"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BODY_MAX, contactPost, PW_MAX, showCode, talkDate, type ContactThread } from "@/lib/contact/shared";
import { Field, FIELD, H1, LINK, MAIN, PAGE, Problem, SUB } from "./ui";

/**
 * 내 문의 보기 (2026-12-26) — 문의 번호와 비밀번호를 넣으면 문의와 답이 보이고 이어 쓸 수 있다.
 * 비밀번호는 이 화면이 떠 있는 동안만 들고 있고 주소나 저장소에 남기지 않는다. 새로 고치면 다시 넣는다.
 */
type Result = { inquiry: ContactThread | null };

const bubble = (mine: boolean) => `rounded-[14px] px-4 py-3 ${mine ? "bg-[#f4f5f5]" : "border border-emerald-600 bg-white"}`;

export default function ContactView() {
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [data, setData] = useState<ContactThread | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState<"" | "view" | "more">("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const opened = Boolean(data);

  useEffect(() => {
    if (!opened) return;
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [opened]);

  async function view(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (!code.trim() || !pw) return setError("문의 번호와 비밀번호를 넣어 주세요.");
    setError("");
    setNote("");
    setBusy("view");
    const r = await contactPost<Result>("view", { code, password: pw });
    setBusy("");
    if (!r.ok) return setError(r.message);
    if (data) setNote("새로 불러왔어요");
    setData(r.inquiry);
  }

  async function more(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!body.trim()) return setError("내용을 한 줄이라도 적어 주세요.");
    setError("");
    setNote("");
    setBusy("more");
    const r = await contactPost<Result>("more", { code, password: pw, body });
    setBusy("");
    // 실패하면 적은 내용을 지우지 않는다
    if (!r.ok) return setError(r.message);
    setBody("");
    if (r.inquiry) setData(r.inquiry);
    setNote(r.inquiry ? "이어 쓴 글을 보냈어요" : "이어 쓴 글을 보냈어요. 다시 불러오기를 누르면 보여요");
  }

  if (!data) {
    return (
      <main className={PAGE}>
        <h1 className={H1}>내 문의 보기</h1>
        <p>연락처는 적지 않아도 돼요. 답은 이 화면에서 볼 수 있어요.</p>
        <form onSubmit={view} className="mt-6 grid gap-5" noValidate>
          <Field id="view-code" label="문의 번호">
            <input id="view-code" value={code} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345"
              onChange={(e) => setCode(e.target.value)} className={`${FIELD} h-12 uppercase tabular-nums placeholder:normal-case`} />
          </Field>
          <Field id="view-pw" label="비밀번호">
            <input id="view-pw" type="password" value={pw} maxLength={PW_MAX} autoComplete="off"
              onChange={(e) => setPw(e.target.value)} className={`${FIELD} h-12`} />
          </Field>
          <Problem>{error}</Problem>
          <button disabled={busy !== ""} className={MAIN}>{busy ? "찾는 중" : "문의 보기"}</button>
        </form>
        <Link href="/contact" className={`${LINK} mt-4`}>새 문의 쓰기</Link>
      </main>
    );
  }

  const closed = data.status === "closed";
  // 달렸던 답을 운영자가 지웠을 수 있어서, 보이는 답이 있는지로 말한다
  const answered = data.thread.some((t) => t.from === "operator");
  return (
    <main className={PAGE}>
      <h1 ref={top} tabIndex={-1} className="mb-2 mt-8 text-[26px] font-bold leading-snug outline-none">{data.subject}</h1>
      <p className="flex flex-wrap items-center gap-x-3 text-[15px] text-[#5f6368]">
        <b className="text-emerald-600">{closed ? "끝난 문의예요" : answered ? "답이 달렸어요" : "접수했어요"}</b>
        <span className="tabular-nums">문의 번호 {showCode(data.code)}</span>
      </p>

      <ol className="mt-5 grid gap-3">
        {[{ from: "me" as const, body: data.body, at: data.createdAt, edited: false }, ...data.thread].map((t, i) => (
          <li key={`${t.at}-${i}`} className={bubble(t.from === "me")}>
            <p className="flex flex-wrap items-center gap-x-2.5 text-sm text-[#5f6368]">
              <b className={t.from === "me" ? "text-[#171717]" : "text-emerald-600"}>{t.from === "me" ? "내 글" : "운영자"}</b>
              <time dateTime={t.at} className="tabular-nums">{talkDate(t.at)}</time>
              {t.edited && <span>고친 답이에요</span>}
            </p>
            <p className="mt-1 whitespace-pre-wrap leading-[1.7]">{t.body}</p>
          </li>
        ))}
      </ol>

      <button type="button" onClick={() => void view()} disabled={busy !== ""} className={`${SUB} mt-4 w-full`}>
        {busy === "view" ? "불러오는 중" : "다시 불러오기"}
      </button>
      <p role="status" className="mt-2 min-h-6 text-center text-[15px] text-[#5f6368]">{note}</p>

      {closed ? (
        <>
          <Problem>{error}</Problem>
          <p className="mt-2">끝난 문의라 이어 쓸 수 없어요. 더 물어볼 것이 있으면 새 문의로 남겨 주세요.</p>
          <Link href="/contact" className={LINK}>새 문의 쓰기</Link>
        </>
      ) : (
        <form onSubmit={more} className="mt-2 grid gap-3" noValidate>
          <Field id="more-body" label="이어 쓰기" hint={`${body.length}/${BODY_MAX}`}>
            <textarea id="more-body" value={body} maxLength={BODY_MAX} rows={4}
              onChange={(e) => setBody(e.target.value)} className={`${FIELD} resize-y py-2.5 leading-relaxed`} />
          </Field>
          <Problem>{error}</Problem>
          <button disabled={busy !== ""} className={MAIN}>{busy === "more" ? "보내는 중" : "보내기"}</button>
        </form>
      )}
    </main>
  );
}
