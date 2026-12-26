import Link from "next/link";
import ShoeThumb from "@/components/ShoeThumb";
import { itemPath, itemShort, nameOf, photoOf, priceOf, sellersOf, tempText, type GearProduct } from "@/lib/gear/data";

/** 용품 사진 — 사진이 없으면 신발과 같은 자리 표시 그림에 품목 이름을 적는다 */
export function GearPhoto({ p, className, eager = false }: { p: GearProduct; className: string; eager?: boolean }) {
  const ph = p.photo ? photoOf(p.id) : undefined;
  return ph ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.photo} alt={nameOf(p)} width={ph.w} height={ph.h} loading={eager ? "eager" : "lazy"} className={className} />
  ) : (
    <ShoeThumb alt={`${itemShort(p.itemId)} 사진 없음`} model={itemShort(p.itemId)} className="h-full w-full rounded-lg" />
  );
}

/** 상품 카드 — 모양·글자 크기·간격은 러닝화 목록 카드(components/ShoesBrowser.tsx)와 같다 */
export default function GearCard({ p, eager }: { p: GearProduct; eager?: boolean }) {
  const price = priceOf(p);
  const shops = sellersOf(p).shops.length;
  return (
    <Link
      href={`${itemPath(p.itemId)}/${p.id}`}
      prefetch={false}
      className="relative flex h-full flex-col rounded-2xl border border-gray-200 p-3 transition-colors hover:border-emerald-400"
    >
      <span className="grid aspect-square w-full grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden">
        <GearPhoto p={p} eager={eager} className="h-full w-full object-contain" />
      </span>
      <span className="mt-2 text-xs text-gray-500">{p.brand}</span>
      <span className="font-bold leading-snug text-gray-900">{nameOf(p)}</span>
      {(price || p.onSaleKr === false) && (
        <span className="mt-1 text-sm text-gray-800">
          {price}
          {p.onSaleKr === false && <span className="ml-1.5 text-xs text-gray-500">품절</span>}
        </span>
      )}
      <span className="mt-1 text-xs text-gray-500">
        {tempText(p)} · 판매처 {shops}곳
      </span>
      {p.tags && (
        <span className="mt-2 flex flex-wrap gap-1">
          {p.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
              {t}
            </span>
          ))}
        </span>
      )}
    </Link>
  );
}

/** 카드 격자. preview 면 휴대폰 두 줄(4장) · 넓은 화면 한 줄(3장)만 */
export function GearGrid({ products, preview = false, eager = 0 }: { products: GearProduct[]; preview?: boolean; eager?: number }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {(preview ? products.slice(0, 4) : products).map((p, i) => (
        <li key={p.id} className={preview && i === 3 ? "sm:hidden" : undefined}>
          <GearCard p={p} eager={i < eager} />
        </li>
      ))}
    </ul>
  );
}
