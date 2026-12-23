import type { Metadata } from "next";
import CommunityManage from "@/components/CommunityManage";

/** 운영자 화면. 사이트 어디에서도 링크하지 않고 색인도 막는다. 여는 것은 암호가 막는다 */
export const metadata: Metadata = {
  title: "커뮤니티 운영 | 뛰다가 아메리카노",
  robots: { index: false, follow: false },
};

export default function CommunityManagePage() {
  return <CommunityManage />;
}
