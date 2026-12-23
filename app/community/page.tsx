import CommunityBoard from "@/components/CommunityBoard";
import type { Metadata } from "next";

// 2026-10-12 SEO 점검: 홈과 같은 제목(layout 기본값)으로 나가고 canonical 도 없었다
export const metadata: Metadata = {
  title: "커뮤니티 — 러닝 · 러닝화 이야기 | 뛰다가 아메리카노",
  description: "러닝, 러닝화, 이 사이트 이야기를 로그인 없이 쓰고 바로 답글을 다는 곳이에요.",
  alternates: { canonical: "/community" },
};

export default function CommunityPage() {
  return <CommunityBoard />;
}
