/**
 * 겹친 핀 벌리기 (2026-12-24 운영자: 핀이 겹쳐 번호가 가려진다)
 *
 * 매장마다 번호를 단다는 결정은 그대로 두고, 번호끼리 겹치지 않는 가장 가까운 빈자리로 핀을 옮긴다.
 * 옮긴 핀은 제자리에 작은 점을 두고 선으로 잇는다(그리기는 components/shoe-map/engines.ts).
 * 앞 번호(가까운 매장)가 먼저 자리를 잡아 제자리에 남는다. 순수 함수라 검사(scripts/check-shoe-map.mjs)가 겹침 0을 센다.
 */
export type Pt = { x: number; y: number };
export type Box = { x: number; y: number; w: number; h: number };

const GAP = 3;

/** 핀이 많으면 작게 — 390 너비에 100개가 넘게 들어올 때가 있다 */
export const pinSize = (count: number) => (count <= 60 ? 26 : count <= 130 ? 22 : 19);

export function spread(points: Pt[], size: number, width: number, height: number, blocked: Box[] = []): Pt[] {
  const need = size + GAP;
  const r = size / 2;
  const cells = new Map<string, Pt[]>();
  const cellOf = (v: number) => Math.floor(v / need);
  const free = (p: Pt) => {
    if (p.x < r || p.y < r || p.x > width - r || p.y > height - r) return false;
    if (blocked.some((b) => p.x > b.x - r && p.x < b.x + b.w + r && p.y > b.y - r && p.y < b.y + b.h + r)) return false;
    const cx = cellOf(p.x), cy = cellOf(p.y);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of cells.get(`${cx + i},${cy + j}`) ?? []) if (Math.hypot(p.x - q.x, p.y - q.y) < need) return false;
    return true;
  };
  const far = Math.hypot(width, height);
  return points.map((a) => {
    // 화면 밖 매장은 그대로(지도를 옮기면 다시 자리를 잡는다)
    if (a.x < 0 || a.y < 0 || a.x > width || a.y > height) return a;
    let at: Pt = a;
    if (!free(a)) {
      find: for (let ring = need / 2; ring < far; ring += need / 2) {
        const n = Math.max(8, Math.round((2 * Math.PI * ring) / (need / 2)));
        for (let k = 0; k < n; k++) {
          const t = -Math.PI / 2 + (2 * Math.PI * k) / n;
          const p = { x: a.x + ring * Math.cos(t), y: a.y + ring * Math.sin(t) };
          if (free(p)) { at = p; break find; }
        }
      }
    }
    const key = `${cellOf(at.x)},${cellOf(at.y)}`;
    cells.set(key, [...(cells.get(key) ?? []), at]);
    return at;
  });
}
