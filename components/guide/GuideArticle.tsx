import { Fragment } from "react";
import Link from "next/link";
import FinderCta from "@/components/FinderCta";
import FaqSection from "@/components/FaqSection";
import ArticleJsonLd from "@/components/ArticleJsonLd";
import ArticleMeta, { AuthorNote } from "@/components/ArticleMeta";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import TableOfContents from "@/components/TableOfContents";
import { Lead, P, H2, H3, Warn, Num, KeyPoints, Steps, OneLine, Caveat, Sources, Src, Ref } from "@/components/guide/Read";
import type { GuideArticle as Entry } from "@/lib/guide/articles";
import type { Block, GuideContent } from "@/lib/guide/content";
import { pageUrl } from "@/lib/site";

/**
 * 내용 파일 가이드의 공통 틀 — 2026-11-30 확정 틀(docs/운영/가이드_틀.md, 견본 app/injury/start-running)과 같은 부품·같은 순서로 바꿨다.
 *   제목 → 날짜 한 줄(연구 N편 대조) → 3줄 요약 → 첫 문단 → 목차 → 번호 붙은 큰 질문마다 [답 → 본문·표·할 일(①②③)·주의 → 한 줄 요약]
 *   → 추천기 → FAQ → 이어서 볼 글 → 근거와 출처(접힘) → 글쓴이 → 면책
 * 바꾼 것(2026-11-07 판과 다른 점): 문장 끝 저자·연도 표시, 「저희 제안·연구로 확인」 딱지, 「근거 보기」 접힘을 그리지 않는다.
 *   cite·basis·evidence 는 내용 파일에 그대로 남는다 — 검증기(ddaiga-pipeline pipeline/verify)가 문장마다 출처를 대조하는 데 쓴다.
 *   어느 연구가 무엇을 말했는지는 글 끝 「근거와 출처」의 한 줄 설명(references[].note)이 진다.
 * 안전 정보(Warn)와 단서(Caveat)는 접지 않는다.
 */

/** **굵게** 와 [말](/내부경로) 만 해석한다. 바깥 링크는 본문에 두지 않는다(출처는 참고 문헌으로) */
function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((\/[^)\s]*)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<strong key={m.index}>{m[1]}</strong>);
    else
      parts.push(
        <Link key={m.index} href={m[3]} className="font-medium text-emerald-700 underline">
          {m[2]}
        </Link>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** 할 일 한 줄을 견본의 「① 굵은 한 줄 + 설명」으로 — 첫 문장만 굵게, 나머지는 설명 */
function step(t: string): { t: React.ReactNode; d?: React.ReactNode } {
  const m = t.match(/^(.+?[.?!])\s+(.+)$/);
  return m ? { t: <Inline text={m[1]} />, d: <Inline text={m[2]} /> } : { t: <Inline text={t} /> };
}

function BlockView({ b }: { b: Block }) {
  if ("p" in b) return <P><Inline text={b.p} /></P>;
  if ("h3" in b)
    return (
      <h3 id={b.id} className={b.id ? `${H3} scroll-mt-20` : H3}>
        <Inline text={b.h3} />
      </h3>
    );
  if ("note" in b) return <Caveat><Inline text={b.note} /></Caveat>;
  if ("todo" in b)
    return <Steps title={b.title} items={b.todo.map((it) => (it.d ? { t: <Inline text={it.t} />, d: <Inline text={it.d} /> } : step(it.t)))} />;
  if ("links" in b)
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {b.links.map((l) => (
          <Link key={l.href + l.t} href={l.href} className="rounded-full border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:border-emerald-400">
            {l.t}
          </Link>
        ))}
      </div>
    );
  if ("warn" in b)
    return (
      <Warn title={b.warn.title}>
        <ul className="list-disc space-y-1 pl-5">
          {b.warn.items.map((t, i) => (
            <li key={i}><Inline text={t} /></li>
          ))}
        </ul>
      </Warn>
    );
  if ("table" in b)
    return (
      <div className="mt-5 max-w-full overflow-x-auto [contain:inline-size]">
        <table className="w-full border-collapse text-base">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              {b.table.head.map((h, i) => (
                <th key={i} className="break-keep py-2 pr-3 font-semibold text-gray-900">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {b.table.rows.map((row, r) => (
              <tr key={r} className="border-b border-gray-100 last:border-0">
                {row.map((c, i) => (
                  <td
                    key={i}
                    className={`break-keep py-2 pr-3 align-top ${i === 0 ? "font-medium text-gray-900" : ""} ${c.t.length <= 10 ? "whitespace-nowrap" : ""}`}
                  >
                    <Inline text={c.t} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  // 근거 문단(evidence)은 견본에서 뺀 「근거 보기」 접힘이었다. 아직 남은 글이 있으면 본문 문단으로 그린다(check:geo 가 새 틀 글에서는 막는다)
  if ("evidence" in b)
    return (
      <>
        {b.evidence.map((e, i) => (
          <P key={i}><Inline text={e.t} /></P>
        ))}
      </>
    );
  return null;
}

export default function GuideArticle({ slug, entry, c, related }: { slug: string; entry: Entry; c: GuideContent; related: Entry[] }) {
  const href = `/injury/${slug}`;
  const url = pageUrl(href);
  const date = c.datePublished === null ? undefined : (c.datePublished ?? entry.published);
  const finder =
    c.finder === null ? null : (
      <FinderCta
        from={slug}
        variant={c.finder ? c.finder.variant : "inline"}
        headline={c.finder?.headline ?? "지금 발에 맞는 신발이 궁금하다면"}
        sub={c.finder ? c.finder.sub : "발볼과 발 모양, 용도를 넣으면 맞는 신발을 추려 드려요."}
      />
    );
  const finderAfter = c.finder?.after;
  return (
    <>
      <ArticleJsonLd headline={entry.title} description={entry.desc} url={url} {...(date ? { datePublished: date } : {})} />
      <BreadcrumbJsonLd trail={[["러닝 가이드", "/injury"], [c.crumb ?? entry.tag, href]]} />
      <main>
      <article className="mx-auto w-full min-w-0 max-w-2xl px-5 py-10 text-gray-800">
        <Link href="/injury" className="mb-5 inline-block text-sm text-emerald-600 hover:underline">
          ← 러닝 가이드
        </Link>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {c.badge?.href ? (
            <Link href={c.badge.href} className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {c.badge.label}
            </Link>
          ) : (
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.tagColor}`}>{c.badge?.label ?? entry.tag}</span>
          )}
        </div>
        <h1 className="break-keep text-[28px] font-bold leading-tight text-gray-900">{entry.title}</h1>
        {/* 만든 방법(c.made)은 화면에 내지 않는다 — 사이트 주인 결정(2026-11-09). 검증기·check-content 가 읽는 기록으로 남는다 */}
        <ArticleMeta href={href} compact checked={c.references.length} />

        <KeyPoints items={c.summary.map((s, i) => <Inline key={i} text={s.t} />)} />

        <Lead><Inline text={c.lead} /></Lead>

        <TableOfContents items={c.sections.map((s) => ({ id: s.id, label: s.toc ?? s.q }))} />

        {c.sections.map((s, n) => (
          <Fragment key={s.id}>
            <h2 id={s.id} className={H2}>
              <Num n={n + 1} />
              {s.q}
            </h2>
            <P><Inline text={s.answer} /></P>
            {s.blocks.map((b, i) => (
              <BlockView key={i} b={b} />
            ))}
            {s.oneLine && <OneLine><Inline text={s.oneLine} /></OneLine>}
            {finderAfter === s.id && finder}
          </Fragment>
        ))}

        {!finderAfter && finder}

        <div className="mt-14">
          <FaqSection items={c.faq.map(({ q, a }) => ({ q, a }))} />
        </div>

        {related.length > 0 && (
          <>
            <h2 id="next" className={H2}>다음에 읽을 것</h2>
            <div className="mt-4 space-y-2">
              {related.map((r) => (
                <Link
                  key={r.href}
                  href={r.href}
                  className="block rounded-xl border border-gray-200 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="text-sm font-semibold text-gray-900">{r.title} →</p>
                  <p className="mt-1 break-keep text-sm text-gray-600">{r.desc}</p>
                </Link>
              ))}
            </div>
          </>
        )}

        <Sources>
          {c.references.map((r, i) => (
            <Src key={r.id} n={i + 1}>
              <strong>{r.authors} ({r.year})</strong> {r.note}
              <Ref>
                {r.journal ? `${r.journal} · ` : ""}
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.url.includes("doi.org") ? "DOI" : r.url.includes("pmc.ncbi") ? "PMC" : "PubMed"}
                </a>
              </Ref>
            </Src>
          ))}
        </Sources>
        <AuthorNote />
        <p className="mt-3 text-xs text-gray-400">{c.disclaimer ?? "이 글은 의학적 진단을 대체하지 않아요. 통증이 이어지면 전문의와 상담하세요."}</p>
      </article>
      </main>
    </>
  );
}
