/**
 * 커뮤니티 — 화면과 서버가 같이 쓰는 값 (2026-12-24).
 * 비밀값이 필요한 것은 lib/talk/server.ts 에만 둔다.
 */

export const TALK_MAX = 500;
export const PW_MIN = 4;
export const PW_MAX = 100;

export const TABS = [
  { key: "notice", label: "공지", tag: "공지", placeholder: "" },
  { key: "run", label: "러닝 이야기", tag: "러닝 이야기", placeholder: "오늘 뛴 이야기, 요즘 고민, 대회 이야기 모두 좋아요" },
  { key: "shoe", label: "러닝화 이야기", tag: "러닝화 이야기", placeholder: "궁금한 신발이나 신어 본 느낌을 들려주세요" },
  { key: "site", label: "사이트 이야기", tag: "사이트 이야기", placeholder: "써 보니 어땠는지, 있었으면 하는 기능을 알려 주세요" },
] as const;
export type TabKey = (typeof TABS)[number]["key"];
export type TalkTab = Exclude<TabKey, "notice">;

export const isTab = (v: unknown): v is TabKey => TABS.some((t) => t.key === v);

/** 옛 화면의 말머리로 들어온 글이 있으면 이 탭에 보인다. 디스코드 알림 SQL(2026-12-24_notify_no_content)의 주소 규칙과 같아야 한다 */
const OLD_TAGS: Record<TalkTab, string[]> = {
  run: ["부상 고민", "기타"],
  shoe: ["신발 고민"],
  site: ["이런 게 있으면", "좋았던 점", "틀린 것 같아요"],
};

export function tagsOf(tab: TabKey): string[] {
  const own = TABS.find((t) => t.key === tab)!.tag;
  return tab === "notice" ? [own] : [own, ...OLD_TAGS[tab]];
}

export function tabOfTag(tag: string): TabKey {
  return TABS.find((t) => tagsOf(t.key).includes(tag))?.key ?? "run";
}

export const postHref = (tab: TabKey, id: string) =>
  tab === "notice" ? `/community/${id}` : `/community?tab=${tab}#post-${id}`;

// ─── 자동 닉네임 — 직접 입력은 없다. 서버도 이 낱말로 만든 이름만 받는다 ───
const NICK_A = ["새벽", "한강", "느긋한", "퇴근후", "주말", "둘레길", "꾸준한", "공원", "봄날", "바람부는", "천천히", "씩씩한"];
const NICK_B = ["조깅러", "페이서", "러너", "한바퀴", "장거리", "발걸음", "완주러", "산책러"];

export function rollNick(prev?: string): string {
  let n: string;
  do {
    n = NICK_A[Math.floor(Math.random() * NICK_A.length)] + NICK_B[Math.floor(Math.random() * NICK_B.length)];
  } while (n === prev);
  return n;
}

export const isNick = (v: unknown): v is string =>
  typeof v === "string" && NICK_A.some((a) => v.startsWith(a) && NICK_B.includes(v.slice(a.length)));

/** 2026.12.23 13:35 — 보는 사람의 기기 시간대와 상관없이 한국 시각 */
export function talkDate(iso: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(iso)).map((x) => [x.type, x.value])
  );
  return `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}`;
}

export type WriteResult = { ok: true; id: string; masked: boolean } | { ok: false; message: string };

/** 서버 길 호출. 실패는 화면에 그대로 보여 줄 문장으로 돌려준다 */
export async function talkPost<T extends { ok: boolean }>(path: string, body: unknown): Promise<T | { ok: false; message: string }> {
  try {
    const r = await fetch(`/api/community/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await r.json()) as T;
  } catch (e) {
    console.error("[community] 요청 실패", e);
    return { ok: false, message: "연결이 안 됐어요. 적은 내용은 그대로 있으니 잠시 뒤에 다시 눌러 주세요." };
  }
}
