import Link from "next/link";
import { BANDS, LEVEL_KO, PARTS, countOf, itemPath, type BandId, type GearBand, type GearItem, type Level } from "@/lib/gear/data";

/**
 * 용품 화면의 고르는 줄 — 기온 · 부위 · 품목 (2026-12-26)
 * 칩 모양은 러닝화 목록(components/ShoesBrowser.tsx)의 칩과 같다. 휴대폰에서 한 줄로 두고 옆으로 넘기는 것은
 * 살로몬 목록에서 잰 짜임(docs/조사/벤치마킹_2026-09-12.md의 2026-12-26 절).
 */
const CHIP = "inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm";
const ON = "border-emerald-500 bg-emerald-50 font-semibold text-emerald-700";
const OFF = "border-gray-200 bg-white text-gray-600 hover:border-gray-300";

export const withBand = (path: string, band?: BandId) => (band ? `${path}?t=${band}` : path);

export function Chip({ href, on = false, children }: { href: string; on?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} prefetch={false} aria-current={on ? "true" : undefined} className={`${CHIP} ${on ? ON : OFF}`}>
      {children}
    </Link>
  );
}

function Scroller({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <nav aria-label={label} className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
      {children}
    </nav>
  );
}

/** 기온 여섯 구간. 구간마다 계절 이름표. 고른 구간을 다시 누르면 풀린다 */
export function TempPicker({ path, items, band }: { path: string; items: GearItem[]; band?: GearBand }) {
  return (
    <nav aria-label="기온 고르기" className="mt-3 grid grid-cols-3 gap-2">
      {BANDS.map((b) => {
        const on = b.id === band?.id;
        const box = "flex min-h-14 flex-col items-center justify-center rounded-2xl border px-1 py-2 text-center text-sm";
        if (!countOf(items, b.id))
          return (
            <span key={b.id} className={`${box} border-gray-100 bg-gray-50 text-gray-500`}>
              {b.label}
              <span className="text-xs">상품 없음</span>
            </span>
          );
        return (
          <Link key={b.id} href={withBand(path, on ? undefined : b.id)} prefetch={false} scroll={false} aria-current={on ? "true" : undefined} className={`${box} ${on ? ON : OFF}`}>
            {b.label}
            <span className={`text-xs font-normal ${on ? "text-emerald-700" : "text-gray-500"}`}>{b.seasons.join(" · ")}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function PartChips({ band, current }: { band?: BandId; current?: string }) {
  return (
    <Scroller label="부위 고르기">
      <Chip href={withBand("/gear", band)} on={!current}>
        전체
      </Chip>
      {PARTS.map((p) => (
        <Chip key={p.slug} href={withBand(`/gear/${p.slug}`, band)} on={p.slug === current}>
          {p.name}
        </Chip>
      ))}
    </Scroller>
  );
}

export function ItemChips({ items, band, current }: { items: GearItem[]; band?: BandId; current?: string }) {
  const shown = items.filter((i) => i.id === current || countOf([i], band));
  return (
    <Scroller label="품목 고르기">
      {shown.map((i) => (
        <Chip key={i.id} href={withBand(itemPath(i.id), band)} on={i.id === current}>
          {i.nameKo} <span className={`ml-1 ${i.id === current ? "" : "text-gray-500"}`}>{countOf([i], band).toLocaleString("ko-KR")}</span>
        </Chip>
      ))}
    </Scroller>
  );
}

export function LevelBadge({ level }: { level?: Level }) {
  if (!level) return null;
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${level === "need" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
      {LEVEL_KO[level]}
    </span>
  );
}
