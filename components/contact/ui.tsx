/** 문의 화면 둘이 같이 쓰는 모양 (2026-12-26). 값은 커뮤니티 화면(CommunityBoard)의 입력 칸, 단추와 같다 */
export const PAGE = "mx-auto w-full max-w-xl px-5 pb-20 text-base leading-relaxed text-[#171717] [overflow-wrap:anywhere] [word-break:keep-all]";
export const H1 = "mb-2 mt-8 text-[34px] font-bold leading-[1.15]";
export const FIELD =
  "block w-full rounded-[10px] border border-[#c9cdd2] bg-white px-3 text-base text-[#171717] placeholder:text-[#5f6368] focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";
export const MAIN = "min-h-12 rounded-xl bg-emerald-600 px-5 text-base font-bold text-white hover:bg-emerald-700 disabled:bg-gray-400";
export const SUB = "inline-flex min-h-12 items-center justify-center rounded-xl border border-[#c9cdd2] bg-white px-5 text-base font-semibold";
export const LINK = "inline-flex min-h-11 items-center font-semibold text-emerald-600 underline underline-offset-4";

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-semibold">{label}</label>
        {hint && <span id={`${id}-hint`} className="text-sm tabular-nums text-[#5f6368]">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export const Problem = ({ children }: { children: string }) =>
  children ? <p role="alert" className="text-[15px] text-[#b42318]">{children}</p> : null;
