"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabaseConfigured } from "@/lib/supabase";
import { gtagEvent } from "@/lib/gtag";
import { PW_MIN, rollNick, TABS, TALK_MAX, talkPost, type TalkTab, type WriteResult } from "@/lib/talk/shared";

/**
 * 글 안에서 바로 질문하는 입력창 — 2026-09-06
 *
 * 왜 별도 페이지가 아니라 글 안인가
 * ────────────────────────────────
 * `/community`는 **두 달 넘게 질문 0건**이었다. 페이지가 고장난 게 아니다 —
 * 라이브에서 확인했고 "아직 질문이 없어요"(조회 성공 + 0건)를 정상 출력한다.
 *
 * 문제는 **거리**다. 네이버 검색 유입 46명이 도착하는 곳은 `/injury/*`이고,
 * 거기서 Q&A로 가려면 **클릭 한 번**이 필요하다. 그 한 번에서 대부분을 잃는다.
 *
 * 그래서 질문창을 사람이 이미 서 있는 자리로 옮긴다. **클릭 0회로 질문이 된다.**
 *
 * ⚠️ 2026-09-15 — **위 「거리」 가설은 반증됐다.**
 * 거리를 0으로 만든 뒤 GA4 28일 `inline_ask_submit` **0건**이었다.
 * 거리를 없앴는데도 0이면 거리가 원인이 아니었다는 뜻이다. 그 반증이 데이터에 이미
 * 있었는데 아무도 그렇게 읽지 않았다.
 *
 * 남은 후보는 **형식**이다. 기본 문구가 *"궁금한 게 남았나요?"* + *"예) 평발인데…"* 라
 * **질문이 있는 사람만 통과시켰다.** 글을 보고 드는 생각은 대개 "도움 됐어요" ·
 * "이건 틀린 것 같은데" · "○○도 다뤄주세요" 인데 쓸 자리가 없었다.
 * 그래서 기본값을 자유게시판 문구로 바꿨다 — **이 기본값 하나가 호출하는 18개 페이지를
 * 한 번에 바꾼다.**
 *
 * 소거법으로 남은 것이지 직접 증명된 원인은 아니다. 바꿔도 0건일 수 있다.
 * (2026-09-17: 「10/13 에 3건 이상이면 형식이 원인, 0건이면 접는다」던 판정일은 폐기했다.
 *  월 100명대에서 글 0~3건은 우연으로도 갈린다. 게시판 유지 여부는 성공 사례 기준으로 판단한다
 *  — `docs/운영/유입_설정_기준선.md` §0.)
 *
 * 이 저장소가 금지한 것 (반드시 지킬 것)
 * ─────────────────────────────────────
 * 2026-08에 홈 Q&A에 **하드코딩된 가짜 질문 5건**이 있었고, 그게 백엔드 사망을
 * 두 달간 가렸다. 실패·빈 상태·정상이 화면에서 전부 같아 보였기 때문이다.
 *
 *   · **예시 데이터를 절대 넣지 않는다.**
 *   · **실패를 성공처럼 보이게 하지 않는다.** 등록 실패는 실패라고 말하고 입력을 보존한다.
 *   · 미설정(`supabaseConfigured === false`)이면 **입력창을 아예 렌더하지 않는다** —
 *     눌러도 안 되는 버튼을 보여주는 게 더 나쁘다.
 *
 * 2026-12-24: 서버 길(/api/community/post)로 옮겼다. 닉네임은 자동으로 붙고 비밀번호를 받는다.
 * 어느 탭에 올릴지는 `tab` 으로 정한다. 어느 화면에서 왔는지는 GA 이벤트의 `from` 으로 가른다.
 */

export default function InlineAsk({
  from,
  tab,
  heading = "이 글, 어땠어요?",
  placeholder = "도움이 됐는지 / 틀린 것 같은 부분 / 다뤄줬으면 하는 주제 — 뭐든 좋아요",
}: {
  /** 출처 페이지 슬러그. GA에서 어느 글이 질문을 만드는지 가른다 */
  from: string;
  /** 커뮤니티의 어느 탭에 올릴지 */
  tab: TalkTab;
  heading?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [pw, setPw] = useState("");
  const [nick, setNick] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "held">("idle");
  const [error, setError] = useState("");
  /** `board_write_start` 는 한 번만 보낸다. */
  const started = useRef(false);
  // 서버가 그린 화면과 어긋나지 않게 닉네임은 화면이 뜬 뒤에 뽑는다
  useEffect(() => setNick(rollNick()), []);

  // 설정이 안 됐으면 아무것도 그리지 않는다.
  // 눌러도 안 되는 입력창은 없는 것만 못하다.
  if (!supabaseConfigured) return null;

  const { tag, label } = TABS.find((t) => t.key === tab)!;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    if (!text.trim()) return setError("내용을 한 줄이라도 적어 주세요.");
    if (pw.length < PW_MIN) return setError("비밀번호를 4자 이상 넣어 주세요.");
    setState("sending");
    setError("");
    const r = await talkPost<WriteResult>("post", { tab, text, nickname: nick, password: pw });
    if (!r.ok) {
      // **입력을 지우지 않는다.** 다시 치게 만들면 그 사람은 떠난다.
      setState("idle");
      return setError(r.message);
    }
    setState(r.held ? "held" : "done");
    setText("");
    setPw("");
    setNick(rollNick(nick));
    // `inline_ask_submit` 은 **그대로 둔다** — 0건 기준선과 이어서 봐야 한다.
    gtagEvent("inline_ask_submit", { from, tag });
    gtagEvent("board_write_complete", { from, tag });
  }

  if (state === "done" || state === "held") {
    return (
      <section className="my-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="font-medium text-emerald-900">
          {state === "held" ? "글을 받았어요. 운영자가 확인한 뒤 보여요." : "글이 올라갔어요."}
        </p>
        {state === "done" && <p className="mt-1 text-sm leading-relaxed text-emerald-800">커뮤니티의 {label} 탭에서 볼 수 있어요.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/community?tab=${tab}`}
            className="flex min-h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            커뮤니티 보기
          </Link>
          <button
            onClick={() => setState("idle")}
            className="min-h-11 rounded-lg border border-emerald-300 px-4 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            하나 더 남기기
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="my-8 rounded-2xl border border-gray-200 bg-gray-50 p-5">
      <h2 className="mb-1 text-base font-bold text-gray-900">{heading}</h2>
      <p className="mb-3 text-sm text-gray-500">가입 없이 쓸 수 있고, 커뮤니티의 {label} 탭에 올라가요.</p>

      <form onSubmit={submit} className="grid gap-2">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (!started.current && e.target.value.trim()) {
              started.current = true;
              gtagEvent("board_write_start", { from, tag });
            }
          }}
          placeholder={placeholder}
          maxLength={TALK_MAX}
          aria-label="남길 내용"
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base focus:border-emerald-500 focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-full whitespace-nowrap text-sm">
            <b>{nick}</b>
            <button type="button" onClick={() => setNick(rollNick(nick))} className="min-h-11 px-1.5 font-semibold text-emerald-600">
              다시 뽑기
            </button>
          </span>
          <input
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="비밀번호 4자 이상"
            aria-label="비밀번호, 글을 지울 때 써요"
            className="h-11 w-32 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-emerald-500 focus:outline-none"
          />
          <span className="text-sm tabular-nums text-gray-500">{text.length}/{TALK_MAX}</span>
          <button
            type="submit"
            disabled={state === "sending"}
            className="min-h-11 shrink-0 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:bg-gray-300"
          >
            {state === "sending" ? "올리는 중" : "올리기"}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <p className="text-xs text-gray-400">
          개인정보는 적지 마세요. 의료 상담이 아니고, 통증이 계속되면 병원 진료를 권해요.
        </p>
      </form>
    </section>
  );
}
