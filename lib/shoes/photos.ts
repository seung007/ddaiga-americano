import PHOTOS from "./photos.json";

/**
 * 공식몰 옆모습 제품 사진 원장 (2026-11-10~)
 * 파일: public/shoes/photo/<id>.webp — scripts/photos/import-official.py 가 만든다(배경 지움, 여백 6%).
 * src 는 사진을 받은 공식몰 주소, checkedAt 은 받은 날.
 */
export type ShoePhoto = { src: string; w: number; h: number; checkedAt: string };

const LEDGER = PHOTOS as Record<string, ShoePhoto>;

export function photoOf(id: string): ShoePhoto | undefined {
  return LEDGER[id];
}

/**
 * 자동 확인 신발 중 공식몰 대표 사진이 신발이 아닌 것 — 다듬은 사진(photoOf)도 없으면 공식몰 주소 사진을 쓰지 않고 이름 자리표시로 둔다.
 * 2026-12-07 new-balance-amaste-v1 이 대표 사진이 모델 화보라 여기 있었다가, 같은 상품 페이지의 옆모습 사진
 * (NB20260729090843891001.jpg, hyun 님이 받아 줌)으로 photos.json 에 들어가 뺐다. 수집기가 갤러리 첫 장(화보)을 잡는 일은 따로 고친다
 */
const NOT_A_SHOE_PHOTO = new Set<string>([]);

/** 자동 확인 신발의 공식몰 사진 주소 — 다듬은 사진(photoOf)이 없을 때만 쓴다 */
export function autoImageSrc(id: string, imageUrl: string | undefined): string | undefined {
  return NOT_A_SHOE_PHOTO.has(id) ? undefined : imageUrl;
}

/**
 * 추천 결과·비교 화면의 사진 주소 — 원장 imageUrl, 비어 있으면 다듬은 사진(photoOf), 둘 다 없으면 undefined.
 * 2026-12-23: 이 두 화면은 imageUrl 만 봐서, 다듬은 사진이 있는 현행 44켤레가 목록·상세에는 사진이 있고 여기에는 없었다
 */
export function photoSrc(s: { id: string; imageUrl: string }): string | undefined {
  return s.imageUrl || (photoOf(s.id) ? `/shoes/photo/${s.id}.webp` : undefined);
}
