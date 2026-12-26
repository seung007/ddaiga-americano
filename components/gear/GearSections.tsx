import Link from "next/link";
import { GearGrid } from "@/components/gear/GearCard";
import { ItemChips, LevelBadge, withBand } from "@/components/gear/GearNav";
import { anyTempItems, countOf, itemPath, outfitItems, productsOf, type BandId, type GearItem, type Level } from "@/lib/gear/data";

function Head({ title, href, count, level }: { title: string; href?: string; count: number; level?: Level }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 flex-wrap items-center gap-2 text-xl font-bold text-gray-900">
        {title}
        <LevelBadge level={level} />
      </h2>
      {href && (
        <Link href={href} prefetch={false} aria-label={`${title} 모두 보기`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-emerald-700 hover:underline">
          {count.toLocaleString("ko-KR")}개 보기 →
        </Link>
      )}
    </div>
  );
}

/** 기온을 골랐을 때 — 옷차림 표 순서대로 품목 묶음, 그 아래 기온과 상관없이 쓰는 용품 */
export async function OutfitSections({ items, band }: { items: GearItem[]; band: BandId }) {
  const any = anyTempItems(items, band);
  const [groups, always] = await Promise.all([
    Promise.all(outfitItems(items, band).map(async (g) => ({ ...g, products: await productsOf([g.item], band) }))),
    productsOf(any, band),
  ]);
  return (
    <>
      {groups.map(({ item, level, products }) => (
        <section key={item.id} className="mt-10">
          <Head title={item.nameKo} level={level} href={withBand(itemPath(item.id), band)} count={products.length} />
          <GearGrid products={products} preview />
        </section>
      ))}
      {any.length > 0 && (
        <section className="mt-12 border-t border-gray-200 pt-8">
          <Head title="기온과 상관없이 쓰는 용품" count={always.length} />
          <ItemChips items={any} band={band} />
          <GearGrid products={always} preview />
        </section>
      )}
    </>
  );
}

/** 기온을 고르지 않았을 때 — 부위마다 품목과 상품 몇 개 */
export async function PartSection({ name, slug, items }: { name: string; slug: string; items: GearItem[] }) {
  const products = await productsOf(items);
  return (
    <section className="mt-10">
      <Head title={name} href={`/gear/${slug}`} count={countOf(items)} />
      <ItemChips items={items} />
      <GearGrid products={products} preview />
    </section>
  );
}
