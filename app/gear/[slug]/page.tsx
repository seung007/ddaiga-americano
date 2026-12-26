import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GearGrid } from "@/components/gear/GearCard";
import { ItemChips, LevelBadge, PartChips, TempPicker, withBand } from "@/components/gear/GearNav";
import { OutfitSections } from "@/components/gear/GearSections";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import { PARTS, PER_PAGE, bandOf, countOf, itemOf, levelOf, partOf, productsOf, type BandId } from "@/lib/gear/data";

/** 부위(/gear/upper-body) 또는 품목(/gear/shorts) 목록 화면. 검색에 내놓는다 — 기온·쪽이 붙은 주소의 대표 주소는 아무것도 안 붙은 주소다 */
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string | string[]; p?: string | string[] }> };

function find(slug: string) {
  const part = partOf(slug);
  if (part) return { name: part.name, items: part.items, part, item: undefined };
  const item = itemOf(slug);
  // 밑줄이 든 주소(/gear/short_sleeve)로는 열지 않는다 — 한 화면에 주소 하나
  if (!item || slug.includes("_")) return undefined;
  return { name: item.nameKo, items: [item], part: PARTS.find((p) => p.name === item.part)!, item };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = find(slug);
  if (!f) return {};
  const n = countOf(f.items).toLocaleString("ko-KR");
  const name = f.item || f.name === "소품" ? `러닝 ${f.name}` : `${f.name} 러닝 용품`;
  return {
    title: `${name} ${n}개 — 기온별로 고르기 | 뛰다가 아메리카노`,
    description: f.item
      ? `${name} ${n}개를 기온으로 나눠 정가 · 특징 · 판매처와 함께 보여 드려요.`
      : `${f.items.map((i) => i.nameKo).join(" · ")}까지 ${name} ${n}개를 기온으로 나눠 보여 드려요.`,
    alternates: { canonical: `/gear/${slug}` },
  };
}

const pageHref = (path: string, band: BandId | undefined, page: number) => {
  const q = [band && `t=${band}`, page > 1 && `p=${page}`].filter(Boolean).join("&");
  return q ? `${path}?${q}` : path;
};

export default async function GearListPage({ params, searchParams }: Props) {
  const [{ slug }, q] = await Promise.all([params, searchParams]);
  const f = find(slug);
  if (!f) notFound();
  const band = bandOf(q.t);
  const path = `/gear/${slug}`;
  // 부위에서 기온을 고르면 옷차림 표 순서의 품목 묶음, 그 밖에는 나눠 보는 목록
  const grouped = !f.item && !!band;
  const all = grouped ? [] : await productsOf(f.items, band?.id);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(q.p)) || 1));
  const move = "inline-flex h-11 items-center rounded-full border border-gray-200 bg-white px-4 text-sm text-gray-700 hover:border-gray-300";
  return (
    <>
      <BreadcrumbJsonLd
        trail={[["러닝 복장·용품", "/gear"], [f.part.name, `/gear/${f.part.slug}`], ...(f.item ? ([[f.name, path]] as [string, string][]) : [])]}
      />
      <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-8 text-gray-800">
        <Link href={withBand(f.item ? `/gear/${f.part.slug}` : "/gear", band?.id)} prefetch={false} className="inline-flex min-h-11 items-center text-sm text-emerald-700 hover:underline">
          ← {f.item ? f.part.name : "러닝 복장·용품"}
        </Link>
        <h1 className="text-[32px] font-bold leading-tight text-gray-900 md:text-[40px]">{f.name}</h1>
        <TempPicker path={path} items={f.items} band={band} />
        {f.item ? <ItemChips items={f.part.items} band={band?.id} current={f.item.id} /> : <PartChips band={band?.id} current={slug} />}
        {!f.item && !band && <ItemChips items={f.items} />}
        {grouped ? (
          <OutfitSections items={f.items} band={band.id} />
        ) : (
          <>
            <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <strong>{all.length.toLocaleString("ko-KR")}개</strong>
              {f.item && <LevelBadge level={levelOf(f.item.id, band?.id)} />}
              {pages > 1 && <span className="ml-auto text-gray-500">{`${page} / ${pages}쪽`}</span>}
            </p>
            {all.length ? (
              <GearGrid products={all.slice((page - 1) * PER_PAGE, page * PER_PAGE)} eager={4} />
            ) : (
              <p className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-6 text-sm text-gray-600">
                이 기온에 맞는 상품이 아직 없어요.{" "}
                <Link href={path} className="font-semibold text-emerald-700 underline">
                  기온을 풀고 모두 보기
                </Link>
              </p>
            )}
            {pages > 1 && (
              <nav aria-label="쪽 넘기기" className="mt-8 flex items-center justify-center gap-3">
                {page > 1 && (
                  <Link href={pageHref(path, band?.id, page - 1)} prefetch={false} className={move}>
                    ← 이전
                  </Link>
                )}
                <span className="text-sm text-gray-600">{`${page} / ${pages}`}</span>
                {page < pages && (
                  <Link href={pageHref(path, band?.id, page + 1)} prefetch={false} className={move}>
                    다음 →
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </main>
    </>
  );
}
