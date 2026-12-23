import type { Metadata } from "next";
import CommunityBoard from "@/components/CommunityBoard";

/**
 * 공지 하나 = 주소 하나 (2026-12-24). 이야기 글은 눌러 들어가는 화면이 없어서,
 * 이야기 글의 번호로 오면 CommunityBoard 가 그 탭의 그 자리로 보낸다(전에 나간 디스코드 알림 주소).
 *
 * 데이터는 클라이언트에서 읽는다. 서버에서 읽으면 Supabase 가 정지됐을 때 페이지 자체가 500 이 된다(2026-08).
 * 대가로 본문이 검색 색인에 안 잡혀서 noindex.
 */
export const metadata: Metadata = {
  title: "커뮤니티 공지 | 뛰다가 아메리카노",
  robots: { index: false, follow: true },
};

export default async function CommunityNoticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CommunityBoard noticeId={id} />;
}
