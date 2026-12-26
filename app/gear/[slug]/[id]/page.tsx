import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GearBuyLinks from "@/components/gear/GearBuyLinks";
import { GearPhoto } from "@/components/gear/GearCard";
import { itemOf, nameOf, priceOf, productOf, sellersOf, tempText, type GearItem, type GearProduct } from "@/lib/gear/data";

/**
 * 용품 상세 (2026-12-26). 운영자 기본값: 검색에 내놓지 않고(noindex) 사이트맵에도 넣지 않는다.
 * 미리 만들지 않고 요청이 올 때 만든다 — generateStaticParams 가 빈 목록이면 첫 요청에 만들어 두고 다시 쓴다.
 * 틀은 신발의 간단한 상세(components/NewFamilyDetail.tsx)와 같다.
 */
type Props = { params: Promise<{ slug: string; id: string }> };

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

async function find({ params }: Props) {
  const { slug, id } = await params;
  const item = slug.includes("_") ? undefined : itemOf(slug);
  const p = item && (await productOf(item.id, id));
  return item && p ? { item, p, slug } : undefined;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const f = await find(props);
  return {
    title: f ? `${nameOf(f.p)} | 뛰다가 아메리카노` : "용품 | 뛰다가 아메리카노",
    robots: { index: false, follow: true },
  };
}

const GENDER_KO = { m: "남성", w: "여성", u: "공용" } as const;

/** 기온을 무엇으로 정했는지 한 줄. 근거 종류(tempBasis)마다 하나 */
function basisText(p: GearProduct, item: GearItem) {
  switch (p.tempBasis) {
    case "품목":
      return "기온과 상관없이 쓰는 용품이에요.";
    case "품목 구간":
      return `${item.nameKo} 품목에 맞춘 기온이에요.`;
    case "계절 말":
      return "상품에 적힌 계절에 맞춘 기온이에요.";
    case "숫자":
      return "상품에 적힌 기온이에요.";
    case "날씨 말":
      return "상품에 적힌 날씨에 맞춘 기온이에요.";
    default:
      return undefined;
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 px-4 py-2.5 text-sm">
      <dt className="w-16 shrink-0 font-medium text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-gray-800">{children}</dd>
    </div>
  );
}

export default async function GearDetailPage(props: Props) {
  const f = await find(props);
  if (!f) notFound();
  const { p, item, slug } = f;
  const name = nameOf(p);
  const price = priceOf(p);
  const basis = basisText(p, item);
  const { shops, searches } = sellersOf(p);
  return (
    <main className="pb-24 text-gray-800 md:pb-12">
      <div className="mx-auto max-w-5xl px-6 pt-8 md:pt-12">
        <Link href={`/gear/${slug}`} prefetch={false} className="mb-4 inline-flex min-h-11 items-center text-sm text-emerald-700 hover:underline">
          ← {item.nameKo} 목록
        </Link>
        <header className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
          <div className="grid aspect-[4/3] w-full shrink-0 grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden rounded-2xl bg-gray-50 p-6 md:w-[55%] md:p-10">
            <GearPhoto p={p} eager className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gray-500">{p.brand}</p>
            <h1 className="break-keep text-[24px] font-bold leading-tight text-gray-900 lg:text-[28px]">{name}</h1>
            {price && <p className="mt-2 text-xl text-gray-800">{price}</p>}
            {p.tags && (
              <ul aria-label="특징" className="mt-3 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t} className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>
      </div>
      <article className="mx-auto max-w-5xl px-6 [&>*]:max-w-2xl">
        <dl className="mt-6 divide-y divide-gray-100 rounded-2xl border border-gray-200">
          <Row label="기온">
            {tempText(p)}
            {basis && <span className="block text-xs text-gray-500">{basis}</span>}
          </Row>
          {p.gender && <Row label="대상">{GENDER_KO[p.gender]}</Row>}
          {p.material && <Row label="소재">{p.material}</Row>}
          {p.onSaleKr === false && <Row label="재고">판매처에 모두 품절로 적혀 있어요.</Row>}
        </dl>
        <GearBuyLinks name={name} shops={shops} searches={searches} />
      </article>
    </main>
  );
}
