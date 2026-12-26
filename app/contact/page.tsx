import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "문의하기 | 뛰다가 아메리카노",
  description: "로그인 없이 문의를 남기고, 문의 번호와 비밀번호로 답을 볼 수 있어요.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactForm />;
}
