/** 글과 답글을 쓰는 칸마다 붙는 보관 안내 (2026-12-24). 새 창으로 열어 쓰던 글이 날아가지 않게 한다 */
export default function KeepNote() {
  return (
    <p className="text-[13px] leading-snug text-[#5f6368]">
      원문과 IP는 5년 보관해요.{" "}
      <a href="/privacy#community" target="_blank" rel="noopener" className="inline-block py-1 underline">개인정보 안내</a>
    </p>
  );
}
