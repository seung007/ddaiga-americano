import type { Metadata } from "next";
import ContactView from "@/components/contact/ContactView";

/** 문의 번호와 비밀번호를 넣어야 내용이 보이는 화면이라 검색에서 뺀다 */
export const metadata: Metadata = {
  title: "내 문의 보기 | 뛰다가 아메리카노",
  robots: { index: false, follow: true },
};

export default function ContactViewPage() {
  return <ContactView />;
}
