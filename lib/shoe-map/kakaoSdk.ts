/**
 * 카카오맵 SDK 주소 — 코스 지도(components/CourseMapKakao.tsx)와 Shoe Map 이 같은 줄을 쓴다 (2026-12-24)
 *
 * 왜 한 곳에 두나: SDK 는 한 화면에서 한 번만 실린다. 코스 지도가 services 없이 먼저 실으면, 그 뒤에 메뉴로
 * Shoe Map 에 온 사람은 장소 검색(kakao.maps.services)이 없는 지도를 받는다. 주소가 같으면 어느 쪽이 먼저여도 된다.
 * 키 설명은 CourseMapKakao.tsx 머리 주석.
 */
// next 는 process.env.NEXT_PUBLIC_* 를 글자 그대로 찾아 빌드 때 바꿔 넣는다 — 두 이름을 각각 적어야 한다
export const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY || process.env.NEXT_PUBLIC_KAKAO_JS_KEY || "";
export const KAKAO_SDK = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`;
