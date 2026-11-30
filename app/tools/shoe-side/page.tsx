import Link from "next/link";
import { SHOES } from "@/lib/shoes/data";
import ShoeCompareSpecs from "@/components/ShoeCompareSpecs";
import ShoeSideProfile, { toProfileShoe } from "@/components/ShoeSideProfile";
import ShoeSidePicker from "./ShoeSidePicker";

/**
 * 러닝화 두께 비교 도구 (2026-10-12 → 2026-11-30 확정 비교 화면으로)
 *
 * 2026-11-30: 도구에는 **고르는 칸만** 남기고, 두 켤레를 고르면 /compare 와 러닝화 찾기에서 쓰는 확정 비교 화면
 *   (components/ShoeCompareSpecs.tsx — 다른 점 먼저 · 같은 점 · 신발별 초록·남색)과 옆모습 그림을 그대로 그린다.
 *   계기: 같은 일을 하는 비교 화면이 두 모양이었다(hyun 님 11-20 지적, Project 「실행 계획 A」 A-7 권장안 나).
 *   비교는 두 켤레 — 확정 비교 화면이 2열·2색이라 세 번째 칸(주황)은 뺐다. 옛 주소 ?s=a,b,c 는 앞의 둘만 쓴다.
 * 주소 ?s=a,b 를 서버에서 읽어 서버에서 그린다 — 클라이언트에는 고르는 목록(이름)만 간다(신발 원장 전체를 번들에 넣지 않는다, 2026-10-12).
 * 기본값은 비교 페이지에서 가장 자주 쓰인 조합(호카 클리프턴 10 · 브룩스 고스트 17).
 */

const DEFAULT_IDS = ["hoka-clifton-10", "brooks-ghost-17"];
// 그림을 그릴 수 있는 신발만 고른다(밑창 두께·앞뒤 굽 차이가 있어야 옆모습이 나온다)
const DRAWABLE = SHOES.filter((s) => s.stackHeightMm != null && s.heelDropMm != null);

export default async function ShoeSidePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const q = (await searchParams).s;
  const asked = [...new Set((Array.isArray(q) ? q[0] : q ?? "").split(","))].filter((id) => DRAWABLE.some((s) => s.id === id)).slice(0, 2);
  const ids = asked.length === 2 ? asked : asked.length === 1 ? [asked[0], DEFAULT_IDS.find((d) => d !== asked[0])!] : DEFAULT_IDS;
  const shoes = ids.map((id) => DRAWABLE.find((s) => s.id === id)).filter((s): s is (typeof DRAWABLE)[number] => !!s);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <nav className="mb-6 text-sm text-gray-500">
        <Link href="/tools" className="hover:text-gray-900">러닝 계산기</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900">러닝화 두께 비교</span>
      </nav>

      <h1 className="mb-3 text-[32px] md:text-[40px] font-bold leading-tight text-gray-900">러닝화 두께 비교</h1>
      <p className="mb-6 leading-relaxed text-gray-600">
        신발 두 켤레를 고르면 다른 점부터 보여 드리고, 밑창 두께와 앞뒤 굽 차이를 <strong className="text-gray-900">같은 축척으로 겹쳐</strong> 그려 드려요.
        착용감은 발과 신발이 만나야 알 수 있어 그리지 않았어요. 여기 있는 것은 숫자로 공개된 실측 스펙뿐이에요.
      </p>

      <ShoeSidePicker
        catalog={DRAWABLE.map((s) => ({ id: s.id, brand: s.brand, model: s.model }))}
        ids={shoes.map((s) => s.id)}
      />

      {shoes.length === 2 && (
        <>
          <section className="mb-8">
            <h2 className="mb-1 text-lg font-bold text-gray-900">스펙 비교</h2>
            <ShoeCompareSpecs shoes={shoes} />
          </section>
          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold text-gray-500">두께를 겹쳐 보기</h2>
            <ShoeSideProfile shoes={shoes.map(toProfileShoe)} />
          </section>
        </>
      )}

      <section className="mt-10 rounded-2xl border border-gray-200 bg-gray-50 p-5">
        <h2 className="mb-2 text-xl font-bold text-gray-900">이 그림이 말하지 않는 것</h2>
        <ul className="space-y-2 text-sm leading-relaxed text-gray-700">
          <li>
            • <strong>착용감.</strong> 발과 신발이 만나야 생기는 것이라 숫자로 보여 줄 수 없어요. 밑창을 눌렀을 때 들어가는 정도(푹신함)는 신발 이름 아래 문장에 있어요.
          </li>
          <li>
            • <strong>두꺼울수록, 앞뒤 굽 차이가 클수록 덜 다친다는 것.</strong> 그 관계는 확인하지 못했어요. 발 모양에 맞춰 신발을 고르는 관행의 근거가
            어디까지인지는{" "}
            <Link href="/injury/flat-feet" className="text-emerald-700 underline">평발 러닝화 글</Link>에 정리했어요.
          </li>
          <li>
            • <strong>길이와 모양.</strong> 가로 길이와 곡선은 임의로 그렸어요. 세로 두께만 실제 비율이에요.
          </li>
        </ul>
      </section>

      <div className="mt-8 rounded-2xl bg-emerald-50 p-6">
        <p className="mb-2 font-medium text-emerald-900">어떤 신발을 비교할지 모르겠다면</p>
        <Link href="/shoe-finder" className="inline-block rounded-xl bg-emerald-600 px-6 py-3 text-sm font-medium text-white hover:bg-emerald-700">
          나에게 맞는 신발 찾기 →
        </Link>
      </div>
    </main>
  );
}
