import { enNameOf, koNameOf } from "@/lib/shoes/aliases";

/**
 * 신발 상세 H1 (2026-12-07) — 사람 원장(/shoes/[id])과 분류 전 상세(NewFamilyDetail)가 같이 쓴다.
 * 한글 이름(lib/shoes/aliases.ts koNameOf)이 있으면 H1 은 한글, 바로 아래 작은 글씨로 영문 이름.
 * 모델명이 이미 한국몰 한글 이름이면 영문 줄은 없다(브랜드는 H1 위 줄에 있다). 한글 이름이 없으면 예전처럼 모델명만.
 */
export default function ShoeHeading({ brand, model }: { brand: string; model: string }) {
  const ko = koNameOf(brand, model);
  const h1 = "text-[32px] md:text-[40px] font-bold leading-tight text-gray-900";
  if (!ko) return <h1 className={h1}>{model}</h1>;
  const latin = enNameOf(brand, model) !== brand;
  return (
    <>
      <h1 className={`${h1} break-keep`}>{ko}</h1>
      {latin && <p lang="en" className="mt-1 text-sm text-gray-500">{brand} {model}</p>}
    </>
  );
}
