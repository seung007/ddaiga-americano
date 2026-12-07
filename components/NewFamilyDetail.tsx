import Link from "next/link";
import ShoeThumb from "@/components/ShoeThumb";
import ShoeHeading from "@/components/ShoeHeading";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import { isTrail, sourceLabel, type AutoEntry } from "@/lib/shoes/auto";
import { won } from "@/lib/shoes/labels";
import { autoImageSrc, photoOf } from "@/lib/shoes/photos";

/**
 * 분류 전 새 계열 상세 (2026-12-02 hyun 님 결정: 목록·상세·신발 수에는 넣고 추천에서만 뺀다)
 *
 * 수집기가 공식몰에서 읽은 값(가격·무게·앞뒤 굽 차이·사진·상품 주소)만 보인다. 쿠션·안정성·용도·발볼은
 * 분류할 근거가 없어 칸을 만들지 않는다 — 빈 칸에 짐작을 채우지 않는다(AGENTS.md 「모르면 모른다고 적는다」).
 * 모양은 /shoes/[id] 머리 부분과 같은 틀을 쓴다(디자인을 새로 만들지 않는다).
 * 2026-12-03: 칸이 빈 신발 — 무게·드롭은 「—」, 가격 없으면 가격 줄을 빼고, 사진 없으면 ShoeThumb 의 사진 없음 그림.
 *   KREAM 주소면 「공식몰」 대신 「KREAM」으로 적는다. 트레일은 「트레일」 표시.
 */
const GENDER_KO = { male: "남성", female: "여성", unisex: "공용" } as const;

function host(u: string): string {
  try {
    return new URL(u).host;
  } catch {
    return u;
  }
}

export function TrailTag() {
  return <span className="rounded-full border border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-700">트레일</span>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 px-4 py-2.5 text-sm">
      <dt className="w-24 shrink-0 font-medium text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 text-gray-800">{children}</dd>
    </div>
  );
}

export default function NewFamilyDetail({ s }: { s: AutoEntry & { id: string } }) {
  const name = `${s.brand} ${s.model}`;
  const src = sourceLabel(s);
  return (
    <>
      <BreadcrumbJsonLd trail={[["러닝화", "/shoes"], [name, `/shoes/${s.id}`]]} />
      <main className="pb-24 text-gray-800 md:pb-0">
        <div className="mx-auto max-w-5xl px-6 pt-8 md:pt-12">
          <Link href="/shoes" className="mb-4 inline-flex min-h-11 items-center text-sm text-emerald-600 hover:underline">
            ← 러닝화 목록
          </Link>
          <header className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
            <div className="grid aspect-[4/3] w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-gray-50 p-6 md:w-[55%] md:p-10">
              {/* 2026-12-07: 공식몰 옆모습 사진을 다듬어 둔 게 있으면 그것(목록·홈 사진과 같은 방식), 없으면 공식몰 주소 사진 */}
              {(() => {
                const ph = photoOf(s.id);
                return ph ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/shoes/photo/${s.id}.webp`} alt={name} width={ph.w} height={ph.h} className="h-auto max-h-full w-full object-contain" />
                ) : (
                  <ShoeThumb src={autoImageSrc(s.id, s.imageUrl)} alt={name} model={s.model} className="h-full w-full" />
                );
              })()}
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm text-gray-500">
                {s.brand}
                {isTrail(s) && <TrailTag />}
              </p>
              <ShoeHeading brand={s.brand} model={s.model} />
              {s.priceKrw !== undefined && (
                <p className="mt-2 text-xl text-gray-800">
                  {won(s.priceKrw)}{" "}
                  <span className="text-sm text-gray-500">
                    {src === "KREAM" ? "KREAM 표기 가격" : "공식몰 정가"} · {s.checkedAt} 자동 확인
                  </span>
                </p>
              )}
            </div>
          </header>
        </div>
        <article className="mx-auto max-w-5xl px-6 pb-12 [&>*]:max-w-2xl">
          <p className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
            {src === "KREAM" ? "KREAM 상품 페이지" : "공식몰 러닝 목록"}에서 {s.checkedAt} 자동으로 확인한 새 신발이에요.{" "}
            {isTrail(s) ? "트레일 신발이라 " : "쿠션·안정성·용도를 아직 분류하지 않아서 "}신발 찾기 추천에는 넣지 않았어요.
          </p>
          <dl className="mt-6 divide-y divide-gray-100 rounded-2xl border border-gray-200">
            <Row label="대상">{GENDER_KO[s.gender]}</Row>
            {isTrail(s) && <Row label="종류">트레일</Row>}
            <Row label="무게">
              {s.weightG === undefined
                ? "—"
                : `${s.weightG}g${s.weightBasis ? ` (${s.weightBasis})` : ""}${s.weightSource === "image" ? " · 사양 그림에서 읽은 값" : ""}`}
            </Row>
            <Row label="앞뒤 굽 차이">{s.dropMm === undefined ? "—" : `${s.dropMm}mm`}</Row>
            <Row label="값 출처">
              <a href={s.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                {host(s.url)}
              </a>{" "}
              상품 페이지{src === "KREAM" ? "" : " · 서로 다른 날 두 번 같은 값"}
            </Row>
          </dl>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex min-h-11 items-center justify-center rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {src}에서 보기 →
          </a>
        </article>
      </main>
    </>
  );
}
