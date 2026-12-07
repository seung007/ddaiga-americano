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
 * 자동 확인 신발 중 공식몰 대표 사진이 신발이 아닌 것 (2026-12-07 눈으로 확인) — 공식몰 주소 사진도 쓰지 않고 이름 자리표시로 둔다.
 * new-balance-amaste-v1: 대표 사진이 모델 착용 화보(신발이 작게 보임)
 */
const NOT_A_SHOE_PHOTO = new Set(["new-balance-amaste-v1"]);

/** 자동 확인 신발의 공식몰 사진 주소 — 다듬은 사진(photoOf)이 없을 때만 쓴다 */
export function autoImageSrc(id: string, imageUrl: string | undefined): string | undefined {
  return NOT_A_SHOE_PHOTO.has(id) ? undefined : imageUrl;
}
