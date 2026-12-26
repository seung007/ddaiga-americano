"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BODY_MAX, contactPost, PW_MAX, PW_MIN, showCode, SUBJECT_MAX } from "@/lib/contact/shared";
import { Field, FIELD, H1, LINK, MAIN, PAGE, Problem, SUB } from "./ui";

/** 문의 쓰기 (2026-12-26) — 제목, 내용, 비밀번호. 보내면 문의 번호를 보여 준다 */
export default function ContactForm() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState<"" | "ok" | "failed">("");
  const done = useRef<HTMLHeadingElement>(null);

  // 화면이 통째로 바뀌므로 읽던 자리도 번호로 옮긴다
  useEffect(() => {
    if (!code) return;
    window.scrollTo(0, 0);
    done.current?.focus({ preventScroll: true });
  }, [code]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!subject.trim()) return setError("제목을 적어 주세요.");
    if (!body.trim()) return setError("내용을 한 줄이라도 적어 주세요.");
    if (pw.length < PW_MIN) return setError("비밀번호를 4자 이상 넣어 주세요.");
    setError("");
    setBusy(true);
    const r = await contactPost<{ code: string }>("write", { subject, body, password: pw });
    setBusy(false);
    // 실패하면 적은 내용을 지우지 않는다
    if (!r.ok) return setError(r.message);
    setCode(r.code);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(showCode(code));
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  }

  if (code) {
    return (
      <main className={PAGE}>
        <h1 ref={done} tabIndex={-1} className={`${H1} outline-none`}>문의를 보냈어요</h1>
        <p>아래 문의 번호를 꼭 적어 두세요. 번호와 비밀번호가 둘 다 있어야 답을 볼 수 있고, 잊으면 다시 찾을 수 없어요.</p>
        <div className="mt-6 rounded-[14px] bg-[#f4f5f5] px-5 py-6 text-center">
          <p className="text-[15px] text-[#5f6368]">문의 번호</p>
          <p className="mt-1 select-all text-[32px] font-bold leading-tight tracking-wide tabular-nums">{showCode(code)}</p>
          <button type="button" onClick={copy} className={`${SUB} mt-4`}>번호 복사하기</button>
          <p role="status" className="mt-2 text-[15px] text-[#5f6368]">
            {copied === "ok" ? "복사했어요" : copied === "failed" ? "복사가 안 됐어요. 번호를 직접 적어 주세요." : ""}
          </p>
        </div>
        <Link href="/contact/view" className={`${LINK} mt-6`}>내 문의 보기</Link>
      </main>
    );
  }

  return (
    <main className={PAGE}>
      <h1 className={H1}>문의하기</h1>
      <p>연락처는 적지 않아도 돼요. 답은 내 문의 보기에서 볼 수 있어요.</p>
      <Link href="/contact/view" className={LINK}>내 문의 보기</Link>
      <form onSubmit={submit} className="mt-5 grid gap-5" noValidate>
        <Field id="contact-subject" label="제목">
          <input id="contact-subject" value={subject} maxLength={SUBJECT_MAX} autoComplete="off" enterKeyHint="next"
            onChange={(e) => setSubject(e.target.value)} className={`${FIELD} h-12`} />
        </Field>
        <Field id="contact-body" label="내용" hint={`${body.length}/${BODY_MAX}`}>
          <textarea id="contact-body" value={body} maxLength={BODY_MAX} rows={8}
            onChange={(e) => setBody(e.target.value)} className={`${FIELD} resize-y py-2.5 leading-relaxed`} />
        </Field>
        <Field id="contact-pw" label="비밀번호" hint="4자 이상">
          <input id="contact-pw" type="password" value={pw} maxLength={PW_MAX} autoComplete="new-password" aria-describedby="contact-pw-hint"
            onChange={(e) => setPw(e.target.value)} className={`${FIELD} h-12`} />
        </Field>
        <Problem>{error}</Problem>
        <button disabled={busy} className={MAIN}>{busy ? "보내는 중" : "보내기"}</button>
      </form>
    </main>
  );
}
