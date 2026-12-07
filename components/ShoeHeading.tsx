import { enNameOf, koModelOf } from "@/lib/shoes/aliases";

/**
 * 신발 상세 H1 (2026-12-07) — 사람 원장(/shoes/[id])과 분류 전 상세(NewFamilyDetail)가 같이 쓴다.
 * 브랜드는 H1 바로 윗줄에 있어서 H1·영문 줄 모두 모델명만 쓴다(「클리프톤 10」 / 「Clifton 10」).
 * 한글 이름(lib/shoes/aliases.ts koModelOf)이 있으면 H1 은 한글, 아래 작은 글씨로 영문 모델명.
 * 모델명이 이미 한국몰 한글 이름이면 영문 줄은 없다. 한글 이름이 없으면 영문 모델명만.
 * title · description · 구조화 데이터는 브랜드를 포함한 전체 이름(koNameOf) 그대로다.
 *
 * 글자 크기는 H1 글자 수(공백 포함)로 정한다 — 375px 폭에서 한 줄에 들어가게(2026-12-07 hyun 님).
 * 32px/40px 한 가지일 때 한글 이름이 2~3줄로 넘어갔다. 17자를 넘으면 18px 에 두 줄까지 둔다.
 * 큰 글자는 lg(1024px)부터 — md(768px)에서는 사진이 55% 를 차지해 정보 칸이 약 284px 로 휴대폰(약 327px)보다 좁다.
 *   md 부터 키우면 768px 에서 181개 중 11개가 두 줄이 됐다(lg 로 옮긴 뒤 2개, 둘 다 21자 · 18px). 2026-12-08
 */
function sizeOf(name: string): string {
  const n = [...name].length;
  if (n <= 11) return "text-[28px] lg:text-[32px]";
  if (n <= 14) return "text-[24px] lg:text-[28px]";
  if (n <= 17) return "text-[20px] lg:text-[24px]";
  return "text-[18px] lg:text-[22px]";
}

export default function ShoeHeading({ brand, model }: { brand: string; model: string }) {
  const ko = koModelOf(brand, model);
  const name = ko ?? model;
  const h1 = `${sizeOf(name)} break-keep font-bold leading-tight text-gray-900`;
  const latin = ko !== null && enNameOf(brand, model) !== brand;
  return (
    <>
      <h1 className={h1}>{name}</h1>
      {latin && <p lang="en" className="mt-1 text-sm text-gray-500">{model}</p>}
    </>
  );
}
