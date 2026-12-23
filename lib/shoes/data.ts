import type { Shoe } from "./types";
import { withAutoNextGen, NEW_FAMILIES } from "./auto";
import { withSpecs, type ShoeEntry } from "./specs";

/**
 * 러닝화 DB v3 — 2025~2026 모델년 기준 (마지막 실사: 2026-06)
 *
 * ⚠️ "현행 판매 모델"이라고 쓰지 않는다.
 *
 * 2026-08-28 전수 점검: 52종 중 27종(여성 버전 포함)이 이미 구형이었다.
 * 그전까지 `successor`가 채워진 건 4종뿐이었고, 나머지 23종은 후속작이 나온 줄도
 * 모르고 "추천"하고 있었다. 이 사이트의 유일한 주장이 "광고 아닌 중립 추천"인데,
 * 단종된 모델을 아무 표시 없이 1순위로 올리면 그 주장이 먼저 무너진다.
 *
 * 판정 기준은 **실제 출시 확인**이다. 출시 예정·루머·티저는 후속작으로 치지 않는다.
 * 이 기준 때문에 Adrenaline GTS 26·Revolution 8은 후속으로 표기하지 않았다 —
 * 캘린더에는 존재하는데 출시를 확인하지 못했고, 확인 못 한 것을 채우면
 * 이 필드 전체의 신뢰도가 사라진다. 미확인은 비워두는 쪽이 맞다.
 *
 * 2026-09-01 재점검: 미확인 10종 중 3종을 확인해 채웠다.
 *   GT-2000 14 → 15 (2026-08-01 출시)
 *   Jolt 4 → 5 (아식스 공식 제품 페이지 존재)
 *   SuperComp Elite v4 → v5 (**2025-08-07 출시** — 1년 넘게 구형인 걸 모르고 있었다)
 *
 * 아직 확인 못 한 것 8개 SKU: InfinityRN 4, Revolution 7, Adrenaline GTS 25(남·여),
 *   Cloudrunner 3, 520 v9, KIPRUN KS500 2, Vaporfly 4.
 *   Adrenaline GTS 26은 "2026 Q3 예정"까지만 확인돼 채우지 않았다 — 예정은 출시가 아니다.
 *   → 2026-12-14 Running Warehouse 상품 페이지에서 판매(가격·사이즈 표시)를 확인해 GTS 25 의 후속으로 채웠다.
 *
 * 2026-09-03: **미확인 8개를 브랜드 공식 도메인으로 전수 확인했다. 남은 미확인 0.**
 *   Revolution 7 → **Revolution 8 (출시 확정)** — nike.com에 정식 제품 페이지·SKU·리뷰·파생 모델
 *   나머지 7개는 후속작이 확인되지 않아 비워둔다. 다만 성격이 둘로 갈린다 —
 *     ① **현행 확정** (공식 사이트에 후속 세대가 없음을 확인):
 *        Vaporfly 4, Cloudrunner 3, InfinityRN 4, KIPRUN KS500 2
 *     ② **판단 보류** (후속 존재 여부를 확정하지 못함):
 *        Adrenaline GTS 25(남·여) — GTS 26이 "2026 Q3 예정"까지만. 예정은 출시가 아니다
 *        520 v9 — newbalance.com에 520v10이 없고, 520이 라이프스타일 라인으로 표기돼 있다
 *   ①과 ②는 `successor`가 똑같이 비어 있지만 뜻이 다르다. 원장에는 날짜만 남으므로
 *   구분이 필요하면 이 주석을 볼 것. 그리고 검색으로 확인할 때 **URL을 추측하지 마라** —
 *   오늘 brooksrunning.com URL을 짐작해서 넣었더니 **Beast GTS 26**이라는 다른 신발로
 *   리다이렉트됐다. 그럴듯한 페이지가 떠서 대충 봤으면 "GTS 26 출시됨"으로 적을 뻔했다.
 *
 * 2026-09-02: **이 주석에 "7종"이라고 적혀 있었는데 실제로는 8개였다.**
 *   Adrenaline GTS 25 여성 버전을 세지 않았다. 모델 단위로 세고 SKU 단위로 관리하니
 *   생긴 어긋남이다. 사람이 주석으로 개수를 관리하면 이렇게 된다 —
 *   그래서 `npm run check:shoes`(scripts/shoe-freshness.mjs)를 만들었다.
 *   확인 날짜는 이제 **lib/shoes/verified.json**이 원장이고, 이 주석은 경위 기록이다.
 *   개수를 알고 싶으면 주석을 읽지 말고 검사기를 돌릴 것.
 *
 * 후속작이 나왔다고 그 신발이 나빠지는 건 아니고 오히려 재고 할인이 붙는다.
 * 그래서 최신작으로 갈아엎지 않고 `successor`만 채운다. 판단은 사용자가 한다.
 * 새 모델을 추가하거나 후속작을 확인했으면 이 주석과 `successor`를 같이 갱신할 것.
 *
 * imageUrl: RunRepeat 사진은 **가로 720px 버전(`-720.jpg`)** 으로 쓴다.
 *   2026-09-28 정정 — 09-26·09-27 에 넣은 64장이 `-main.jpg`(가로 3000px 원본)·`-1440.jpg` 였다. 그 전에 넣은 사진은
 *   원래 720 이었는데 새로 넣으면서 규칙을 몰랐다. 목록 한 화면에 원본 64장이 깔려 크롬 화면 캡처가 30초씩 멈췄다.
 *   64장 모두 720 버전이 뜨는 것을 크롬에서 확인하고 바꿨다(가로 720 으로 로드됨). 새로 넣을 때도 720 으로.
 *
 * priceKrw: 2026년 6월 기준 한국 공식가
 *   2026-09-27 신모델을 넣다가 공식몰 정가가 바뀐 기존 모델을 발견해 고쳤다(화면에 보인 정가, 할인가 아님):
 *     Kinvara 16 185,000→159,000 · Endorphin Speed 5 229,000→219,000 · Triumph 23 225,000→199,000 (saucony.co.kr)
 *     Wave Inspire 22 195,000→169,000 · Wave Sky 9 209,000→189,000 · Wave Rider 29 195,000→169,000 (kor.mizuno.com)
 *     Pegasus 42(남·여) 159,000→169,000 · Pegasus Plus 209,000→219,000 · Alphafly 3 380,000→339,000 ·
 *     Vaporfly 4 369,000→319,000 (nike.com/kr)
 *     (2차, 크롬) 1080 v15 239,000→229,000 · 860 v15 179,000→189,000 (nbkorea.com) · Adizero Boston 12 220,000→179,000 (adidas.co.kr)
 *     (09-28, 크롬) Adizero Adios Pro 4 360,000→299,000 (adidas.co.kr 「Price」 표기, 할인가 아님 — 후속 Adios Pro 5 는 339,000)
 *   09-28 에 아식스 기존 모델도 찾아봤다 — 카야노 32·님버스 27·GT-2000 14·노바블라스트 5 는 한국몰 검색에 **안 나온다**(내려감).
 *   가격을 대조할 수 없어 6월 값 그대로 둔다. 뉴발란스 레벨 v4·SC 엘리트 v4, 아디다스 울트라부스트 25 도 같은 이유로 그대로.
 *   **나머지는 이날 다시 보지 않았다** — 호카는 공식몰 인증서 오류로 못 보고, 온·뉴발란스·푸마·아디다스·아식스의
 *   기존 모델은 위에 적은 것 말고는 대조하지 않았다.
 *   6월 값이 그대로 남아 있을 수 있으니 전수 재확인이 필요하다.
 *   (09-28, check:links:kr 첫 실행) 브룩스 글리세린 22(남·여) 199,000→209,000 — 공식몰 취소선 정가. 아울렛가 167,200 은 할인가라 안 씀
 *   (09-28, hyun 님 캡처 + 크롬) 호카 — 한국 공식몰이 없다(hoka.co.kr 인증서가 다른 도메인 것, hokaoneone.co.kr 도메인 없음,
 *   hoka.com 에 한국 페이지 없음). 그래서 **무신사 호카 판매가(할인 표시 없는 값)** 로 대조했다:
 *     Bondi 9·Bondi 9 Wide 239,000→229,000 · Mach 6 189,000→185,000 · Clifton 10(남·여)·Arahi 8 199,000 그대로 맞음.
 *     참고로 KREAM 「발매가」는 본디 9 와이드 219,000(25/01/15 발매) — 발매 뒤 1만 원 오른 것으로 보인다.
 *     Rocket X 2 는 무신사에 없고 KREAM 발매가가 $250(약 338,000원) 환산값이라 한국 정가가 아니다 — 340,000 그대로, 병행수입 표기 유지.
 *   같은 날 카본 표기도 둘 고쳤다: Pegasus Plus(플레이트 없음), Adizero Boston 12(유리섬유 EnergyRods) → hasCarbon false.
 * primaryBodyTypes: 각 신발이 최적인 체형 (1~3개)
 *
 * 체형 분류:
 *   small_light  키≤163 / ≤55kg
 *   small_mid    키≤163 / 56-75kg
 *   small_heavy  키≤163 / 76kg+
 *   mid_light    키164-177 / ≤60kg
 *   mid_mid      키164-177 / 61-80kg
 *   mid_heavy    키164-177 / 81kg+
 *   tall_mid     키178+ / ≤85kg
 *   tall_heavy   키178+ / 86kg+
 */

/** 사람이 확인해 적은 신발(원장). 자동 추가분은 아래 SHOES 에서 합친다 — lib/shoes/auto.ts */
const ENTRIES: ShoeEntry[] = [
  {
    id: "saucony-kinvara-16",
    brand: "Saucony",
    model: "Kinvara 16",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40882/saucony-kinvara-16-24182303-720.jpg",
    colorways: ["화이트/비사이드", "네온 옐로우"],
    widthOptions: ["D"],
    priceUsd: 140,
    priceKrw: 159000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 킨바라 16", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%ED%82%A8%EB%B0%94%EB%9D%BC", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%82%A8%EB%B0%94%EB%9D%BC%2016", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Kinvara%2016", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Kinvara%2016", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-kinvara-16",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [40, 62],
    heightRangeCm: [145, 170],
    primaryBodyTypes: ["small_light", "mid_light"],
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 빠른 훈련에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Kinvara 16 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+kinvara+16" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+키나라+16+리뷰" },
      { label: "비교 영상 검색", url: "https://www.youtube.com/results?search_query=kinvara+16+review" },
    ],
  },
  {
    id: "nb-fuelcell-rebel-v4",
    brand: "New Balance",
    model: "FuelCell Rebel v4",
    successor: "FuelCell Rebel v5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40311/new-balance-fuel-cell-rebel-v-4-21446877-720.jpg",
    colorways: ["일렉트릭 블루", "네온 옐로우"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "뉴발란스 공식몰(nbkorea.com) — 지금은 레벨 v5", url: "https://www.nbkorea.com/product/searchResult.action?schWord=%EB%A0%88%EB%B2%A8%20V5", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20%ED%93%A8%EC%96%B4%EC%85%80%20%EB%A0%88%EB%B2%A8%20v4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20FuelCell%20Rebel%20v4", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20FuelCell%20Rebel%20v4", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fuelcell-rebel-v4",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 78],
    heightRangeCm: [148, 180],
    primaryBodyTypes: ["small_light", "small_mid", "mid_light"],
    uses: ["tempo", "daily", "racing"],
    hasCarbon: false,
    blurb: "훈련용 신발이에요. 빠른 훈련과 일상 달리기, 대회에 써요.",
    scienceBasis: "카본 플레이트는 들어 있지 않아요.",
    youtubeReviews: [
      { label: "FuelCell Rebel 리뷰 검색", url: "https://www.youtube.com/results?search_query=FuelCell+Rebel+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+퓨얼셀+리벨+리뷰" },
      { label: "비교 영상 검색", url: "https://www.youtube.com/results?search_query=FuelCell+Rebel+v4+vs+comparison" },
    ],
  },
  {
    id: "adidas-adizero-adios-pro-4",
    brand: "Adidas",
    model: "Adizero Adios Pro 4",
    successor: "Adizero Adios Pro 5", // 2026-11-17 브랜드 공식몰 확인 — https://www.adidas.com/us/search?q=adios%20pro
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40584/adidas-adizero-adios-pro-4-22483965-720.jpg",
    colorways: ["클라우드 화이트/코어 블랙"],
    widthOptions: ["D"],
    priceUsd: 260,
    priceKrw: 299000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰", url: "https://www.adidas.co.kr/search?q=Adizero+Adios+Pro", isOfficial: true },
      { label: "무신사 — 아디제로 아디오스 프로 4", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EC%95%84%EB%94%94%EC%98%A4%EC%8A%A4%20%ED%94%84%EB%A1%9C%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EC%95%84%EB%94%94%EC%98%A4%EC%8A%A4%20%ED%94%84%EB%A1%9C%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%20Pro%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%20Pro%204", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/adidas-adizero-adios-pro-4",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [40, 72],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_light", "mid_light"],
    uses: ["racing"],
    hasCarbon: true,
    blurb: "카본 섬유가 들어간 대회용 신발이에요.",
    scienceBasis: "밑창 안에 카본 섬유 막대가 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Adios Pro 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=adizero+adios+pro+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+아디오스+프로4+리뷰" },
      { label: "레이싱화 비교 검색", url: "https://www.youtube.com/results?search_query=adios+pro+4+vs+vaporfly+comparison" },
    ],
  },
  {
    id: "hoka-clifton-10",
    brand: "Hoka",
    model: "Clifton 10",
    successor: "Clifton 11",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40691/hoka-clifton-10-22918659-720.jpg",
    colorways: ["스카이 블루", "미스트/화이트"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 145,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 호카 클리프톤 10", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Clifton%2010", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Clifton%2010", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-clifton-10",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 85],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_mid", "small_light"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hoka Clifton 10 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+10+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+클리프톤+10+리뷰" },
      { label: "Clifton 10 vs 9 비교 검색", url: "https://www.youtube.com/results?search_query=clifton+10+vs+clifton+9" },
    ],
  },
  {
    id: "asics-gt-2000-14",
    brand: "Asics",
    model: "GT-2000 14",
    successor: "GT-2000 15",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40930/asics-gt-2000-14-23520459-720.jpg",
    colorways: ["딥 오션", "블랙/카본"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 130,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 지금은 GT-2000 15", url: "https://www.asics.co.kr/goods/search?search_text=GT-2000", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20GT-2000%2014", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20GT-2000%2014", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20GT-2000%2014", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gt-2000-14",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [50, 88],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_mid", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "발이 안쪽으로 쏠리는 편인 사람을 위해 만든 일상 달리기 안정화 신발이에요.",
    scienceBasis: "발 안쪽을 받쳐 주는 가벼운 구조가 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "GT-2000 14 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt+2000+14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+GT2000+14+리뷰" },
      { label: "안정화 비교 검색", url: "https://www.youtube.com/results?search_query=gt+2000+14+vs+kayano+comparison" },
    ],
  },
  {
    id: "hoka-bondi-9",
    brand: "Hoka",
    model: "Bondi 9",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40639/hoka-bondi-9-22560581-720.jpg",
    colorways: ["화이트/화이트", "블랙/블랙"],
    widthOptions: ["D", "2E"],
    priceUsd: 175,
    // 2026-12-23 온유어마크 정상 판매가 229,000(1162011BBLC). KREAM 발매가는 219,000(1162011-BBLC, products/425658) → 높은 값(hyun 님)
    priceKrw: 229000,
    priceCheckedAt: "2026-12-23",
    priceSource: "온유어마크",
    priceSourceUrl: "https://onyourmark-running.com/product/%ED%98%B8%EC%B9%B4-%EB%B3%B8%EB%94%94-91162011bblc/5038/category/661/display/1/",
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 호카 본디 9", url: "https://www.musinsa.com/products/5868741", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%B3%B8%EB%94%94%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Bondi%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Bondi%209", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-bondi-9",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [65, 120],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_heavy", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hoka Bondi 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+bondi+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+본디9+리뷰" },
      { label: "Bondi vs Clifton 비교 검색", url: "https://www.youtube.com/results?search_query=hoka+bondi+9+vs+clifton+comparison" },
    ],
  },
  {
    id: "asics-gel-kayano-32",
    brand: "Asics",
    model: "Gel-Kayano 32",
    successor: "Gel-Kayano 33",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40809/asics-gel-kayano-32-23240127-720.jpg",
    colorways: ["블랙/화이트", "화이트/오렌지글로우"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 160,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 지금은 젤카야노 33", url: "https://www.asics.co.kr/goods/search?search_text=Gel-Kayano", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%EC%B9%B4%EC%95%BC%EB%85%B8%2032", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Kayano%2032", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Kayano%2032", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gel-kayano-32",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [60, 100],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_heavy", "mid_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "발이 안쪽으로 쏠리는 편인 사람을 위해 만든 안정화 신발이에요. 쿠션도 두꺼운 편이에요.",
    scienceBasis: "발 안쪽을 받쳐 주는 구조가 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Kayano 32 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel+kayano+32+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+카야노+32+리뷰" },
      { label: "카야노 vs GT-2000 비교 검색", url: "https://www.youtube.com/results?search_query=kayano+32+vs+gt+2000+comparison" },
    ],
  },
  {
    id: "saucony-endorphin-speed-5",
    brand: "Saucony",
    model: "Endorphin Speed 5",
    successor: "Endorphin Speed 6", // 2026-11-17 브랜드 공식몰 확인 — https://www.saucony.com/en/search?q=endorphin
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40830/saucony-endorphin-speed-5-23261039-720.jpg",
    colorways: ["블루/화이트", "블랙/골드"],
    widthOptions: ["D"],
    priceUsd: 175,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 엔돌핀 스피드 5", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EC%8A%A4%ED%94%BC%EB%93%9C", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%8A%A4%ED%94%BC%EB%93%9C%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Speed%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Speed%205", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-endorphin-speed-5",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 78],
    heightRangeCm: [158, 180],
    primaryBodyTypes: ["mid_light", "small_light"],
    uses: ["tempo", "racing", "daily"],
    hasCarbon: false,
    blurb: "훈련용 신발이에요. 빠른 훈련과 대회, 일상 달리기에 써요.",
    scienceBasis: "카본 플레이트는 들어 있지 않아요.",
    youtubeReviews: [
      { label: "Endorphin Speed 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+speed+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+엔도르핀+스피드+5+리뷰" },
      { label: "비교 영상 검색", url: "https://www.youtube.com/results?search_query=endorphin+speed+5+vs+pegasus+comparison" },
    ],
  },
  {
    id: "nike-pegasus-42",
    brand: "Nike",
    model: "Pegasus 42",
    imageUrl: "https://static.nike.com/a/images/t_default/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/60f3e594-5957-4e09-b665-01c421845f99/AIR+ZOOM+PEGASUS+42.png",
    colorways: ["블랙/앤스라사이트", "화이트/퓨어플래티넘"],
    widthOptions: ["D", "2E"],
    priceUsd: 135,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식 — 페가수스", url: "https://www.nike.com/kr/w/pegasus-shoes-8nexhzy7ok", isOfficial: true },
      { label: "무신사 — 나이키 페가수스 42", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2042", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2042", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%2042", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%2042", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-pegasus-42",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 85],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_light", "mid_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Pegasus 42 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+42+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+42+리뷰" },
      { label: "Pegasus 42 vs 41 비교 검색", url: "https://www.youtube.com/results?search_query=pegasus+42+vs+41+comparison" },
    ],
  },
  {
    id: "brooks-ghost-17",
    brand: "Brooks",
    model: "Ghost 17",
    successor: "Ghost 18",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40767/brooks-ghost-17-23734399-720.jpg",
    colorways: ["블루/화이트", "블랙/이브닝"],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 130,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — Ghost 17", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B3%A0%EC%8A%A4%ED%8A%B8+17", isOfficial: true },
      { label: "무신사 — 브룩스 고스트 17", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2017", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2017", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%2017", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%2017", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-ghost-17",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 92],
    heightRangeCm: [158, 192],
    primaryBodyTypes: ["mid_mid", "tall_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "폭을 B부터 4E까지 고를 수 있는 일상 달리기 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ghost 17 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+17+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+17+리뷰" },
      { label: "Ghost 17 vs Pegasus 42 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+17+vs+nike+pegasus+42" },
    ],
  },
  {
    id: "nb-1080-v15",
    brand: "New Balance",
    model: "Fresh Foam X 1080 v15",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41066/new-balance-1080-v-15-24327575-720.jpg",
    colorways: ["갤럭시", "블랙/화이트", "화이트/실버"],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 175,
    priceCheckedAt: "2026-12-16",
    priceKrw: 209000, // nbkorea.com 「1080 V15 (남성, 2E)」 NBPFGF701G 209,000원(할인 표시 없음) — 2026-12-16 hyun 님 화면. 찍은 화면은 2E 판, 수집기가 읽은 공식몰 값도 209,000. 전 값 229,000
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "뉴발란스 공식몰(nbkorea.com) — 1080 v15", url: "https://www.nbkorea.com/product/searchResult.action?schWord=1080%20V15", isOfficial: true },
      { label: "무신사 — 뉴발란스 1080 v15", url: "https://www.musinsa.com/search/goods?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%201080%20v15", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%201080%20v15", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%201080%20v15", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%201080%20v15", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-1080-v-15",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 98],
    heightRangeCm: [155, 192],
    primaryBodyTypes: ["mid_mid", "mid_light"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "1080 v15 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+1080+v15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+1080+v15+리뷰" },
      { label: "1080 v15 vs Triumph 23 검색", url: "https://www.youtube.com/results?search_query=nb+1080+v15+vs+triumph+23" },
    ],
  },
  {
    id: "saucony-triumph-23",
    brand: "Saucony",
    model: "Triumph 23",
    successor: "Triumph 24",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40870/saucony-triumph-23-23515039-720.jpg",
    colorways: ["화이트/블루", "블랙"],
    widthOptions: ["D"],
    priceUsd: 165,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 트라이엄프 23", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84", isOfficial: true },
      { label: "29CM 검색", url: "https://www.29cm.co.kr/store/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2023", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Triumph%2023", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Triumph%2023", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-triumph-23",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 95],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_mid", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Triumph 23 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+triumph+23+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+트라이엄프+23+리뷰" },
      { label: "Triumph 23 vs 1080 v15 검색", url: "https://www.youtube.com/results?search_query=triumph+23+vs+1080+v15" },
    ],
  },
  {
    id: "hoka-arahi-8",
    brand: "Hoka",
    model: "Arahi 8",
    successor: "Arahi 9",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40854/hoka-arahi-8-23493841-720.jpg",
    colorways: ["블랙/화이트", "블루/오렌지"],
    widthOptions: ["D", "2E"],
    priceUsd: 145,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 호카 아라히 8", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%208", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%208", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Arahi%208", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Arahi%208", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-arahi-8",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [68, 115],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_heavy", "tall_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "안정화 신발이에요. 발이 안쪽으로 쏠리는 편인 사람을 위해 만들었어요.",
    scienceBasis: "발 안쪽에 더 단단한 쿠션을 J 모양으로 넣었어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Arahi 8 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+arahi+8+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+아라히+8+리뷰" },
      { label: "Arahi 8 vs Kayano 32 검색", url: "https://www.youtube.com/results?search_query=hoka+arahi+8+vs+kayano+32" },
    ],
  },
  {
    id: "brooks-adrenaline-gts-25",
    brand: "Brooks",
    model: "Adrenaline GTS 25",
    successor: "Adrenaline GTS 26", // 2026-12-14 판매 확인 — https://www.runningwarehouse.com/Brooks_Adrenaline_GTS_26/descpage-BA26M01.html
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40955/brooks-adrenaline-gts-25-24879218-720.jpg",
    colorways: ["블루/화이트", "블랙/화이트"],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 135,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — GTS 25 검색", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0+GTS+25", isOfficial: true },
      { label: "무신사 — 브룩스 아드레날린 GTS 25", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2025", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2025", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Adrenaline%20GTS%2025", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Adrenaline%20GTS%2025", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-adrenaline-gts-25",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [65, 110],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_heavy", "tall_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "안정화 신발이에요. 폭을 B부터 4E까지 고를 수 있어요.",
    scienceBasis: "발 양옆에 무릎과 발이 안쪽으로 쏠리는 것을 줄이도록 만든 지지 구조가 있어요(브랜드 설명). 신발이 부상을 줄이는지는 확인되지 않았어요.",
    youtubeReviews: [
      { label: "Adrenaline GTS 25 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+adrenaline+gts+25+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+아드레날린+GTS+25+리뷰" },
      { label: "GTS 25 vs Kayano 32 검색", url: "https://www.youtube.com/results?search_query=adrenaline+gts+25+vs+kayano+32" },
    ],
  },
  {
    id: "asics-gel-nimbus-27",
    brand: "Asics",
    model: "Gel-Nimbus 27",
    successor: "Gel-Nimbus 29", // 2026-11-17 브랜드 공식몰 확인: 28·29 모두 판매, 최신 29 — https://www.asics.com/us/en-us/search/?q=nimbus
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40620/asics-gel-nimbus-27-22584818-720.jpg",
    colorways: ["블루/화이트", "블랙/카본"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 165,
    priceCheckedAt: "2026-12-16",
    priceKrw: 189000, // asics.co.kr 「젤 님버스 27」 정가 189,000원(할인가 151,200원) — 2026-12-16 hyun 님 화면. 전 값 229,000
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 지금은 젤님버스 28", url: "https://www.asics.co.kr/goods/search?search_text=Gel-Nimbus", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%EB%8B%98%EB%B2%84%EC%8A%A4%2027", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Nimbus%2027", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Nimbus%2027", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gel-nimbus-27",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [65, 115],
    heightRangeCm: [165, 200],
    primaryBodyTypes: ["tall_mid", "mid_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "밑창 안에 젤 쿠션이 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Nimbus 27 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel+nimbus+27+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+님버스+27+리뷰" },
      { label: "Nimbus 27 vs Bondi 9 검색", url: "https://www.youtube.com/results?search_query=nimbus+27+vs+bondi+9+comparison" },
    ],
  },
  {
    id: "mizuno-wave-rider-29",
    brand: "Mizuno",
    model: "Wave Rider 29",
    successor: "Wave Rider 30",
    imageUrl: "https://kor.mizuno.com/web/product/medium/202512/8a978aeefd4fa2187bb3cb477417a779.jpg",
    colorways: ["화이트/블루", "블랙/실버"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=wave+rider+29", isOfficial: true },
      { label: "무신사 — 미즈노 웨이브 라이더 29", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2029", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2029", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rider%2029", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rider%2029", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-rider-29",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 90],
    heightRangeCm: [165, 195],
    primaryBodyTypes: ["tall_mid", "mid_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "밑창 안에 물결 모양 판(웨이브 플레이트)이 들어 있어요. 카본은 아니에요.",
    youtubeReviews: [
      { label: "Wave Rider 29 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rider+29+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브라이더+29+리뷰" },
      { label: "Wave Rider 29 vs Ghost 17 검색", url: "https://www.youtube.com/results?search_query=wave+rider+29+vs+ghost+17" },
    ],
  },
  // 2026-11-24 「Ultraboost 25」 → 「Ultraboost 5X」로 바꿈(hyun 님 「없으면 있는 거로」).
  // 무엇이 틀렸나: 「Ultraboost 25」라는 상품이 아디다스 한국·미국 공식몰에 없고, 출처였던 runrepeat.com/adidas-ultraboost-25 는
  //   「찾을 수 없음」이었다. 사진은 Ultraboost 5 였고 값(330g·40mm·$200·279,000원)은 어느 모델과도 맞지 않았다(2026-11-23 check:all 사진 경고에서 발견).
  // 지금 값: 아디다스 한국 공식몰이 파는 울트라부스트 5X(상품 IH3110)의 상품 정보에서 2026-11-24 직접 읽음. 공식 표기가 없는 칸(쿠션 단계)은 비움
  {
    id: "adidas-ultraboost-5x",
    brand: "Adidas",
    model: "Ultraboost 5X",
    // 한국 공식몰 상품 IH3110 의 대표 사진(상품 정보의 첫 사진 · og:image). 화면 캡처 도구가 이 몰에서 멈춰 눈으로는 맞대 보지 못했다 → PR 에 남김
    imageUrl: "https://assets.adidas.com/images/w_800,f_auto,q_auto/8b8df54e102b4d948d5b27b9a0174e02_9366/5X_Black_IH3110_HM1.jpg",
    colorways: ["코어 블랙"],     // 한국몰 상품 색 「Core Black / Cloud White / Carbon」
    widthOptions: ["D"],          // 한국몰 「레귤러 핏」 — 넓은 폭 판은 확인 못 함
    priceUsd: 180,                // 미국몰(adidas.com/us) 「Ultraboost 5X … $180 Original price」(2026-11-23 검색 화면)
    priceCheckedAt: "2026-11-24",
    priceKrw: 199000,             // 한국몰 「199,000 원 정상가」(할인가는 쓰지 않음)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰", url: "https://www.adidas.co.kr/search?q=Ultraboost", isOfficial: true },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Ultraboost%205X", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Ultraboost%205X", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://www.adidas.co.kr/%EC%9A%B8%ED%8A%B8%EB%9D%BC%EB%B6%80%EC%8A%A4%ED%8A%B8-5x/IH3110.html",
    stability: "neutral",         // 한국몰 상품 정보에 안정화·지지 표기가 없다
    uses: ["daily", "long"],      // 한국몰 상품 정보 best_for 「Everyday」 · distance 「long 0-42+km」
    hasCarbon: false,             // 상품 설명에 판(플레이트) 언급 없음
    blurb: "일상 달리기와 장거리에 쓰는 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ultraboost 5X 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+ultraboost+5x+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+울트라부스트+5X+리뷰" },
    ],
  },
  {
    id: "nike-vaporfly-4",
    brand: "Nike",
    model: "ZoomX Vaporfly 4",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40754/nike-vaporfly-4-22860848-720.jpg",
    colorways: ["클라우드 화이트/볼트", "네온 옐로우"],
    widthOptions: ["D"],
    priceUsd: 265,
    priceKrw: 319000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰", url: "https://www.nike.com/kr/w?q=vaporfly+4", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B2%A0%EC%9D%B4%ED%8D%BC%ED%94%8C%EB%9D%BC%EC%9D%B4%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20ZoomX%20Vaporfly%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20ZoomX%20Vaporfly%204", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-vaporfly-4",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 82],
    heightRangeCm: [158, 192],
    primaryBodyTypes: ["tall_mid", "mid_light"],
    uses: ["racing"],
    hasCarbon: true,
    blurb: "아주 가벼운 카본 플레이트 대회용 신발이에요.",
    scienceBasis: "카본 플레이트와 가벼운 쿠션을 함께 넣은 대회용 설계예요(브랜드 설명).",
    youtubeReviews: [
      { label: "Vaporfly 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+vaporfly+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+베이퍼플라이+4+리뷰" },
      { label: "Vaporfly 4 vs Adios Pro 4 검색", url: "https://www.youtube.com/results?search_query=vaporfly+4+vs+adios+pro+4" },
    ],
  },
  {
    id: "hoka-bondi-9-wide",
    brand: "Hoka",
    model: "Bondi 9 (Wide)",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40639/hoka-bondi-9-22560581-720.jpg",
    colorways: ["블랙/블랙", "화이트/화이트"],
    widthOptions: ["2E", "4E"],
    priceUsd: 175,
    // 2026-12-23 온유어마크 정상 판매가 229,000(1162013SCCG). KREAM 발매가는 219,000(1162013-BBLC, products/425660) → 높은 값(hyun 님)
    priceKrw: 229000,
    priceCheckedAt: "2026-12-23",
    priceSource: "온유어마크",
    priceSourceUrl: "https://onyourmark-running.com/product/%ED%98%B8%EC%B9%B4-%EB%B3%B8%EB%94%94-9-%EC%99%80%EC%9D%B4%EB%93%9C1162013sccg/4808/category/661/display/1/",
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 호카 본디 9 와이드", url: "https://www.musinsa.com/products/4703343", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%B3%B8%EB%94%94%209%20%EC%99%80%EC%9D%B4%EB%93%9C", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Bondi%209%20Wide", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Bondi%209%20Wide", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-bondi-9",
    stability: "neutral",
    footTypes: ["neutral", "flat"],
    weightRangeKg: [82, 140],
    heightRangeCm: [170, 200],
    primaryBodyTypes: ["tall_heavy", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "폭 2E·4E로만 나오는 넓은 발볼용 모델이에요.",
    scienceBasis: "기본 모델보다 넓은 틀로 만들었어요.",
    youtubeReviews: [
      { label: "Bondi 9 Wide 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+bondi+9+wide+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+본디+와이드+리뷰" },
      { label: "와이드 러닝화 비교 검색", url: "https://www.youtube.com/results?search_query=hoka+bondi+9+wide+vs+regular" },
    ],
  },
  {
    id: "brooks-beast-24",
    brand: "Brooks",
    model: "Beast 24",
    successor: "Beast GTS 26",
    // ⚠️ 2026-09-06: 옛 브룩스 cloudinary 이미지가 **죽었다**(브라우저 확인, onError → 회색 폴백).
    // 2026-09-26: RunRepeat 에서는 이 신발이 「Beast GTS 24」라는 이름으로 있다(/brooks-beast-24 는 404,
    //   /brooks-beast-gts-24 는 존재). 그 페이지의 대표 이미지를 **브라우저에서 실제 로드된 주소 그대로** 옮김.
    //   sourceUrl 도 같이 고침. 모델명은 기존 표기를 유지(스펙은 이번에 다시 대조하지 않음).
    //   2026-09-28: 같은 사진의 가로 720px 버전으로 바꿈(파일 맨 위 imageUrl 규칙).
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40513/brooks-beast-gts-24-22195093-720.jpg",
    colorways: ["블루/화이트", "블랙/실버"],
    widthOptions: ["2E", "4E"],
    priceUsd: 155,
    priceKrw: 215000,
    krAvailability: "kr_parallel",
    buyLinks: [
      // 2026-09-28 check:links:kr: 브룩스 공식몰 「비스트」 검색이 결과 없음 알림창을 띄운다 → 링크를 내렸다
      // 2026-09-28 check:links:kr: KREAM 에 비스트 24 가 없다(비스트 GTS 26 만) → 링크를 내렸다
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Beast%2024", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Beast%2024", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-beast-gts-24",
    stability: "motion_control",
    footTypes: ["flat"],
    weightRangeKg: [90, 140],
    heightRangeCm: [170, 200],
    primaryBodyTypes: ["tall_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "발이 안쪽으로 쏠리는 것을 강하게 잡도록 만든 신발(모션컨트롤)이에요. 폭 2E·4E로 나와요.",
    scienceBasis: "발 안쪽을 비스듬히 받치는 단단한 구조가 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Brooks Beast 24 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+beast+24+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+비스트+24+리뷰" },
      { label: "모션컨트롤 비교 검색", url: "https://www.youtube.com/results?search_query=brooks+beast+24+vs+adrenaline" },
    ],
  },
  {
    id: "mizuno-wave-sky-9",
    brand: "Mizuno",
    model: "Wave Sky 9",
    imageUrl: "https://kor.mizuno.com/web/product/medium/202512/c5e003fbde4dc4c9d5192afb56c9e808.jpg",
    colorways: ["화이트/블루", "블랙/실버"],
    widthOptions: ["D", "2E"],
    priceUsd: 150,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=wave+sky+9", isOfficial: true },
      { label: "무신사 — 미즈노 웨이브 스카이 9", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%8A%A4%EC%B9%B4%EC%9D%B4%209", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%8A%A4%EC%B9%B4%EC%9D%B4%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Sky%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Sky%209", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-sky-9",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [60, 100],
    heightRangeCm: [165, 195],
    primaryBodyTypes: ["tall_mid", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "밑창 안에 물결 모양 판(웨이브 플레이트)이 들어 있어요.",
    youtubeReviews: [
      { label: "Wave Sky 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+sky+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브스카이+9+리뷰" },
      { label: "비교 영상 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+sky+9+vs+comparison" },
    ],
  },
  {
    id: "asics-superblast-2",
    brand: "Asics",
    model: "Superblast 2",
    successor: "Superblast 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40450/asics-superblast-2-21749161-720.jpg",
    colorways: ["화이트/옐로우", "블랙/화이트"],
    widthOptions: ["D"],
    priceUsd: 200,
    priceKrw: 279000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 지금은 슈퍼블라스트 3", url: "https://www.asics.co.kr/goods/search?search_text=Superblast", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%88%98%ED%8D%BC%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Superblast%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Superblast%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-superblast-2",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 95],
    heightRangeCm: [158, 195],
    primaryBodyTypes: ["tall_mid", "mid_mid"],
    uses: ["daily", "long", "racing"],
    hasCarbon: false,
    blurb: "카본 플레이트가 없는 신발이에요. 일상 달리기와 장거리, 대회에 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Superblast 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+superblast+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+수퍼블라스트+2+리뷰" },
      { label: "Superblast vs Nimbus 27 검색", url: "https://www.youtube.com/results?search_query=superblast+2+vs+nimbus+27" },
    ],
  },
  {
    id: "nb-860-v15",
    brand: "New Balance",
    model: "860 v15",
    imageUrl: "https://image.msscdn.net/images/goods_img/20250219/4802737/4802737_17399226804049_500.jpg",
    colorways: ["화이트/블루", "블랙/화이트"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 135,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "뉴발란스 공식몰(nbkorea.com) — 860 v15", url: "https://www.nbkorea.com/product/searchResult.action?schWord=860%20V15", isOfficial: true },
      { label: "무신사 — 뉴발란스 860 v15", url: "https://www.musinsa.com/search/goods?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20860%20v15", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20860%20v15", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20860%20v15", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20860%20v15", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-860-v-15", // 2026-11-24 옛 주소 404
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [55, 95],
    heightRangeCm: [155, 190],
    primaryBodyTypes: ["mid_mid", "tall_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "폭 4E까지 나오는 안정화 신발이에요. 발이 안쪽으로 쏠리는 편인 사람을 위해 만들었어요.",
    scienceBasis: "발 안쪽에 더 단단한 쿠션을 넣었어요(브랜드 설명).",
    youtubeReviews: [
      { label: "860 v15 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+860+v15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+860+v15+리뷰" },
      { label: "860 vs GT-2000 비교 검색", url: "https://www.youtube.com/results?search_query=nb+860+v15+vs+gt+2000+14" },
    ],
  },
  {
    id: "saucony-guide-18",
    brand: "Saucony",
    model: "Guide 18",
    successor: "Guide 19",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40636/saucony-guide-18-22687917-720.jpg",
    colorways: ["화이트/블루", "블랙/화이트"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 189000,
    krAvailability: "kr_parallel",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 지금은 가이드 19", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EA%B0%80%EC%9D%B4%EB%93%9C", isOfficial: true },
      // 2026-09-28 check:links:kr: 29CM 「써코니 가이드」 검색에 가이드 18·19 가 없다(프로그리드 가이드 7 만) → 링크를 내렸다
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EA%B0%80%EC%9D%B4%EB%93%9C%2018", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Guide%2018", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Guide%2018", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-guide-18",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [55, 90],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_mid", "mid_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "발이 안쪽으로 쏠리는 편인 사람을 위해 만든 일상 달리기 안정화 신발이에요.",
    scienceBasis: "발의 안쪽 쏠림을 부드럽게 줄이도록 만든 구조가 있어요(브랜드 설명). 신발이 부상을 줄이는지는 확인되지 않았어요.",
    youtubeReviews: [
      { label: "Guide 18 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+18+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+가이드+18+리뷰" },
      { label: "Guide vs Adrenaline GTS 비교 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+18+vs+adrenaline+gts" },
    ],
  },
  {
    id: "on-cloudrunner-3",
    brand: "On",
    model: "Cloudrunner 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41111/on-cloudrunner-3-25074297-720.jpg",
    colorways: ["블랙/이클립스", "화이트/빙하"],
    widthOptions: ["D"],
    priceUsd: 155,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "온 공식몰(on.com) — 클라우드러너 3", url: "https://www.on.com/ko-kr/products/cloudrunner-3-m-3mg1007/mens/black-black-shoes-3MG10071043", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%9F%AC%EB%84%88%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudrunner%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudrunner%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudrunner-3",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 90],
    heightRangeCm: [155, 190],
    primaryBodyTypes: ["mid_mid", "tall_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요.",
    scienceBasis: "바닥에 속이 빈 작은 쿠션 칸이 줄지어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Cloudrunner 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudrunner+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드러너+3+리뷰" },
      { label: "On vs Hoka 비교 검색", url: "https://www.youtube.com/results?search_query=on+cloudrunner+3+vs+hoka+clifton" },
    ],
  },
  {
    id: "brooks-glycerin-22",
    brand: "Brooks",
    model: "Glycerin 22",
    successor: "Glycerin 23",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40658/brooks-glycerin-22-22723203-720.jpg",
    colorways: ["블루/화이트", "블랙/화이트"],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 160,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — Glycerin 22", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0+22", isOfficial: true },
      { label: "무신사 — 브룩스 글리세린 22", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2022", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2022", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%2022", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%2022", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-glycerin-22",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [65, 110],
    heightRangeCm: [165, 200],
    primaryBodyTypes: ["tall_heavy", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "폭을 B부터 4E까지 고를 수 있어요.",
    youtubeReviews: [
      { label: "Glycerin 22 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+22+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+22+리뷰" },
      { label: "Glycerin vs 1080 v15 검색", url: "https://www.youtube.com/results?search_query=glycerin+22+vs+1080+v15" },
    ],
  },
  {
    id: "nike-infinity-run-4",
    brand: "Nike",
    model: "InfinityRN 4",
    // 2026-09-06: 나이키 이미지 URL이 200으로 "IMAGE UNAVAILABLE" 플레이스홀더를 주고 있었다
    //   (check:images·onError 둘 다 통과하는 종류). 카테고리 링크(`/kr/w/infinity-run-shoes-56j6z`)도 사라졌다.
    // 2026-09-27: 사진을 RunRepeat 대표 이미지로 교체(WebFetch 가 이미지 응답을 돌려줌을 확인),
    //   공식몰 링크는 검색형으로 바꿨다. 나이키 코리아 검색에 InfinityRN 4 가 안 나온다 — 단종 여부는 여전히 미확인이라
    //   successor 는 비워 둔다.
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40120/nike-infinity-rn-4-21212249-720.jpg",
    colorways: ["블랙/앤스라사이트", "화이트/퓨어플래티넘"],
    widthOptions: ["D", "2E"],
    priceUsd: 160,
    // 2026-12-23 KREAM 「리액트X 인피니티 런 4 블랙 앤트러사이트」 · 모델번호 DR2665-004 · 발매가 179,000원(여성 DR2670-102 도 같음). 전 값 199,000 은 확인 기록이 없던 추산
    priceKrw: 179000,
    priceCheckedAt: "2026-12-23",
    priceSource: "KREAM",
    priceSourceUrl: "https://kream.co.kr/products/201044",
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-09-28 check:links:kr + 크롬: 나이키 코리아 검색(「인피니티런 4」「infinity run 4」)에 이 모델이 없다 → 공식몰 링크를 내렸다
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%9D%B8%ED%94%BC%EB%8B%88%ED%8B%B0%EB%9F%B0%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20InfinityRN%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20InfinityRN%204", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-infinityrn-4", // 2026-11-24 옛 주소 404
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [55, 100],
    heightRangeCm: [158, 195],
    primaryBodyTypes: ["tall_heavy", "mid_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "안정화 신발이에요.",
    scienceBasis: "발을 받쳐 주는 안정화 구조가 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "InfinityRN 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+infinityrn+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+인피니티런+4+리뷰" },
      { label: "InfinityRN 4 vs Adrenaline GTS 검색", url: "https://www.youtube.com/results?search_query=infinityrn+4+vs+adrenaline+gts" },
    ],
  },
  {
    id: "mizuno-wave-inspire-22",
    brand: "Mizuno",
    model: "Wave Inspire 22",
    imageUrl: "https://kor.mizuno.com/web/product/medium/202606/bfef1a789cfd93e3afe3527578a4d42e.jpg",
    colorways: ["블루/화이트", "블랙/실버"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=wave+inspire+22", isOfficial: true },
      { label: "무신사 — 미즈노 웨이브 인스파이어 22", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%9D%B8%EC%8A%A4%ED%8C%8C%EC%9D%B4%EC%96%B4%2022", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%9D%B8%EC%8A%A4%ED%8C%8C%EC%9D%B4%EC%96%B4%2022", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Inspire%2022", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Inspire%2022", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-inspire-22",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [65, 110],
    heightRangeCm: [165, 200],
    primaryBodyTypes: ["tall_heavy", "mid_heavy"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "안정화 신발이에요.",
    scienceBasis: "발 안쪽을 받쳐 주는 물결 모양 판이 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Wave Inspire 22 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+inspire+22+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브인스파이어+22+리뷰" },
      { label: "비교 영상 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+inspire+22+vs+comparison" },
    ],
  },
  {
    id: "asics-novablast-5",
    brand: "Asics",
    model: "Novablast 5",
    successor: "Novablast 6",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40608/asics-novablast-5-22312736-720.jpg",
    colorways: ["블루/화이트", "블랙/화이트", "옐로우/그린"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceCheckedAt: "2026-12-16",
    priceKrw: 169000, // asics.co.kr 「노바블라스트 5」 169,000원 — 2026-12-16 hyun 님 화면. 전 값 179,000 은 노바블라스트 6 값
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 지금은 노바블라스트 6", url: "https://www.asics.co.kr/c/novablast-5", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4+%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8+5", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Novablast%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Novablast%205", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-novablast-5",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 85],
    heightRangeCm: [148, 192],
    primaryBodyTypes: ["mid_light", "mid_mid", "small_mid"],
    uses: ["daily", "long", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리와 빠른 훈련에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Novablast 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+novablast+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+노바블라스트+5+리뷰" },
      { label: "Novablast 5 vs Superblast 2 검색", url: "https://www.youtube.com/results?search_query=novablast+5+vs+superblast+2" },
    ],
  },
  {
    id: "asics-gel-cumulus-27",
    brand: "Asics",
    model: "Gel-Cumulus 27",
    successor: "Gel-Cumulus 28",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40699/asics-gel-cumulus-27-22918744-720.jpg",
    colorways: ["블랙/코랄 리프", "화이트/블루"],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 140,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-09-28 check:links:kr + 크롬: 아식스 한국몰 큐뮬러스 검색 결과가 라이프스타일 큐뮬러스 16 뿐 → 공식몰 링크를 내렸다
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%ED%81%90%EB%AC%BC%EB%9F%AC%EC%8A%A4%2027", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Cumulus%2027", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Cumulus%2027", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gel-cumulus-27",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 85],
    heightRangeCm: [150, 185],
    primaryBodyTypes: ["mid_light", "mid_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "밑창 안에 젤 쿠션이 들어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Gel-Cumulus 27 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel+cumulus+27+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+큐물러스+27+리뷰" },
      { label: "Cumulus 27 vs Nimbus 27 검색", url: "https://www.youtube.com/results?search_query=cumulus+27+vs+nimbus+27" },
    ],
  },
  {
    id: "hoka-mach-6",
    brand: "Hoka",
    model: "Mach 6",
    successor: "Mach 7",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40333/hoka-mach-6-21454844-720.jpg",
    colorways: ["블루/에메랄드", "블랙/화이트"],
    widthOptions: ["D"],
    priceUsd: 145,
    priceKrw: 185000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10: 무신사 「호카 마하 6」 검색 0건(크롬 확인)이라 뺐다 — 다나와·크림에서 판다
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4+%EB%A7%88%ED%95%98+6", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mach%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mach%206", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-mach-6",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 80],
    heightRangeCm: [148, 178],
    primaryBodyTypes: ["small_light", "mid_light", "small_mid"],
    uses: ["tempo", "daily"],
    hasCarbon: false,
    blurb: "훈련용 신발이에요. 빠른 훈련과 일상 달리기에 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hoka Mach 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+마하+6+리뷰" },
      { label: "Mach 6 vs Clifton 10 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+6+vs+clifton+10" },
    ],
  },
  {
    id: "saucony-ride-18",
    brand: "Saucony",
    model: "Ride 18",
    successor: "Ride 19",
    imageUrl: "https://gazellesports.com/cdn/shop/files/S21000-100_1.jpg?v=1734443649",
    colorways: ["화이트/블루", "블랙/레드"],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 205000,
    krAvailability: "kr_parallel",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "써코니 공식몰(saucony.co.kr) — 지금은 라이드 19", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EB%9D%BC%EC%9D%B4%EB%93%9C%2019", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Ride+18", isOfficial: false },
      { label: "29CM 검색 — 지금은 라이드 19", url: "https://www.29cm.co.kr/store/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%2018", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Ride%2018", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Ride%2018", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-ride-18",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 90],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_mid", "mid_light", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ride 18 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+18+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+라이드+18+리뷰" },
      { label: "Ride 18 vs Pegasus 42 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+18+vs+pegasus+42" },
    ],
  },
  {
    id: "nike-pegasus-plus",
    brand: "Nike",
    model: "Pegasus Plus",
    // 2026-09-06 나이키 코리아에서 직접 확인 — "나이키 페가수스 플러스 2"가
    // **신제품 배지를 달고** 올라와 있다(nike.com/kr/w/pegasus-shoes-8nexhzy7ok).
    // 이 신발이 나빠진 건 아니지만 구형임을 숨기면 이 사이트의 주장이 무너진다.
    successor: "Pegasus Plus 2",
    // 2026-09-27: 나이키 이미지가 "IMAGE UNAVAILABLE" 플레이스홀더였던 것을 RunRepeat 1세대 대표 이미지로 교체
    //   (WebFetch 가 이미지 응답을 돌려줌을 확인). 같은 날 hasCarbon 을 true → false 로 정정 —
    //   RunRepeat 「no plate」, 이 항목의 scienceBasis 도 원래 「플레이트 없이」라고 적혀 있었다. 정가도 209,000 → 219,000.
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40527/nike-pegasus-plus-22083897-720.jpg",
    colorways: ["화이트/볼트", "블랙/앤스라사이트"],
    widthOptions: ["D"],
    priceUsd: 160,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 페가수스 플러스", url: "https://www.nike.com/kr/w/pegasus-shoes-8nexhzy7ok", isOfficial: true },
      { label: "무신사 — 나이키 페가수스 플러스", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%20%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4+%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4+%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%20Plus", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%20Plus", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-pegasus-plus",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 78],
    heightRangeCm: [150, 185],
    primaryBodyTypes: ["mid_light", "small_light", "small_mid"],
    uses: ["tempo", "daily", "racing"],
    hasCarbon: false,
    blurb: "훈련용 신발이에요. 빠른 훈련과 일상 달리기, 대회에 써요.",
    scienceBasis: "플레이트 없이 신발 길이 전체에 가벼운 쿠션을 넣었어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Pegasus Plus 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+plus+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+플러스+리뷰" },
      { label: "Pegasus Plus vs Pegasus 42 검색", url: "https://www.youtube.com/results?search_query=pegasus+plus+vs+pegasus+42" },
    ],
  },
  {
    id: "on-cloudmonster-2",
    brand: "On",
    model: "Cloudmonster 2",
    successor: "Cloudmonster 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40327/on-cloudmonster-2-21369854-720.jpg",
    colorways: ["아이스/플래시", "블랙/이클립스"],
    widthOptions: ["D"],
    priceUsd: 170,
    priceKrw: 229000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "온 공식몰(on.com) — 지금은 클라우드몬스터 3", url: "https://www.on.com/ko-kr/products/cloudmonster-3-m-3mg1005/mens/ivory-topaz-shoes-3MG10055261", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8+%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%AA%AC%EC%8A%A4%ED%84%B0+2", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudmonster%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudmonster%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudmonster-2",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 95],
    heightRangeCm: [155, 190],
    primaryBodyTypes: ["mid_mid", "tall_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "바닥에 큰 쿠션 칸이 줄지어 있어요(브랜드 설명).",
    youtubeReviews: [
      { label: "Cloudmonster 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudmonster+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드몬스터+2+리뷰" },
      { label: "Cloudmonster 2 vs Clifton 10 검색", url: "https://www.youtube.com/results?search_query=cloudmonster+2+vs+clifton+10" },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 여성 전용 라스트(Women's Last) 모델 — 2025~2026 현행 판매
  // 근거: Wunderlich & Cavanagh (2001) — 여성 발은 남성 발의 축소판이 아님
  //       (좁은 힐 + 낮은 발등 볼륨 + 다른 폼 경도). 여성 선택 시에만 노출됨.
  //       무게/가격은 여성(WW) 기준. 한국 여성 '좁은힐+넓은앞볼' 콤비네이션 발 고려해 폭 옵션 표기.
  // ════════════════════════════════════════════════════════════════
  {
    id: "brooks-ghost-17-w",
    variantOf: "brooks-ghost-17",
    brand: "Brooks",
    model: "Ghost 17 (여성)",
    successor: "Ghost 18",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40767/brooks-ghost-17-23734399-720.jpg",
    colorways: ["피치/라벤더", "화이트/실버"],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 130,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 고스트 17 여성", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B3%A0%EC%8A%A4%ED%8A%B8+17", isOfficial: true },
      { label: "무신사 — 브룩스 고스트 17", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2017", isOfficial: false },
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=브룩스+고스트+17+여성", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%2017%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%2017%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/brooks-ghost-17",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 75],
    heightRangeCm: [150, 175],
    primaryBodyTypes: ["small_mid", "mid_light", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Ghost 17의 여성용이에요. 폭은 B부터 2E까지 있어요.",
    scienceBasis: "여성용 틀로 만든 모델이에요. 여성 발은 남성 발을 줄인 모양이 아니라는 측정 연구가 있어요(Wunderlich & Cavanagh 2001).",
    genderFit: "womens_last",
    womensWidths: ["B", "D", "2E"],
    forefootFit: "standard",
    instepVolume: "low",
    genderNote: "여성용 틀로 만들었어요. 무게와 가격은 여성용(WW) 기준이에요. 앞볼이 넓으면 2E 폭이 있어요.",
    youtubeReviews: [
      { label: "Ghost 17 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+17+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+17+여성+리뷰" },
      { label: "여성 데일리화 비교 검색", url: "https://www.youtube.com/results?search_query=best+womens+daily+running+shoe+2025" },
    ],
  },
  {
    id: "brooks-glycerin-22-w",
    variantOf: "brooks-glycerin-22",
    brand: "Brooks",
    model: "Glycerin 22 (여성)",
    successor: "Glycerin 23",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40658/brooks-glycerin-22-22723203-720.jpg",
    colorways: ["로즈/그레이", "블랙/핑크"],
    widthOptions: ["B", "D"],
    priceUsd: 165,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 글리세린 22 여성", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0+22", isOfficial: true },
      { label: "무신사 — 브룩스 글리세린 22", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2022", isOfficial: false },
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=브룩스+글리세린+22+여성", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%2022%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%2022%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/brooks-glycerin-22",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [48, 85],
    heightRangeCm: [152, 178],
    primaryBodyTypes: ["mid_light", "mid_mid", "small_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Glycerin 22의 여성용이에요. 장거리에도 써요.",
    scienceBasis: "여성용 틀로 만든 모델이에요.",
    genderFit: "womens_last",
    womensWidths: ["B", "D"],
    forefootFit: "standard",
    instepVolume: "low",
    genderNote: "여성용 틀로 만들었어요. 발등이 높은 편이면 끈을 묶었을 때 눌리지 않는지 신어 보길 권해요.",
    youtubeReviews: [
      { label: "Glycerin 22 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+22+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+22+여성+리뷰" },
      { label: "여성 쿠션화 비교 검색", url: "https://www.youtube.com/results?search_query=best+womens+max+cushion+running+shoe" },
    ],
  },
  {
    id: "brooks-adrenaline-gts-25-w",
    variantOf: "brooks-adrenaline-gts-25",
    brand: "Brooks",
    model: "Adrenaline GTS 25 (여성)",
    successor: "Adrenaline GTS 26", // 2026-12-14 판매 확인(남성판 상품 페이지) — https://www.runningwarehouse.com/Brooks_Adrenaline_GTS_26/descpage-BA26M01.html
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40955/brooks-adrenaline-gts-25-24879218-720.jpg",
    colorways: ["블루/코랄", "그레이/민트"],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 140,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 아드레날린 GTS 25 여성", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0", isOfficial: true },
      { label: "무신사 — 브룩스 아드레날린 GTS 25", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2025", isOfficial: false },
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=브룩스+아드레날린+GTS+25+여성", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Adrenaline%20GTS%2025%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Adrenaline%20GTS%2025%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/brooks-adrenaline-gts-25",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [48, 82],
    heightRangeCm: [150, 176],
    primaryBodyTypes: ["small_mid", "mid_light", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Adrenaline GTS 25의 여성용이에요. 발이 안쪽으로 쏠리는 편인 사람을 위한 안정화 신발이에요.",
    scienceBasis: "발 양옆에 무릎과 발이 안쪽으로 쏠리는 것을 줄이도록 만든 지지 구조가 있어요(브랜드 설명). 여성의 고관절·무릎 각도가 남성과 다르다는 연구(Ferber 2003)는 있어요. 신발이 그 차이나 부상을 줄이는지는 확인되지 않았어요.",
    genderFit: "womens_last",
    womensWidths: ["B", "D", "2E"],
    forefootFit: "standard",
    instepVolume: "low",
    genderNote: "여성용 틀로 만든 안정화 신발이에요.",
    youtubeReviews: [
      { label: "Adrenaline GTS 25 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+adrenaline+gts+25+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+아드레날린+25+여성+리뷰" },
      { label: "여성 안정화 비교 검색", url: "https://www.youtube.com/results?search_query=best+womens+stability+running+shoe+2025" },
    ],
  },
  {
    id: "asics-gel-kayano-32-w",
    variantOf: "asics-gel-kayano-32",
    brand: "Asics",
    model: "Gel-Kayano 32 (여성)",
    successor: "Gel-Kayano 33",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40809/asics-gel-kayano-32-23240127-720.jpg",
    colorways: ["화이트/로즈골드", "퓨어실버/핑크"],
    widthOptions: ["B", "D"],          // 2026-12-23 sourceUrl 의 Women 줄 「Normal, Wide」(여성 B·D) — 2E 는 없다
    priceUsd: 165,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰(asics.co.kr) — 지금은 젤카야노 33", url: "https://www.asics.co.kr/goods/search?search_text=Gel-Kayano", isOfficial: true },
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=아식스+젤카야노+32+여성", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Kayano%2032%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Kayano%2032%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/asics-gel-kayano-32",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [50, 85],
    heightRangeCm: [152, 178],
    primaryBodyTypes: ["mid_mid", "mid_heavy", "small_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Gel-Kayano 32의 여성용이에요. 안정화 신발이에요.",
    scienceBasis: "발 안쪽을 받쳐 주는 구조가 들어 있어요(브랜드 설명). 여성용 틀로 만들었어요.",
    genderFit: "womens_last",
    womensWidths: ["B", "D"],
    forefootFit: "standard",
    instepVolume: "standard",
    genderNote: "여성용 틀로 만든 안정화 신발이에요. 앞볼이 넓으면 D 폭이 있어요.",
    youtubeReviews: [
      { label: "Gel-Kayano 32 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel+kayano+32+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+카야노+32+여성+리뷰" },
      { label: "여성 안정화 비교 검색", url: "https://www.youtube.com/results?search_query=kayano+32+vs+adrenaline+gts+25" },
    ],
  },
  {
    id: "nike-pegasus-42-w",
    variantOf: "nike-pegasus-42",
    brand: "Nike",
    model: "Pegasus 42 (여성)",
    imageUrl: "https://static.nike.com/a/images/t_default/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/b56674cf-5fee-4d0f-8c16-839a2f09e5a0/W+NIKE+AIR+ZOOM+PEGASUS+42.png",
    colorways: ["펄 핑크/화이트", "블랙/멀티"],
    widthOptions: ["B", "D"],
    priceUsd: 140,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 페가수스 42 여성", url: "https://www.nike.com/kr/w?q=%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4+42", isOfficial: true },
      { label: "무신사 — 나이키 페가수스 42", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2042", isOfficial: false },
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=나이키+페가수스+42+여성", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%2042%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%2042%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/nike-pegasus-42",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 72],
    heightRangeCm: [150, 174],
    primaryBodyTypes: ["small_light", "small_mid", "mid_light"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Pegasus 42의 여성용이에요. 앞쪽이 좁은 편이라 발볼이 넓으면 맞지 않을 수 있어요.",
    scienceBasis: "여성용 틀로 만들어 뒤꿈치가 좁은 편이에요. 앞쪽도 좁은 편이에요.",
    genderFit: "womens_last",
    womensWidths: ["B", "D"],
    forefootFit: "narrow",
    instepVolume: "low",
    genderNote: "여성용 틀이지만 앞쪽이 좁은 편이에요. 발볼이 넓으면 Ghost·Glycerin 여성용을 먼저 신어 보길 권해요.",
    youtubeReviews: [
      { label: "Pegasus 42 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+42+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+42+여성+리뷰" },
      { label: "페가수스 42 핏 가이드 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+42+fit+narrow" },
    ],
  },
  {
    id: "saucony-guide-18-w",
    variantOf: "saucony-guide-18",
    brand: "Saucony",
    model: "Guide 18 (여성)",
    successor: "Guide 19",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40636/saucony-guide-18-22687917-720.jpg",
    colorways: ["라일락/오로라", "포그/핑크"],
    widthOptions: ["B", "D"],
    priceUsd: 140,
    priceKrw: 189000,
    krAvailability: "kr_parallel",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 지금은 가이드 19", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EA%B0%80%EC%9D%B4%EB%93%9C", isOfficial: true },
      // 2026-09-28 check:links:kr: 29CM 「써코니 가이드」 검색에 가이드 18·19 가 없다(프로그리드 가이드 7 만) → 링크를 내렸다
      { label: "KREAM (정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EA%B0%80%EC%9D%B4%EB%93%9C%2018", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Guide%2018%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Guide%2018%20%28%EC%97%AC%EC%84%B1%29", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/saucony-guide-18",
    stability: "stability",
    footTypes: ["flat", "neutral"],
    weightRangeKg: [45, 78],
    heightRangeCm: [150, 175],
    primaryBodyTypes: ["small_mid", "mid_light", "small_light"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Guide 18의 여성용이에요.",
    scienceBasis: "발의 안쪽 쏠림을 부드럽게 줄이도록 만든 구조가 있어요(브랜드 설명). 신발이 부상을 줄이는지는 확인되지 않았어요.",
    genderFit: "womens_last",
    womensWidths: ["B", "D"],
    forefootFit: "standard",
    instepVolume: "low",
    genderNote: "여성용 틀로 만든 안정화 신발이고, 안정화 신발 중 가벼운 편이에요.",
    youtubeReviews: [
      { label: "Guide 18 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+18+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+가이드+18+여성+리뷰" },
      { label: "경량 안정화 비교 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+18+vs+brooks+adrenaline" },
    ],
  },
  {
    id: "hoka-clifton-10-w",
    variantOf: "hoka-clifton-10",
    brand: "Hoka",
    model: "Clifton 10 (여성)",
    successor: "Clifton 11",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40691/hoka-clifton-10-22918659-720.jpg",
    colorways: ["페일 모브/피치", "화이트/로즈"],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 150,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 호카 클리프톤 10", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010%20W", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010%20%EC%97%AC%EC%84%B1", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2010%20%EC%97%AC%EC%84%B1", isOfficial: false },
    ],
    gender: "female",
    sourceUrl: "https://runrepeat.com/hoka-clifton-10",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 80],
    heightRangeCm: [150, 176],
    primaryBodyTypes: ["small_light", "small_mid", "mid_light"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Clifton 10의 여성용이에요.",
    scienceBasis: "여성용 틀로 만든 모델이에요. 여성 발은 남성 발을 줄인 모양이 아니라는 측정 연구가 있어요(Wunderlich & Cavanagh 2001).",
    genderFit: "womens_last",
    womensWidths: ["B", "D", "2E"],
    forefootFit: "standard",
    instepVolume: "low",
    genderNote: "여성용 틀로 만들어 뒤꿈치가 좁은 편이에요. 앞볼이 넓으면 2E 폭이 있어요.",
    youtubeReviews: [
      { label: "Clifton 10 여성 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+10+women+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+클리프턴+10+여성+리뷰" },
      { label: "여성 쿠션화 비교 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+10+vs+brooks+glycerin" },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 가성비 입문 모델 (15만원 이하) — 2025~2026 현행 판매
  // 가격은 한국 정가/스트리트가 기준 근사치. 매물은 네이버 쇼핑(집계)로 연결.
  // ════════════════════════════════════════════════════════════════
  {
    id: "puma-velocity-nitro-3",
    brand: "Puma",
    model: "Velocity NITRO 3",
    // 2026-10-04: 「NITRO 5」였는데 푸마 공식몰 검색에 **NITRO 4**(「벨로시티 나이트로 4 우먼스」)가 있다 — 바로 다음 세대는 4
    successor: "Velocity NITRO 5", // 2026-11-17 브랜드 공식몰 확인: 4·5 모두 판매, 최신 5 — https://us.puma.com/us/en/search?q=velocity%20nitro
    imageUrl: "https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_600,h_600/global/377748/01/sv01/fnd/PNA/fmt/png/Velocity-NITRO-3-Mens-Running-Shoes",
    colorways: ["블랙/화이트", "쿨 블루"],
    widthOptions: ["D"],
    priceUsd: 110,
    priceKrw: 139000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "푸마 공식몰 — 지금은 벨로시티 나이트로 4·5", url: "https://kr.puma.com/kr/ko/search?q=nitro", isOfficial: true },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Velocity%20NITRO%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Velocity%20NITRO%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/puma-velocity-nitro-3",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 85],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_mid", "mid_light", "tall_mid"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "값이 낮은 편인 일상 달리기 신발이에요. 장거리에도 써요.",
    scienceBasis: "",
    forefootFit: "standard",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "Velocity NITRO 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+velocity+nitro+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+벨로시티+니트로+3+리뷰" },
      { label: "가성비 러닝화 비교 검색", url: "https://www.youtube.com/results?search_query=best+budget+running+shoe+2025" },
    ],
  },
  {
    id: "decathlon-kiprun-ks500-2",
    brand: "Decathlon",
    model: "KIPRUN KS500 2",
    imageUrl: "https://cdn.dsmcdn.com/ty1577/prod/QC/20241002/16/dd334405-4570-3637-a319-1ba6e66f99c4/1_org_zoom.jpg",
    colorways: ["카본 그레이", "블랙"],
    widthOptions: ["D"],
    priceUsd: 80,
    priceKrw: 99000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "데카트론 공식몰 — KIPRUN KS500", url: "https://www.decathlon.co.kr/search?query=KIPRUN%20KS500", isOfficial: true },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Decathlon%20KIPRUN%20KS500%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Decathlon%20KIPRUN%20KS500%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://www.decathlon.ie/p/men-s-kiprun-ks500-2-running-shoes-black-yellow/341860/c382c132m8772865", // 2026-11-24 RunRepeat 리뷰 없음(옛 주소 404) → 브랜드 공식
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [55, 90],
    heightRangeCm: [160, 188],
    primaryBodyTypes: ["mid_mid", "tall_mid", "mid_heavy"],
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "데카트론의 값이 낮은 편인 쿠션 신발이에요. 조깅과 장거리에 써요.",
    scienceBasis: "",
    forefootFit: "standard",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "KIPRUN KS500 리뷰 검색", url: "https://www.youtube.com/results?search_query=kiprun+ks500+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=데카트론+킵런+KS500+리뷰" },
      { label: "데카트론 러닝화 비교 검색", url: "https://www.youtube.com/results?search_query=decathlon+kiprun+comparison" },
    ],
  },
  {
    id: "asics-jolt-4",
    brand: "Asics",
    model: "Jolt 4",
    successor: "Jolt 5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39800/asics-jolt-4-primary-21182975-720.jpg",
    colorways: ["블랙/화이트", "네이비"],
    widthOptions: ["D", "2E"],
    priceUsd: 65,
    priceKrw: 79000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-09-28 check:links:kr: 아식스 한국몰 「Jolt」 검색 0건 → 공식몰 링크를 내렸다
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Jolt%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Jolt%204", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-jolt-4",
    stability: "neutral",
    footTypes: ["neutral"],
    weightRangeKg: [50, 85],
    heightRangeCm: [150, 185],
    primaryBodyTypes: ["small_mid", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "값이 낮은 편인 일상 달리기 신발이에요. 폭 2E도 있어요.",
    scienceBasis: "",
    forefootFit: "wide",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "Jolt 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+jolt+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+졸트+4+리뷰" },
      { label: "입문 러닝화 비교 검색", url: "https://www.youtube.com/results?search_query=asics+jolt+vs+contend" },
    ],
  },
  {
    id: "nike-revolution-7",
    brand: "Nike",
    model: "Revolution 7",
    // 2026-09-03 확인: nike.com에 Revolution 8 정식 제품 페이지가 있다.
    // SKU HQ1996-004(와이드)·HQ1996-100(엑스트라와이드)·IR0233-001(Realtree),
    // 리뷰 페이지와 EasyOn 파생까지 존재 → **출시 확정.**
    // 8/31에는 "2026 Q3 예정"까지만 확인돼 비워뒀던 자리다. 이번에 채운다.
    successor: "Revolution 8",
    // 2026-11-23: 나이키 서버 주소(static.nike.com/…/revolution-7-road-running-shoes-sWMq63.png)가 **에어포스 1 사진**을
    // 200 으로 내보내고 있었다(hyun 님이 목록 화면에서 발견, 주소를 직접 열어 확인). 판매 종료 뒤 주소가 다른 상품에 재사용된 것으로 보인다.
    // 파일 이름이 맞아도 사진이 맞는 것은 아니다 — check:images(상태코드·형식)로는 못 잡는다. 열어서 본 사진으로 바꾼다.
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40209/nike-revolution-7-21216554-720.jpg",
    colorways: ["블랙/화이트", "그레이"],
    widthOptions: ["D"],
    priceUsd: 70,
    priceKrw: 79000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 지금은 레볼루션 8", url: "https://www.nike.com/kr/w?q=레볼루션+7", isOfficial: true },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Revolution%207", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Revolution%207", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-revolution-7",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 80],
    heightRangeCm: [150, 182],
    primaryBodyTypes: ["small_mid", "mid_light", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "나이키에서 값이 낮은 편인 일상 달리기 신발이에요. 앞쪽이 좁은 편이에요.",
    scienceBasis: "앞쪽이 좁아 발볼이 넓으면 다른 모델을 먼저 신어 보길 권해요.",
    forefootFit: "narrow",
    instepVolume: "low",
    youtubeReviews: [
      { label: "Revolution 7 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+revolution+7+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+레볼루션+7+리뷰" },
      { label: "가성비 입문화 비교 검색", url: "https://www.youtube.com/results?search_query=nike+revolution+7+vs+downshifter" },
    ],
  },
  {
    id: "nb-520-v9",
    brand: "New Balance",
    model: "520 v9",
    imageUrl: "https://storage.googleapis.com/tradeinn-images/web/products_image/14150/fotos/141501426.webp",
    colorways: ["블랙", "그레이/실버"],
    widthOptions: ["D", "2E"],
    priceUsd: 75,
    priceKrw: 89000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20520%20v9", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20520%20v9", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://www.newbalance.ca/en_ca/pd/fresh-foam-520v9/M520V9-48517.html", // 2026-11-24 RunRepeat 리뷰 없음(옛 주소 404) → 브랜드 공식
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 82],
    heightRangeCm: [150, 185],
    primaryBodyTypes: ["small_mid", "mid_light", "mid_mid"],
    uses: ["daily"],
    hasCarbon: false,
    blurb: "값이 낮은 편인 일상 달리기 신발이에요. 폭 2E도 있어요.",
    scienceBasis: "",
    forefootFit: "wide",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "520 v9 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+520+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+520+리뷰" },
      { label: "가성비 입문화 비교 검색", url: "https://www.youtube.com/results?search_query=new+balance+520+vs+fresh+foam" },
    ],
  },

  
  // ════════════════════════════════════════════════════════════════
  // 카본 플레이트 레이싱화 (hasCarbon: true)
  //
  // ⚠️ 이 블록에 Hoogkamer et al. (2018)을 근거로 붙이지 말 것.
  //    그 논문은 Nike 프로토타입(후일 Vaporfly 4%) vs Zoom Streak 6 vs Adios Boost 2를
  //    14·16·18 km/h에서 비교해 대사 에너지 비용이 약 4% 낮다고 보고한 것이다.
  //    - 여기 실린 신발 중 그 논문이 실측한 모델은 없다
  //    - 14 km/h(≈4:17/km)보다 느린 속도는 아예 시험하지 않았다 → "5:30/km 경계"는 논문 밖 숫자였다
  //    - 카본 플레이트 단독 효과를 폼과 분리하지 않았다 → "플레이트 덕분"이라고 말할 수 없다
  //    - 4%는 성적 향상이 아니라 대사 에너지 비용 감소다
  //    에너지 반환율(85%·87%·70.1% 등)은 브랜드 발표 수치이지 논문 수치가 아니다.
  //
  // 초보자 패널티 적용 대상 (recommend.ts: shoe.hasCarbon → score -12)
  // ════════════════════════════════════════════════════════════════
  {
    id: "nike-alphafly-3",
    brand: "Nike",
    model: "ZoomX Alphafly 3",
    successor: "ZoomX Alphafly 4", // 2026-11-17 브랜드 공식몰 확인 — https://www.nike.com/w?q=alphafly
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40255/nike-alphafly-3-2-21208136-720.jpg",
    colorways: ["화이트/블랙", "네온 그린"],
    widthOptions: ["D"],
    priceUsd: 285,
    priceKrw: 339000,
    krAvailability: "kr_official",
    buyLinks: [
      // 2026-11-23 check:all 404 → 크롬 확인: 「alphafly 3」 검색 결과 없음(판매 종료). 「alphafly」 검색은 알파플라이 4 만 나온다
      { label: "나이키 공식몰 — 지금은 알파플라이 4", url: "https://www.nike.com/kr/w?q=alphafly", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=나이키+알파플라이+3", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike+Alphafly+3", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike+Alphafly+3", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-alphafly-3",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 75],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_light", "small_light", "tall_mid"],
    uses: ["racing"],
    hasCarbon: true,
    blurb: "카본 플레이트 대회용 신발이에요. 앞쪽에 공기 쿠션 장치가 들어 있어요.",
    scienceBasis: "카본 플레이트와 앞쪽 공기 쿠션 장치(에어 줌 포드)를 함께 넣은 대회용 설계예요(브랜드 설명).",
    forefootFit: "narrow",
    instepVolume: "low",
    youtubeReviews: [
      { label: "Alphafly 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+alphafly+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+알파플라이+3+리뷰" },
      { label: "카본화 비교 검색", url: "https://www.youtube.com/results?search_query=alphafly+3+vs+vaporfly+4" },
    ],
  },
  {
    id: "asics-metaspeed-sky-plus",
    brand: "Asics",
    model: "MetaSpeed Sky+",
    successor: "MetaSpeed Sky Tokyo",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38635/asics-metaspeed-sky-21232018-720.jpg",
    colorways: ["화이트/블랙", "화이트/블루"],
    widthOptions: ["D"],
    priceUsd: 250,
    priceKrw: 340000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰(asics.co.kr) — 지금은 메타스피드 스카이 도쿄", url: "https://www.asics.co.kr/goods/search?search_text=MetaSpeed+Sky", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=아식스+메타스피드+스카이+플러스", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics+MetaSpeed+Sky+Plus", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics+MetaSpeed+Sky+Plus", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-metaspeed-sky-plus",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 72],
    heightRangeCm: [155, 183],
    primaryBodyTypes: ["mid_light", "small_light", "tall_mid"],
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "카본 플레이트 대회용 신발이에요. 빠른 훈련에도 써요.",
    scienceBasis: "카본 플레이트를 발에 가깝게 놓았어요(브랜드 설명).",
    forefootFit: "narrow",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "MetaSpeed Sky+ 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+metaspeed+sky+plus+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+메타스피드+스카이+리뷰" },
      { label: "카본화 비교 검색", url: "https://www.youtube.com/results?search_query=metaspeed+sky+plus+vs+vaporfly" },
    ],
  },
  {
    id: "adidas-adizero-boston-12",
    brand: "Adidas",
    model: "Adizero Boston 12",
    successor: "Adizero Boston 13",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39959/adidas-adizero-boston-12-21158467-720.jpg",
    colorways: ["코어 블랙/화이트", "화이트/블루"],
    widthOptions: ["D"],
    priceUsd: 160,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — Adizero Boston 12", url: "https://www.adidas.co.kr/search?q=Adizero+Boston+12", isOfficial: true },
      { label: "무신사 — 아디제로 보스턴 12", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EB%B3%B4%EC%8A%A4%ED%84%B4%2012", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=아디다스+아디제로+보스턴+12", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas+Adizero+Boston+12", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas+Adizero+Boston+12", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/adidas-adizero-boston-12",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 85],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_mid", "mid_light", "tall_mid"],
    uses: ["daily", "tempo"],
    hasCarbon: false,
    // 2026-09-27 전까지 설계 특징 칸에 「카본 파이버 로드」라고 잘못 적혀 있어 hasCarbon 도 true 였다(공개 실측 자료 표기는 「full-length fiberglass Energyrods」, 플레이트 항목 ✗).
    blurb: "훈련용 신발이에요. 카본이 아닌 유리섬유 막대가 들어 있어요.",
    scienceBasis: "신발 길이 전체에 유리섬유 막대가 들어 있어요. 공개 실측 자료의 플레이트 항목에는 플레이트가 없다고 나와요.",
    forefootFit: "standard",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "Boston 12 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+boston+12+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+보스턴+12+리뷰" },
      { label: "보스턴 12 vs 엔돌핀 스피드 비교 검색", url: "https://www.youtube.com/results?search_query=adizero+boston+12+vs+endorphin+speed" },
    ],
  },
  {
    id: "saucony-endorphin-pro-4",
    brand: "Saucony",
    model: "Endorphin Pro 4",
    successor: "Endorphin Pro 5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40334/saucony-endorphin-pro-4-21356820-720.jpg",
    colorways: ["화이트/블랙", "블랙/레드"],
    widthOptions: ["D"],
    priceUsd: 240,
    priceKrw: 320000,
    krAvailability: "kr_parallel",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "써코니 공식몰(saucony.co.kr) — 지금은 엔돌핀 프로 5", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EC%97%94%EB%8F%8C%ED%95%80%20%ED%94%84%EB%A1%9C", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Endorphin+Pro+4", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%ED%94%84%EB%A1%9C%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony+Endorphin+Pro+4", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony+Endorphin+Pro+4", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-endorphin-pro-4",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [45, 75],
    heightRangeCm: [155, 185],
    primaryBodyTypes: ["mid_light", "mid_mid", "tall_mid"],
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "카본 플레이트 대회용 신발이에요. 빠른 훈련에도 써요.",
    scienceBasis: "카본 플레이트와 앞뒤로 둥글게 휜 밑창을 함께 넣은 설계예요(브랜드 설명).",
    forefootFit: "narrow",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "Endorphin Pro 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+pro+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=사코니+엔돌핀+프로+4+리뷰" },
      { label: "카본화 비교 검색", url: "https://www.youtube.com/results?search_query=endorphin+pro+4+vs+vaporfly" },
    ],
  },
  {
    id: "hoka-rocket-x-2",
    brand: "Hoka",
    model: "Rocket X 2",
    successor: "Rocket X 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39714/hoka-rocket-x-2-21208105-720.jpg",
    colorways: ["화이트/블랙", "블랙/화이트"],
    widthOptions: ["D"],
    priceUsd: 250,
    priceKrw: 340000,
    krAvailability: "kr_parallel",
    buyLinks: [
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A1%9C%EC%BC%93%20X%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka+Rocket+X+2", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka+Rocket+X+2", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/hoka-rocket-x-2",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 82],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_mid", "mid_light", "tall_mid"],
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "카본 플레이트 대회용 신발이에요. 바닥 면이 넓은 편이에요.",
    scienceBasis: "카본 플레이트가 들어 있고 바닥 면이 넓은 편이에요(브랜드 설명).",
    forefootFit: "narrow",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "Rocket X 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+rocket+x+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+로켓+X+2+리뷰" },
      { label: "카본화 비교 검색", url: "https://www.youtube.com/results?search_query=hoka+rocket+x+2+vs+vaporfly" },
    ],
  },
  {
    id: "nb-fuelcell-supercomp-elite-v4",
    brand: "New Balance",
    model: "FuelCell SuperComp Elite v4",
    successor: "FuelCell SuperComp Elite v5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40283/new-balance-fuel-cell-super-comp-elite-v-4-21356876-720.jpg",
    colorways: ["화이트/오렌지", "블랙/실버"],
    widthOptions: ["D"],
    priceUsd: 250,
    priceKrw: 340000,
    krAvailability: "kr_parallel",
    buyLinks: [
      // 2026-11-10 크롬으로 공식몰에서 직접 확인(검색 결과·상품 페이지가 열림). 공식몰 링크가 없던 신발
      { label: "뉴발란스 공식몰(nbkorea.com) — 지금은 SC 엘리트 v6", url: "https://www.nbkorea.com/product/searchResult.action?schWord=SC%20Elite", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=뉴발란스+슈퍼컴프+엘리트", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New+Balance+FuelCell+SuperComp+Elite+v4", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New+Balance+FuelCell+SuperComp+Elite+v4", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fuel-cell-super-comp-elite-v-4",
    stability: "neutral",
    footTypes: ["neutral", "high_arch"],
    weightRangeKg: [50, 82],
    heightRangeCm: [158, 185],
    primaryBodyTypes: ["mid_light", "mid_mid", "tall_mid"],
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "카본 플레이트 대회용 신발이에요.",
    scienceBasis: "카본 플레이트가 들어 있어요.",
    forefootFit: "standard",
    instepVolume: "standard",
    youtubeReviews: [
      { label: "SuperComp Elite v4 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+supercomp+elite+v4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+슈퍼컴프+엘리트+v4+리뷰" },
      { label: "카본화 비교 검색", url: "https://www.youtube.com/results?search_query=supercomp+elite+v4+vs+vaporfly" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-09-26 추가 4종 — 러닝 오픈채팅 전수 분석에서 언급 상위인데 DB 에 없던 모델
  //   (노바블라스트 6 29회 · 에보 SL 29회 · 보메로 10회 · 카야노 33 은 카야노 계열 9회 중 다수)
  //
  // 수치 출처 — **섞여 있으니 주의**
  //   · 무게·스택: RunRepeat 실측(lab) 값, 스택은 뒤꿈치. 2026-09-26 각 페이지 스펙표에서 직접 읽음
  //   · 드롭: 브랜드 표기값 (실측은 다를 수 있음 — 보메로 18 은 실측 13.9mm, 표기 10mm)
  //   · priceKrw: 한국 공식몰 정가 — 아식스 노바6 179,000 / 카야노33 199,000(아식스 공식몰 표시),
  //     아디다스 에보 SL 209,000(기본 컬러, 일부 컬러 219,000), 나이키 보메로 18 189,000(정가, 할인 전)
  //   · cushioning·uses: 스펙이 아니라 우리 분류. 전작이 DB 에 있으면 전작과 같게,
  //     없으면 뒤꿈치 스택이 비슷한 기존 모델과 같은 칸에 넣음
  //   · 판단 필드 4개(footTypes·weightRangeKg·heightRangeCm·primaryBodyTypes)는 **비워 둠** →
  //     `isRecommendable()` false → 목록·상세·검색에는 나오고 맞춤 추천에는 안 나옴
  //   · imageUrl: RunRepeat 대표 이미지 경로(WebFetch 로 읽음, 이 환경에서 실제 로드는 확인 못 함 —
  //     `npm run check:images` 가 CI 에서 확인. 깨지면 ShoeThumb 가 자리표시자로 대체)
  //   · colorways: 한국 컬러명을 확인하지 못해 비움
  //   · 공식몰 링크: 상품 페이지 URL 을 확인했지만 `check:links` 가 검증한 **검색형** 형태로 맞춤(상품 URL 은 컬러마다 바뀜)
  // 슈퍼블라스트 3(24회 언급)은 처음엔 한국 공식가를 못 읽어 보류했다가, 같은 날 hyun 님이 아식스 공식몰
  // 목록 화면을 캡처해 줘서 추가함 — 259,000원, 3개 컬러 모두 SOLD OUT·멤버스 전용(2026-09-26 화면 기준).
  // 쿠팡 가격은 쓰지 않았다: 판매자별 할인·병행수입·재고가라 나머지 신발의 「공식 정가」 기준과 섞인다.
  // ─────────────────────────────────────────────────────────────
  {
    id: "asics-novablast-6",
    brand: "Asics",
    model: "Novablast 6",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41349/asics-novablast-6-25265280-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 155,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 노바블라스트 6", url: "https://www.asics.co.kr/goods/search?search_text=Novablast", isOfficial: true },
      { label: "무신사 — 아식스 노바블라스트 6", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%206", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4+%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8+6", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Novablast%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Novablast%206", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-novablast-6",
    stability: "neutral",
    uses: ["daily", "long", "tempo"],
    hasCarbon: false,
    blurb: "Novablast 5의 후속 모델이에요. 폭 2E도 있어요(아식스 공식몰).",
    scienceBasis: "플레이트는 없어요. 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Novablast 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+novablast+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+노바블라스트+6+리뷰" },
      { label: "노바 5 vs 6 비교 검색", url: "https://www.youtube.com/results?search_query=novablast+5+vs+novablast+6" },
    ],
  },
  {
    id: "asics-gel-kayano-33",
    brand: "Asics",
    model: "Gel-Kayano 33",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41347/asics-gel-kayano-33-25206153-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 170,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 젤카야노", url: "https://www.asics.co.kr/goods/search?search_text=Gel-Kayano", isOfficial: true },
      { label: "무신사 — 아식스 젤 카야노 33", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%EC%B9%B4%EC%95%BC%EB%85%B8%2033", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%EC%B9%B4%EC%95%BC%EB%85%B8%2033", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Kayano%2033", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Kayano%2033", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gel-kayano-33",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Gel-Kayano 32의 후속 안정화 신발이에요. 좁은 폭부터 아주 넓은 폭까지 나와요.",
    scienceBasis: "안정화 신발로 분류했어요. 플레이트는 없어요. 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Kayano 33 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel+kayano+33+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+카야노+33+리뷰" },
      { label: "카야노 32 vs 33 비교 검색", url: "https://www.youtube.com/results?search_query=kayano+32+vs+kayano+33" },
    ],
  },
  {
    id: "adidas-adizero-evo-sl",
    brand: "Adidas",
    model: "Adizero Evo SL",
    successor: "Adizero Evo SL 2", // 2026-12-14 판매 확인 — https://www.runningwarehouse.com/adidas_adizero_Evo_SL_2/descpage-A2ESM04.html
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40586/adidas-adizero-evo-sl-22256345-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 150,
    // 2026-12-17 값은 그대로, 확인 날짜를 붙임 — 그랜드스테이지 「아디다스 러닝화」 검색 목록 「남성 아디제로 EVO SL」 카드 정상가 209,000원, Chrome 으로 직접 읽음
    priceCheckedAt: "2026-12-17",
    priceSource: "그랜드스테이지",
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 아디제로 EVO SL", url: "https://www.adidas.co.kr/search?q=Adizero+Evo+SL", isOfficial: true },
      { label: "무신사 — 아디제로 에보 SL", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EC%97%90%EB%B3%B4%20SL", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=아디다스+아디제로+에보+SL", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas+Adizero+Evo+SL", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas+Adizero+Evo+SL", isOfficial: false },
    ],
    gender: "unisex",
    sourceUrl: "https://runrepeat.com/adidas-adizero-evo-sl",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "카본 플레이트가 없는 아디다스 훈련용 신발이에요.",
    scienceBasis: "카본 플레이트는 없어요. 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Evo SL 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+evo+sl+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+에보+SL+리뷰" },
      { label: "에보 SL vs 보스턴 비교 검색", url: "https://www.youtube.com/results?search_query=adizero+evo+sl+vs+boston" },
    ],
  },
  {
    id: "nike-vomero-18",
    brand: "Nike",
    model: "Vomero 18",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40615/nike-vomero-18-23005571-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 150,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 보메로 18", url: "https://www.nike.com/kr/w?q=%EB%B3%B4%EB%A9%94%EB%A1%9C%2018", isOfficial: true },
      { label: "무신사 — 나이키 보메로 18", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%2018", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=나이키+보메로+18", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike+Vomero+18", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike+Vomero+18", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-vomero-18",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "나이키 일상 달리기 신발이에요. 나이키 공식몰은 두 가지 쿠션을 겹쳤다고 설명해요.",
    scienceBasis: "플레이트는 없어요. 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Vomero 18 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+vomero+18+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+보메로+18+리뷰" },
      { label: "보메로 18 vs 페가수스 비교 검색", url: "https://www.youtube.com/results?search_query=vomero+18+vs+pegasus+42" },
    ],
  },
  {
    id: "asics-superblast-3",
    brand: "Asics",
    model: "Superblast 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41200/asics-superblast-3-24636359-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 200,
    priceKrw: 259000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 슈퍼블라스트", url: "https://www.asics.co.kr/goods/search?search_text=Superblast", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4+%EC%8A%88%ED%8D%BC%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8+3", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Superblast%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Superblast%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-superblast-3",
    stability: "neutral",
    uses: ["daily", "long", "racing"],
    hasCarbon: false,
    blurb: "Superblast 2의 후속 모델이에요. 카본 플레이트가 없어요. 아식스 공식몰은 회원 전용으로 팔고, 2026-09-26 확인 때 모든 색이 품절이었어요.",
    scienceBasis: "플레이트는 없고, 폭은 보통(D)만 나와요. 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Superblast 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+superblast+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+슈퍼블라스트+3+리뷰" },
      { label: "슈블 2 vs 3 비교 검색", url: "https://www.youtube.com/results?search_query=superblast+2+vs+superblast+3" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-09-27 추가 33종 — 57 → 90. 「경쟁 사이트처럼 100개 가까이」 요청.
  //
  // 넣은 기준: **스펙(RunRepeat 실측)과 한국 공식 정가가 둘 다 확인된 것만.** 하나라도 못 읽으면 뺐다.
  //   · 무게·뒤꿈치 스택: RunRepeat 실측(lab). 2026-09-27 각 페이지 실측표에서 읽음(WebFetch)
  //   · 드롭: 브랜드 표기값 (RunRepeat 스펙표의 브랜드 값)
  //   · priceKrw: 한국 공식몰 정가, 2026-09-27 화면 — 아식스 asics.co.kr · 브룩스 brooksrunning.co.kr ·
  //     써코니 saucony.co.kr(운영 조이웍스) · 미즈노 kor.mizuno.com · 나이키 nike.com/kr. 할인가는 쓰지 않음
  //     (아식스 5종은 2026-09-26 에 읽은 값 — 아식스 목록은 스크립트로 그려져서 09-27 에는 다시 확인하지 못함)
  //   · imageUrl: RunRepeat 대표 이미지. 33장 모두 WebFetch 가 「이미지 응답」을 돌려줌을 확인
  //     (일부러 틀린 주소는 404 로 갈려서, 존재 확인으로는 쓸 수 있다. 사진 속 모델이 맞는지는 사람이 볼 것)
  //   · cushioning·uses·stability: 스펙이 아니라 우리 분류. 규칙을 하나로 고정했다 —
  //       전작이 DB 에 있으면 → 전작과 같게 (님버스 28 ← 27 등 11종)
  //       없으면 → cushioning 은 뒤꿈치 스택이 가장 가까운 기존 모델 값(동률이면 다수값, 그래도 같으면 낮은 값),
  //                uses 는 RunRepeat 스펙표 「Pace」 를 그대로 옮김 (Daily running→daily, Tempo→tempo, Competition→racing)
  //       RunRepeat 에는 「장거리」 분류가 없어서, 전작이 없는 신발엔 long 을 붙이지 않았다 — 추측으로 채우지 않음
  //   · hasCarbon: RunRepeat 플레이트 표기가 카본일 때만 true. 리벨리온 프로 3 은 「카본 섬유를 섞은 나일론」이라 false
  //   · 판단 필드 4개는 비워 둠 → 목록·상세·검색에만 나오고 맞춤 추천에는 안 나옴
  //
  // 이날 크롬이 끊겨 못 넣은 브랜드(온·뉴발란스·푸마·아디다스·아식스 일부)는 같은 날 2차로 넣었다 — 아래 2차 머리 주석 참고.
  // ─────────────────────────────────────────────────────────────
  {
    id: "asics-gel-nimbus-28",
    brand: "Asics",
    model: "Gel-Nimbus 28",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41074/asics-gel-nimbus-28-24039655-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 170,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 젤님버스 28", url: "https://www.asics.co.kr/goods/search?search_text=Gel-Nimbus", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%20%EB%8B%98%EB%B2%84%EC%8A%A4%2028", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Nimbus%2028", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Nimbus%2028", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gel-nimbus-28",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Gel-Nimbus 27의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Gel-Nimbus 28 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-nimbus+28+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤+님버스+28+리뷰" },
      { label: "님버스 27 vs 28 비교 검색", url: "https://www.youtube.com/results?search_query=gel+nimbus+27+vs+28" },
    ],
  },
  {
    id: "asics-gt-2000-15",
    brand: "Asics",
    model: "GT-2000 15",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41405/asics-gt-2000-15-25565609-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 150,
    priceKrw: 159000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — GT-2000 15", url: "https://www.asics.co.kr/goods/search?search_text=GT-2000", isOfficial: true },
      { label: "무신사 — 아식스 GT-2000 15", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20GT-2000%2015", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20GT-2000%2015", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20GT-2000%2015", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20GT-2000%2015", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-gt-2000-15",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "GT-2000 14의 후속 모델이에요. 발이 안쪽으로 쏠리는 편인 사람을 위한 안정화 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "GT-2000 15 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-2000+15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+GT-2000+15+리뷰" },
      { label: "GT-2000 14 vs 15 비교 검색", url: "https://www.youtube.com/results?search_query=gt+2000+14+vs+15" },
    ],
  },
  {
    id: "asics-metaspeed-sky-tokyo",
    brand: "Asics",
    model: "MetaSpeed Sky Tokyo",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40812/asics-metaspeed-sky-tokyo-23429911-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 270,
    priceKrw: 329000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 메타스피드 스카이 도쿄", url: "https://www.asics.co.kr/goods/search?search_text=MetaSpeed+Sky", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A9%94%ED%83%80%EC%8A%A4%ED%94%BC%EB%93%9C%20%EC%8A%A4%EC%B9%B4%EC%9D%B4%20%EB%8F%84%EC%BF%84", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20MetaSpeed%20Sky%20Tokyo", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20MetaSpeed%20Sky%20Tokyo", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-metaspeed-sky-tokyo",
    stability: "neutral",
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "MetaSpeed Sky+의 후속 모델이에요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "MetaSpeed Sky Tokyo 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+metaspeed+sky+tokyo+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+메타스피드+스카이+도쿄+리뷰" },
      { label: "스카이 도쿄 vs 엣지 도쿄 비교 검색", url: "https://www.youtube.com/results?search_query=metaspeed+sky+tokyo+vs+edge+tokyo" },
    ],
  },
  {
    id: "asics-metaspeed-edge-tokyo",
    brand: "Asics",
    model: "MetaSpeed Edge Tokyo",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40811/asics-metaspeed-edge-tokyo-23438085-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 270,
    priceKrw: 329000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 메타스피드 엣지 도쿄", url: "https://www.asics.co.kr/goods/search?search_text=MetaSpeed+Edge", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A9%94%ED%83%80%EC%8A%A4%ED%94%BC%EB%93%9C%20%EC%97%A3%EC%A7%80%20%EB%8F%84%EC%BF%84", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20MetaSpeed%20Edge%20Tokyo", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20MetaSpeed%20Edge%20Tokyo", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-metaspeed-edge-tokyo",
    stability: "neutral",
    uses: ["racing"],
    hasCarbon: true,
    blurb: "대회용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "MetaSpeed Edge Tokyo 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+metaspeed+edge+tokyo+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+메타스피드+엣지+도쿄+리뷰" },
      { label: "스카이 도쿄 vs 엣지 도쿄 비교 검색", url: "https://www.youtube.com/results?search_query=metaspeed+sky+tokyo+vs+edge+tokyo" },
    ],
  },
  {
    id: "asics-magic-speed-5",
    brand: "Asics",
    model: "Magic Speed 5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41099/asics-magic-speed-5-24415656-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 180,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 매직스피드 5", url: "https://www.asics.co.kr/goods/search?search_text=Magic", isOfficial: true },
      { label: "무신사 — 아식스 매직 스피드 5", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A7%A4%EC%A7%81%20%EC%8A%A4%ED%94%BC%EB%93%9C%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A7%A4%EC%A7%81%EC%8A%A4%ED%94%BC%EB%93%9C%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Magic%20Speed%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Magic%20Speed%205", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-magic-speed-5",
    stability: "neutral",
    uses: ["tempo", "racing"],
    hasCarbon: true,
    // 2E 모델(209,000원)은 2026-09-27 hyun 님 캡처로 아식스 한국몰에서 확인했다.
    blurb: "빠른 훈련과 대회용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D·2E예요. 공개 실측 자료에는 D만 있고, 아식스 한국몰에 2E 모델이 209,000원에 따로 있어요(2026-09-27 확인). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Magic Speed 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+magic+speed+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+매직스피드+5+리뷰" },
    ],
  },
  {
    id: "brooks-ghost-18",
    brand: "Brooks",
    model: "Ghost 18",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41345/brooks-ghost-18-25103441-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 150,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 고스트 18", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B3%A0%EC%8A%A4%ED%8A%B8", isOfficial: true },
      { label: "무신사 — 브룩스 고스트 18", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2018", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2018", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%2018", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%2018", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-ghost-18",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Ghost 17의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Ghost 18 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+18+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+18+리뷰" },
      { label: "고스트 17 vs 18 비교 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+17+vs+18" },
    ],
  },
  {
    id: "brooks-glycerin-23",
    brand: "Brooks",
    model: "Glycerin 23",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41070/brooks-glycerin-23-24884506-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 175,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 글리세린 23", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0", isOfficial: true },
      { label: "무신사 — 브룩스 글리세린 23", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2023", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2023", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%2023", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%2023", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-glycerin-23",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Glycerin 22의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Glycerin 23 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+23+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+23+리뷰" },
      { label: "글리세린 22 vs 23 비교 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+22+vs+23" },
    ],
  },
  {
    id: "brooks-ghost-max-4",
    brand: "Brooks",
    model: "Ghost Max 4",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41346/brooks-ghost-max-4-25274551-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 165,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 고스트 맥스 4", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B3%A0%EC%8A%A4%ED%8A%B8", isOfficial: true },
      { label: "무신사 — 브룩스 고스트 맥스 4", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20%EB%A7%A5%EC%8A%A4%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20%EB%A7%A5%EC%8A%A4%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%20Max%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%20Max%204", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-ghost-max-4",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Ghost Max 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+max+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+맥스+4+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-max-2",
    brand: "Brooks",
    model: "Glycerin Max 2",
    successor: "Glycerin Max 3", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/Brooks_Glycerin_Max_3/descpage-BGMX3M4.html
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41211/brooks-glycerin-max-2-25017004-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 200,
    priceKrw: 249000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 글리세린 맥스 2", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0", isOfficial: true },
      { label: "무신사 — 브룩스 글리세린 맥스 2", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%EB%A7%A5%EC%8A%A4%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%EB%A7%A5%EC%8A%A4%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%20Max%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%20Max%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-glycerin-max-2",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Glycerin Max 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+max+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+맥스+2+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-flex",
    brand: "Brooks",
    model: "Glycerin Flex",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41069/brooks-glycerin-flex-25009537-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 170,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 공식 코리아 — 글리세린 플렉스", url: "https://brooksrunning.co.kr/product/search.html?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0", isOfficial: true },
      { label: "무신사 — 브룩스 글리세린 플렉스", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%ED%94%8C%EB%A0%89%EC%8A%A4", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%ED%94%8C%EB%A0%89%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%20Flex", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%20Flex", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/brooks-glycerin-flex",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Glycerin Flex 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+flex+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+플렉스+리뷰" },
    ],
  },
  {
    id: "saucony-triumph-24",
    brand: "Saucony",
    model: "Triumph 24",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41337/saucony-triumph-24-25595220-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 170,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 트라이엄프 24", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Triumph+24", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2024", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Triumph%2024", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Triumph%2024", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-triumph-24",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Triumph 23의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Triumph 24 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+triumph+24+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+트라이엄프+24+리뷰" },
      { label: "트라이엄프 23 vs 24 비교 검색", url: "https://www.youtube.com/results?search_query=saucony+triumph+23+vs+24" },
    ],
  },
  {
    id: "saucony-guide-19",
    brand: "Saucony",
    model: "Guide 19",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41079/saucony-guide-19-25047287-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 150,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 가이드 19", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EA%B0%80%EC%9D%B4%EB%93%9C", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EA%B0%80%EC%9D%B4%EB%93%9C%2019", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Guide%2019", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Guide%2019", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-guide-19",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Guide 18의 후속 모델이에요. 발이 안쪽으로 쏠리는 편인 사람을 위한 안정화 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Guide 19 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+19+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+가이드+19+리뷰" },
      { label: "가이드 18 vs 19 비교 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+18+vs+19" },
    ],
  },
  {
    id: "saucony-ride-19",
    brand: "Saucony",
    model: "Ride 19",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41120/saucony-ride-19-hero-24327574-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 145,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 라이드 19", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EB%9D%BC%EC%9D%B4%EB%93%9C", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%2019", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Ride%2019", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Ride%2019", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-ride-19",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Ride 18의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Ride 19 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+19+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+라이드+19+리뷰" },
      { label: "라이드 18 vs 19 비교 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+18+vs+19" },
    ],
  },
  {
    id: "saucony-hurricane-26",
    brand: "Saucony",
    model: "Hurricane 26",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41117/saucony-hurricane-26-25477745-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 170,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 허리케인 26", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%ED%97%88%EB%A6%AC%EC%BC%80%EC%9D%B8", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Hurricane", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%97%88%EB%A6%AC%EC%BC%80%EC%9D%B8%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Hurricane%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Hurricane%2026", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-hurricane-26",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 안정화 신발이에요. 발이 안쪽으로 쏠리는 편인 사람을 위해 만들었어요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Hurricane 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+hurricane+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+허리케인+26+리뷰" },
    ],
  },
  {
    id: "saucony-endorphin-azura",
    brand: "Saucony",
    model: "Endorphin Azura",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41068/saucony-endorphin-azura-24569960-720.jpg",
    colorways: [],
    widthOptions: ["B", "D"],
    priceUsd: 150,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 엔돌핀 아주라", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EC%95%84%EC%A3%BC%EB%9D%BC", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Endorphin", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%95%84%EC%A3%BC%EB%9D%BC", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Azura", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Azura", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-endorphin-azura",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "빠른 훈련과 일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Endorphin Azura 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+azura+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+아주라+리뷰" },
    ],
  },
  {
    id: "saucony-endorphin-pro-5",
    brand: "Saucony",
    model: "Endorphin Pro 5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41067/saucony-endorphin-pro-5-24665925-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 225,
    priceKrw: 299000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 엔돌핀 프로 5", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EC%97%94%EB%8F%8C%ED%95%80", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=Endorphin", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%ED%94%84%EB%A1%9C%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Pro%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Pro%205", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/saucony-endorphin-pro-5",
    stability: "neutral",
    uses: ["racing", "tempo"],
    hasCarbon: true,
    blurb: "Endorphin Pro 4의 후속 모델이에요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Endorphin Pro 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+pro+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+프로+5+리뷰" },
      { label: "엔돌핀 프로 4 vs 5 비교 검색", url: "https://www.youtube.com/results?search_query=endorphin+pro+4+vs+5" },
    ],
  },
  {
    id: "saucony-endorphin-elite-3",
    brand: "Saucony",
    model: "Endorphin Elite 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41075/saucony-endorphin-elite-3-25268274-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 290,
    priceKrw: 369000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "써코니 공식몰(saucony.co.kr) — 엔돌핀 엘리트 3", url: "https://saucony.co.kr/product/search.html?category_no=42&keyword=%EC%97%98%EB%A6%AC%ED%8A%B8", isOfficial: true },
      { label: "플릿러너 — 한국 공인딜러", url: "https://www.fleetrunner.co.kr/goods/goods_search.php?keyword=%EC%97%98%EB%A6%AC%ED%8A%B8+3", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%97%98%EB%A6%AC%ED%8A%B8%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Elite%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Elite%203", isOfficial: false },
    ],
    gender: "unisex",
    sourceUrl: "https://runrepeat.com/saucony-endorphin-elite-3",
    stability: "neutral",
    uses: ["racing"],
    hasCarbon: true,
    blurb: "대회용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Endorphin Elite 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+elite+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+엘리트+3+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rider-30",
    brand: "Mizuno",
    model: "Wave Rider 30",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41365/mizuno-wave-rider-30-25655674-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 150,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=WAVE+RIDER+30", isOfficial: true },
      { label: "무신사 — 미즈노 웨이브 라이더 30", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2030", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2030", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rider%2030", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rider%2030", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-rider-30",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Wave Rider 29의 후속 모델이에요.",
    scienceBasis: "카본이 아닌 물결 모양 판(웨이브 플레이트)이 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Wave Rider 30 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rider+30+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+라이더+30+리뷰" },
      { label: "웨이브 라이더 29 vs 30 비교 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rider+29+vs+30" },
    ],
  },
  {
    id: "mizuno-neo-vista-3",
    brand: "Mizuno",
    model: "Neo Vista 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41360/mizuno-neo-vista-3-25277941-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 200,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=NEO+VISTA", isOfficial: true },
      { label: "무신사 — 미즈노 네오 비스타 3", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EB%B9%84%EC%8A%A4%ED%83%80%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EB%B9%84%EC%8A%A4%ED%83%80%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Neo%20Vista%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Neo%20Vista%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-neo-vista-3",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기와 빠른 훈련용 신발이에요. 카본이 아닌 유리섬유 물결 모양 판(웨이브 플레이트)이 들어 있어요.",
    scienceBasis: "카본이 아닌 유리섬유 물결 모양 판(웨이브 플레이트)이 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Neo Vista 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+neo+vista+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+네오+비스타+3+리뷰" },
    ],
  },
  {
    id: "mizuno-neo-zen-2",
    brand: "Mizuno",
    model: "Neo Zen 2",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41085/mizuno-neo-zen-2-24549244-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 160,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=NEO+ZEN", isOfficial: true },
      { label: "무신사 — 미즈노 네오 젠 2", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EC%A0%A0%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EC%A0%A0%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Neo%20Zen%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Neo%20Zen%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-neo-zen-2",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Neo Zen 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+neo+zen+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+네오+젠+2+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rebellion-pro-3",
    brand: "Mizuno",
    model: "Wave Rebellion Pro 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40607/mizuno-wave-rebellion-pro-3-24004915-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 250,
    priceKrw: 259000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=REBELLION", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%A6%AC%EB%B2%A8%EB%A6%AC%EC%98%A8%20%ED%94%84%EB%A1%9C%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rebellion%20Pro%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rebellion%20Pro%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-rebellion-pro-3",
    stability: "neutral",
    uses: ["racing"],
    hasCarbon: false,
    blurb: "대회용 신발이에요. 카본 섬유를 섞은 나일론 플레이트가 들어 있어요. 카본만으로 만든 판은 아니에요.",
    scienceBasis: "카본 섬유를 섞은 나일론 플레이트가 들어 있어요. 카본만으로 만든 판은 아니에요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Wave Rebellion Pro 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rebellion+pro+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+리벨리온+프로+3+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rebellion-flash-3",
    brand: "Mizuno",
    model: "Wave Rebellion Flash 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40868/mizuno-wave-rebellion-flash-3-main-picture-24201775-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 180,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "미즈노 공식 코리아", url: "https://kor.mizuno.com/product/search.html?keyword=REBELLION", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%A6%AC%EB%B2%A8%EB%A6%AC%EC%98%A8%20%ED%94%8C%EB%9E%98%EC%89%AC%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rebellion%20Flash%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rebellion%20Flash%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/mizuno-wave-rebellion-flash-3",
    stability: "neutral",
    uses: ["tempo"],
    hasCarbon: false,
    blurb: "빠른 훈련용 신발이에요. 카본이 아닌 유리섬유 플레이트가 들어 있어요.",
    scienceBasis: "카본이 아닌 유리섬유 플레이트가 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Wave Rebellion Flash 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rebellion+flash+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+리벨리온+플래시+3+리뷰" },
    ],
  },
  {
    id: "nike-zoom-fly-6",
    brand: "Nike",
    model: "Zoom Fly 6",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40613/nike-zoom-fly-6-22464236-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 170,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 줌 플라이 6", url: "https://www.nike.com/kr/w?q=zoom+fly+6", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%A4%8C%20%ED%94%8C%EB%9D%BC%EC%9D%B4%206", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Zoom%20Fly%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Zoom%20Fly%206", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-zoom-fly-6",
    stability: "neutral",
    uses: ["tempo"],
    hasCarbon: true,
    blurb: "빠른 훈련용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Zoom Fly 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+zoom+fly+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+줌+플라이+6+리뷰" },
    ],
  },
  {
    id: "nike-streakfly-2",
    brand: "Nike",
    model: "Streakfly 2",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40695/nike-streakfly-2-22864143-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 180,
    priceCheckedAt: "2026-12-16",
    priceKrw: 219000, // nike.com/kr 「나이키 스트릭플라이 2 로드 레이싱화」 HF6416 정가 219,000원 — 2026-12-16 hyun 님 화면. 같은 이름의 IO8268(「남성 로드 레이싱화」)은 239,000원 — 스타일 번호가 다른 별개 상품, 원장 스펙·수집기 주소는 HF6416. 전 값 239,000
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 스트릭플라이 2", url: "https://www.nike.com/kr/w?q=streakfly+2", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%A6%AD%ED%94%8C%EB%9D%BC%EC%9D%B4%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Streakfly%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Streakfly%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-streakfly-2",
    stability: "neutral",
    uses: ["tempo", "racing"],
    hasCarbon: true,
    blurb: "대회와 빠른 훈련용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Streakfly 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+streakfly+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+스트릭플라이+2+리뷰" },
    ],
  },
  {
    id: "nike-revolution-8",
    brand: "Nike",
    model: "Revolution 8",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40833/nike-revolution-8-23547772-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 70,
    priceKrw: 89000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 레볼루션 8", url: "https://www.nike.com/kr/w?q=revolution+8", isOfficial: true },
      { label: "무신사 — 나이키 레볼루션 8", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%A0%88%EB%B3%BC%EB%A3%A8%EC%85%98%208", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%A0%88%EB%B3%BC%EB%A3%A8%EC%85%98%208", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Revolution%208", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Revolution%208", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-revolution-8",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "Revolution 7의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Revolution 8 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+revolution+8+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+레볼루션+8+리뷰" },
      { label: "레볼루션 7 vs 8 비교 검색", url: "https://www.youtube.com/results?search_query=nike+revolution+7+vs+8" },
    ],
  },
  {
    id: "nike-vomero-plus",
    brand: "Nike",
    model: "Vomero Plus",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40912/nike-vomero-plus-23479827-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 180,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 보메로 플러스", url: "https://www.nike.com/kr/w?q=vomero+plus", isOfficial: true },
      { label: "무신사 — 나이키 보메로 플러스", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%20%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%20%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Vomero%20Plus", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Vomero%20Plus", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-vomero-plus",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Vomero Plus 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+vomero+plus+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+보메로+플러스+리뷰" },
      { label: "보메로 18 vs 보메로 플러스 비교 검색", url: "https://www.youtube.com/results?search_query=vomero+18+vs+vomero+plus" },
    ],
  },
  {
    id: "nike-vomero-premium",
    brand: "Nike",
    model: "Vomero Premium",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41011/nike-vomero-premium-23709495-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 230,
    priceKrw: 299000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 보메로 프리미엄", url: "https://www.nike.com/kr/w?q=vomero+premium", isOfficial: true },
      { label: "무신사 — 나이키 보메로 프리미엄", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%20%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%20%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Vomero%20Premium", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Vomero%20Premium", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-vomero-premium",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요. 플레이트는 없고 공기 쿠션 장치(에어 줌 유닛)가 들어 있어요.",
    scienceBasis: "플레이트는 없고 공기 쿠션 장치(에어 줌 유닛)가 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Vomero Premium 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+vomero+premium+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+보메로+프리미엄+리뷰" },
    ],
  },
  {
    id: "nike-pegasus-premium",
    brand: "Nike",
    model: "Pegasus Premium",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40633/nike-pegasus-premium-23005570-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 210,
    priceKrw: 289000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 페가수스 프리미엄", url: "https://www.nike.com/kr/w?q=pegasus+premium", isOfficial: true },
      { label: "무신사 — 나이키 페가수스 프리미엄", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%20%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%20%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%20Premium", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%20Premium", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-pegasus-premium",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기와 빠른 훈련용 신발이에요. 플레이트는 없고 신발 길이 전체에 공기 쿠션 장치(에어 줌 유닛)가 들어 있어요.",
    scienceBasis: "플레이트는 없고 신발 길이 전체에 공기 쿠션 장치(에어 줌 유닛)가 들어 있어요. 고를 수 있는 폭은 B·D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Pegasus Premium 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+premium+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+프리미엄+리뷰" },
    ],
  },
  {
    id: "nike-structure-26",
    brand: "Nike",
    model: "Structure 26",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40934/nike-structure-26-23498208-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 145,
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 스트럭처 26", url: "https://www.nike.com/kr/w?q=structure+26", isOfficial: true },
      { label: "무신사 — 나이키 스트럭처 26", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%2026", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Structure%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Structure%2026", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-structure-26",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 안정화 신발이에요. 발이 안쪽으로 쏠리는 편인 사람을 위해 만들었어요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Structure 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+structure+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+스트럭처+26+리뷰" },
    ],
  },
  {
    id: "nike-structure-plus",
    brand: "Nike",
    model: "Structure Plus",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41077/nike-structure-plus-24583634-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 170,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 스트럭처 플러스", url: "https://www.nike.com/kr/w?q=structure+plus", isOfficial: true },
      { label: "무신사 — 나이키 스트럭처 플러스", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%20%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%20%ED%94%8C%EB%9F%AC%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Structure%20Plus", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Structure%20Plus", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-structure-plus",
    stability: "stability",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 안정화 신발이에요. 발이 안쪽으로 쏠리는 편인 사람을 위해 만들었어요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Structure Plus 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+structure+plus+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+스트럭처+플러스+리뷰" },
    ],
  },
  {
    id: "nike-winflo-12",
    brand: "Nike",
    model: "Winflo 12",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41246/nike-winflo-12-24860077-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 110,
    priceKrw: 139000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 윈플로 12", url: "https://www.nike.com/kr/w?q=winflo", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%9C%88%ED%94%8C%EB%A1%9C%2012", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Winflo%2012", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Winflo%2012", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-winflo-12",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Winflo 12 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+winflo+12+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+윈플로+12+리뷰" },
    ],
  },
  {
    id: "nike-journey-run",
    brand: "Nike",
    model: "Journey Run",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40386/nike-journey-run-22113326-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 90,
    priceKrw: 119000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 저니 런", url: "https://www.nike.com/kr/w?q=%EC%A0%80%EB%8B%88%20%EB%9F%B0", isOfficial: true },
      { label: "무신사 — 나이키 저니 런", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%A0%80%EB%8B%88%20%EB%9F%B0", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%A0%80%EB%8B%88%20%EB%9F%B0", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Journey%20Run", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Journey%20Run", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-journey-run",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Journey Run 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+journey+run+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+저니+런+리뷰" },
    ],
  },
  {
    id: "nike-downshifter-14",
    brand: "Nike",
    model: "Downshifter 14",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41212/nike-downshifter-14-hero-24939440-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 80,
    priceKrw: 99000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 다운시프터 14", url: "https://www.nike.com/kr/w?q=downshifter", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%8B%A4%EC%9A%B4%EC%8B%9C%ED%94%84%ED%84%B0%2014", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Downshifter%2014", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Downshifter%2014", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/nike-downshifter-14",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Downshifter 14 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+downshifter+14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+다운시프터+14+리뷰" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-09-27 2차 추가 16종 — 90 → 106. hyun 님이 크롬을 켜 줘서 JS 로 그리는 공식몰 가격을 읽음.
  //
  // 기준은 1차와 같다: RunRepeat 실측 스펙 + 한국 공식몰 정가(크롬으로 연 화면, 할인가 아님) 둘 다 확인된 것만.
  //   · 가격 출처: on.com/ko-kr/shop/mens/shoes · nbkorea.com 검색 · kr.puma.com 검색 · adidas.co.kr 검색 · asics.co.kr 검색
  //   · 사진 16장: WebFetch 로 존재 확인 + 크롬에서 한 화면에 띄워 눈으로 봄(브랜드·형태가 맞는지까지만)
  //   · cushioning·uses: 1차와 같은 규칙. 다만 「스택이 가장 가까운 기존 모델」의 후보는 1차로 늘어난 90종 전체
  //   · 보스턴 13 은 hasCarbon true — RunRepeat 플레이트 항목이 「Carbon plate」(카본 섬유 EnergyRods). 보스턴 12(유리섬유)와 다르다
  //
  // 이번에도 **못 넣은 것**:
  //   호카 전부 — hoka.co.kr 가 크롬에서도 「개인 정보 보호 오류」(인증서). 한국 공식가를 확인할 곳이 없다
  //   아식스 Cumulus 28 — asics.co.kr 에서 「큐뮬러스」 검색 결과가 라이프스타일 Cumulus 16 뿐 (27·28 없음)
  //   온 Cloudboom Strike 2 (329,000) · 아디다스 Adios Pro 5 (339,000) · 나이키 Pegasus Plus 2 (219,000) — RunRepeat 페이지 없음
  //   푸마 Deviate NITRO 4 — 한국몰에는 「RC」 변형만(정가 219,000), 기본 모델이 안 보여 보류
  //   브룩스 Adrenaline GTS 26 · 써코니 Kinvara Pro — 한국 공식몰에서 못 찾음
  // ─────────────────────────────────────────────────────────────
  {
    id: "on-cloudmonster-3",
    brand: "On",
    model: "Cloudmonster 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41233/on-cloudmonster-3-24670501-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E"],
    priceUsd: 190,
    priceKrw: 229000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%AA%AC%EC%8A%A4%ED%84%B0%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudmonster%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudmonster%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudmonster-3",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Cloudmonster 2의 후속 모델이에요.",
    scienceBasis: "카본이 아닌 플라스틱 판이 들어 있어요. 고를 수 있는 폭은 B·D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudmonster 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudmonster+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드몬스터+3+리뷰" },
      { label: "클라우드몬스터 2 vs 3 비교 검색", url: "https://www.youtube.com/results?search_query=on+cloudmonster+2+vs+3" },
    ],
  },
  {
    id: "on-cloudmonster-3-hyper",
    brand: "On",
    model: "Cloudmonster 3 Hyper",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41223/on-cloudmonster-3-hyper-24679415-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 220,
    priceKrw: 259000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%AA%AC%EC%8A%A4%ED%84%B0%203%20%ED%95%98%EC%9D%B4%ED%8D%BC", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudmonster%203%20Hyper", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudmonster%203%20Hyper", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudmonster-3-hyper",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기와 빠른 훈련용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudmonster 3 Hyper 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudmonster+3+hyper+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드몬스터+3+하이퍼+리뷰" },
      { label: "클라우드몬스터 3 vs 3 하이퍼 비교 검색", url: "https://www.youtube.com/results?search_query=cloudmonster+3+vs+cloudmonster+3+hyper" },
    ],
  },
  {
    id: "on-cloudsurfer-max",
    brand: "On",
    model: "Cloudsurfer Max",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40936/on-cloudsurfer-max-23703748-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 180,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EC%84%9C%ED%8D%BC%20%EB%A7%A5%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudsurfer%20Max", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudsurfer%20Max", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudsurfer-max",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudsurfer Max 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudsurfer+max+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드서퍼+맥스+리뷰" },
    ],
  },
  {
    id: "on-cloudsurfer-2",
    brand: "On",
    model: "Cloudsurfer 2",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40717/on-cloudsurfer-2-23043764-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 160,
    priceKrw: 199000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EC%84%9C%ED%8D%BC%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudsurfer%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudsurfer%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudsurfer-2",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudsurfer 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudsurfer+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드서퍼+2+리뷰" },
    ],
  },
  {
    id: "on-cloudsurfer-next",
    brand: "On",
    model: "Cloudsurfer Next",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40492/on-cloudsurfer-next-22113306-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 150,
    priceKrw: 189000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EC%84%9C%ED%8D%BC%20%EB%84%A5%EC%8A%A4%ED%8A%B8", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudsurfer%20Next", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudsurfer%20Next", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudsurfer-next",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudsurfer Next 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudsurfer+next+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드서퍼+넥스트+리뷰" },
    ],
  },
  {
    id: "on-cloudboom-max",
    brand: "On",
    model: "Cloudboom Max",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41004/on-cloudboom-max-24190276-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 230,
    priceKrw: 279000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰(on.com) — 남성 신발 목록", url: "https://www.on.com/ko-kr/shop/mens/shoes", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%B6%90%20%EB%A7%A5%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudboom%20Max", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudboom%20Max", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/on-cloudboom-max",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: false,
    blurb: "일상 달리기와 빠른 훈련용 신발이에요. 카본이 아닌 유리섬유 판이 들어 있어요.",
    scienceBasis: "카본이 아닌 유리섬유 판이 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Cloudboom Max 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudboom+max+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드붐+맥스+리뷰" },
    ],
  },
  {
    id: "nb-fuelcell-rebel-v5",
    brand: "New Balance",
    model: "FuelCell Rebel v5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40829/new-balance-fuel-cell-rebel-v-5-23235196-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E", "4E"],
    priceUsd: 140,
    priceKrw: 219000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "뉴발란스 공식몰(nbkorea) — 레벨 v5", url: "https://www.nbkorea.com/product/searchResult.action?schWord=%EB%A0%88%EB%B2%A8", isOfficial: true },
      { label: "무신사 — 레벨 v5", url: "https://www.musinsa.com/search/goods?keyword=%EB%A0%88%EB%B2%A8%20v5", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20%EB%A0%88%EB%B2%A8%20v5", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20FuelCell%20Rebel%20v5", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20FuelCell%20Rebel%20v5", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fuel-cell-rebel-v-5",
    stability: "neutral",
    uses: ["tempo", "daily", "racing"],
    hasCarbon: false,
    blurb: "FuelCell Rebel v4의 후속 모델이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "FuelCell Rebel v5 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fuelcell+rebel+v5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+레벨+v5+리뷰" },
      { label: "레벨 v4 vs v5 비교 검색", url: "https://www.youtube.com/results?search_query=new+balance+rebel+v4+vs+v5" },
    ],
  },
  {
    id: "nb-fresh-foam-x-more-v6",
    brand: "New Balance",
    model: "Fresh Foam X More v6",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40943/new-balance-fresh-foam-x-more-v-6-23502483-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 155,
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "뉴발란스 공식몰(nbkorea) — 모어 v6", url: "https://www.nbkorea.com/product/searchResult.action?schWord=%EB%AA%A8%EC%96%B4", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20%EB%AA%A8%EC%96%B4%20v6", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%20More%20v6", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%20More%20v6", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-more-v-6",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Fresh Foam X More v6 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+more+v6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+모어+v6+리뷰" },
    ],
  },
  {
    id: "nb-fresh-foam-x-880-v15",
    brand: "New Balance",
    model: "Fresh Foam X 880 v15",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40700/new-balance-fresh-foam-x-880-v-15-22694419-720.jpg",
    colorways: [],
    widthOptions: ["B", "D", "2E", "4E"],
    priceUsd: 140,
    // 2026-12-23 뉴발란스 공식몰 「880 V15 (남성, 2E)」 정상가 189,000원(할인 129,000). 이날 공식몰 검색에 나온 880 V15 는 이 상품 하나. KREAM 발매가는 179,000(products/416388) → 높은 값(hyun 님)
    priceKrw: 189000,
    priceCheckedAt: "2026-12-23",
    priceSourceUrl: "https://www.nbkorea.com/product/productDetail.action?styleCode=NBPFGS107L&colCode=16&cIdx=1852",
    krAvailability: "kr_official",
    buyLinks: [
      { label: "뉴발란스 공식몰(nbkorea) — 880 v15", url: "https://www.nbkorea.com/product/searchResult.action?schWord=880", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20880%20v15", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%20880%20v15", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%20880%20v15", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-880-v-15",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 B·D·2E·4E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Fresh Foam X 880 v15 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+880+v15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+880+v15+리뷰" },
    ],
  },
  {
    id: "nb-supercomp-elite-v6",
    brand: "New Balance",
    model: "SuperComp Elite v6",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41418/new-balance-super-comp-elite-v-6-25398423-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 275,
    priceKrw: 389000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "뉴발란스 공식몰(nbkorea) — SC 엘리트 v6", url: "https://www.nbkorea.com/product/searchResult.action?schWord=SC", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%89%B4%EB%B0%9C%EB%9E%80%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EC%BB%B4%ED%94%84%20%EC%97%98%EB%A6%AC%ED%8A%B8%20v6", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20SuperComp%20Elite%20v6", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20SuperComp%20Elite%20v6", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/new-balance-super-comp-elite-v-6",
    stability: "neutral",
    uses: ["racing"],
    hasCarbon: true,
    blurb: "대회용 신발이에요. 카본 플레이트가 들어 있어요.",
    scienceBasis: "카본 플레이트가 들어 있어요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "SuperComp Elite v6 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+supercomp+elite+v6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=뉴발란스+슈퍼컴프+엘리트+v6+리뷰" },
    ],
  },
  {
    id: "puma-velocity-nitro-5",
    brand: "Puma",
    model: "Velocity NITRO 5",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41457/puma-velocity-nitro-5-25662222-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    priceKrw: 179000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "푸마 공식몰 — 벨로시티 나이트로 5", url: "https://kr.puma.com/kr/ko/search?q=nitro", isOfficial: true },
      { label: "무신사 — 푸마 벨로시티 나이트로 5", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%B2%A8%EB%A1%9C%EC%8B%9C%ED%8B%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%B2%A8%EB%A1%9C%EC%8B%9C%ED%8B%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Velocity%20NITRO%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Velocity%20NITRO%205", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/puma-velocity-nitro-5",
    stability: "neutral",
    uses: ["daily", "long"],
    hasCarbon: false,
    blurb: "Velocity NITRO 3, 4 다음에 나온 모델이에요.", // 2026-10-04: 「3의 후속」은 틀림 — 푸마 공식몰에 4가 있다
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Velocity NITRO 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+velocity+nitro+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+벨로시티+나이트로+5+리뷰" },
    ],
  },
  {
    id: "puma-magmax-nitro-2",
    brand: "Puma",
    model: "MagMax NITRO 2",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41080/puma-mag-max-nitro-2-24589595-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 180,
    priceKrw: 239000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "푸마 공식몰 — 맥맥스 나이트로 2", url: "https://kr.puma.com/kr/ko/search?q=nitro", isOfficial: true },
      { label: "무신사 — 매그맥스 나이트로 2", url: "https://www.musinsa.com/search/goods?keyword=%EB%A7%A4%EA%B7%B8%EB%A7%A5%EC%8A%A4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%A7%A5%EB%A7%A5%EC%8A%A4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20MagMax%20NITRO%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20MagMax%20NITRO%202", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/puma-mag-max-nitro-2",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "MagMax NITRO 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+magmax+nitro+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+맥맥스+나이트로+2+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-boston-13",
    brand: "Adidas",
    model: "Adizero Boston 13",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40797/adidas-adizero-boston-13-23048569-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 160,
    // 2026-12-23 그랜드스테이지 정상가가 색마다 189,000 · 179,000 두 가지 → 높은 값(hyun 님)
    priceKrw: 189000,
    priceCheckedAt: "2026-12-23",
    priceSource: "그랜드스테이지",
    priceSourceUrl: "https://grandstage.a-rt.com/product?prdtNo=1020117854",
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 보스턴 13", url: "https://www.adidas.co.kr/search?q=boston", isOfficial: true },
      { label: "무신사 — 아디제로 보스턴 13", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EB%B3%B4%EC%8A%A4%ED%84%B4%2013", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C%20%EB%B3%B4%EC%8A%A4%ED%84%B4%2013", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Boston%2013", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Boston%2013", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/adidas-adizero-boston-13",
    stability: "neutral",
    uses: ["daily", "tempo"],
    hasCarbon: true,
    blurb: "Adizero Boston 12의 후속 모델이에요.",
    scienceBasis: "카본 섬유 막대가 들어 있어요. 공개 실측 자료의 플레이트 항목에는 카본 플레이트로 나와요. 고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Adizero Boston 13 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+boston+13+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+아디제로+보스턴+13+리뷰" },
      { label: "보스턴 12 vs 13 비교 검색", url: "https://www.youtube.com/results?search_query=adizero+boston+12+vs+13" },
    ],
  },
  {
    id: "adidas-supernova-rise-3",
    brand: "Adidas",
    model: "Supernova Rise 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41057/adidas-supernova-rise-3-24522066-720.jpg",
    colorways: [],
    widthOptions: ["D", "2E"],
    priceUsd: 140,
    // 2026-12-17 159,000(확인 날짜 없는 추정값) → 169,000. 그랜드스테이지(grandstage.a-rt.com) 「아디다스 러닝화」 검색 목록의
    //   「남성 슈퍼노바 라이즈 3」·「여성 슈퍼노바 라이즈 3」 카드 정상가 169,000원(할인가 109,000~135,000원은 쓰지 않음), Chrome 으로 직접 읽음.
    //   같은 목록의 「슈퍼노바 라이즈 2」는 159,000원 — 전 값은 이전 세대 값과 같았다
    priceCheckedAt: "2026-12-17",
    priceSource: "그랜드스테이지",
    priceKrw: 169000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 슈퍼노바 라이즈 3", url: "https://www.adidas.co.kr/search?q=supernova", isOfficial: true },
      { label: "무신사 — 아디다스 슈퍼노바 라이즈 3", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%EB%9D%BC%EC%9D%B4%EC%A6%88%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%EB%9D%BC%EC%9D%B4%EC%A6%88%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Supernova%20Rise%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Supernova%20Rise%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/adidas-supernova-rise-3",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D·2E예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Supernova Rise 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+supernova+rise+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+슈퍼노바+라이즈+3+리뷰" },
    ],
  },
  {
    id: "adidas-supernova-prima-3",
    brand: "Adidas",
    model: "Supernova Prima 3",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41391/adidas-supernova-prima-3-25309851-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 160,
    // 2026-12-23 KREAM 「슈퍼노바 프리마 3 코어 블랙 클라우드 화이트」 · 모델번호 IH9625 · 발매가 199,000원
    priceKrw: 199000,
    priceCheckedAt: "2026-12-23",
    priceSource: "KREAM",
    priceSourceUrl: "https://kream.co.kr/products/1089558",
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 슈퍼노바 프리마 3", url: "https://www.adidas.co.kr/search?q=supernova", isOfficial: true },
      { label: "무신사 — 아디다스 슈퍼노바 프리마 3", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%ED%94%84%EB%A6%AC%EB%A7%88%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%ED%94%84%EB%A6%AC%EB%A7%88%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Supernova%20Prima%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Supernova%20Prima%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/adidas-supernova-prima-3",
    stability: "neutral",
    uses: ["daily"],
    hasCarbon: false,
    blurb: "일상 달리기용 신발이에요.",
    scienceBasis: "고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "Supernova Prima 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+supernova+prima+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+슈퍼노바+프리마+3+리뷰" },
    ],
  },
  {
    id: "asics-metaspeed-ray",
    brand: "Asics",
    model: "MetaSpeed Ray",
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40869/asics-metaspeed-ray-23526322-720.jpg",
    colorways: [],
    widthOptions: ["D"],
    priceUsd: 300,
    priceKrw: 439000,
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 메타스피드 레이", url: "https://www.asics.co.kr/goods/search?search_text=%EB%A9%94%ED%83%80%EC%8A%A4%ED%94%BC%EB%93%9C%20%EB%A0%88%EC%9D%B4", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A9%94%ED%83%80%EC%8A%A4%ED%94%BC%EB%93%9C%20%EB%A0%88%EC%9D%B4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20MetaSpeed%20Ray", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20MetaSpeed%20Ray", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://runrepeat.com/asics-metaspeed-ray",
    stability: "neutral",
    uses: ["racing"],
    hasCarbon: true,
    blurb: "대회용 신발이에요. 카본 플레이트가 신발 길이의 3/4만큼 들어 있어요.",
    scienceBasis: "카본 플레이트가 신발 길이의 3/4만큼 들어 있어요. 고를 수 있는 폭은 D예요(공개 실측 자료, 남성 기준). 누구에게 맞는지는 아직 따로 판단하지 않았어요.",
    youtubeReviews: [
      { label: "MetaSpeed Ray 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+metaspeed+ray+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+메타스피드+레이+리뷰" },
    ],
  },
  // ── 2026-11-23 안정화 신발 3켤레 추가 (PR #30 후보 표) ───────────────────────
  // 왜: 평발 입력 576개 중 446개에서 추천 4켤레에 안정화 신발이 0켤레였다(빠른 훈련·대회용 288 · 예산 15만원 144 · 장거리 14).
  // 값은 전부 브랜드 공식 페이지에서 2026-11-23 직접 읽은 원문이다. 공식 페이지에 없는 값은 비웠다.
  // 쿠션 단계(1~5)는 밑창 두께로 추정하지 않는다(hyun 님 지시) — 브랜드 표기 원문을 cushionLabel 에 그대로 둔다.
  {
    id: "on-cloudrunner-3-max",
    brand: "On",
    model: "Cloudrunner 3 Max",
    // 온 한국 공식몰 상품 페이지의 대표 사진(옆모습, 블랙). 2026-11-23 공식몰 상품 사진과 맞대 같은 신발·같은 색인지 확인
    imageUrl: "https://images.ctfassets.net/hnk2vsx53n6l/42Zl8WDYkr4gKLdqBjivna/758bd4dd69c532fc12dfd3a16ec9f7b6/6406a52f26aefe965882adbcc7e3b15cad909327.png?w=800&fm=webp",
    // 한국몰 상품 주소의 색(black-black · white-verdite · white-glacier)
    colorways: ["블랙", "화이트·베르다이트", "화이트·글레이셔"],
    widthOptions: ["D"],          // 한국몰 「사이즈 & 핏 레귤러. 정사이즈.」 — 넓은 폭 판은 없다
    priceUsd: 180,                // 미국몰(on.com/en-us) 「$180.00」
    priceCheckedAt: "2026-11-23",
    priceKrw: 219000,             // 한국몰 「₩219,000」
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰 — 클라우드러너 3 맥스", url: "https://www.on.com/ko-kr/products/cloudrunner-3-max-m-3mg3020/mens/black-black-shoes-3MG30201043", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%9F%AC%EB%84%88%203%20%EB%A7%A5%EC%8A%A4", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudrunner%203%20Max", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudrunner%203%20Max", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://www.on.com/ko-kr/products/cloudrunner-3-max-m-3mg3020/mens/black-black-shoes-3MG30201043",
    stability: "stability",       // 한국몰 「안정성: 높음」(뉴트럴~안정성 눈금) · 「서포트: 안정성 있는」
    uses: ["daily", "long"],      // 한국몰 목록 카드 「데일리 러닝, 장거리 러닝, 안정적인 주행감」 · 미국몰 「Daily Trainer, Long Runs」
    hasCarbon: false,             // 상품 설명에 판(플레이트) 언급 없음
    blurb: "발이 안쪽으로 기우는 걸 잡아 주는 일상·장거리용 신발이에요.",
    scienceBasis: "온 공식몰 표기로 안정성 높음이에요.",
    youtubeReviews: [
      { label: "Cloudrunner 3 Max 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudrunner+3+max+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드러너+3+맥스+리뷰" },
    ],
  },
  {
    id: "puma-foreverrun-nitro-3",
    brand: "Puma",
    model: "ForeverRun NITRO 3",
    // 푸마 한국 공식몰 상품 312942 의 옆모습 사진(sv01). 2026-11-23 공식몰 상품 사진과 맞대 같은 신발·같은 색인지 확인
    imageUrl: "https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_800,h_800/global/312942/06/sv01/fnd/KOR/fmt/png/%ED%8F%AC%EC%97%90%EB%B2%84%EB%9F%B0-%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C-3-brForeverRun-NITRO-3",
    colorways: ["실버 포그·잉키 뎁스"],   // 한국몰 「Silver Fog-Inky Depths」
    // 넓은 폭 판이 따로 있다(한국몰 313702 「와이드」, 미국몰 「Width: Wide」). 푸마는 2E 같은 폭 기호를 적지 않는다.
    // 2026-11-24 hyun 님 결정: 사이트 규격(D · 2E · 4E)에 맞춰 남성 넓은 폭을 2E 로 적는다. 2026-11-23 에는 D 만 적었었다
    widthOptions: ["D", "2E"],
    priceUsd: 150,                // 미국몰 「$150.00」
    priceCheckedAt: "2026-11-23",
    priceKrw: 199000,             // 한국몰 정가 「199,000 원」(할인가는 쓰지 않음)
    krAvailability: "kr_official",
    buyLinks: [
      // 상품 주소 https://kr.puma.com/kr/ko/pd/x/312942.html — 구매 링크는 검사기가 확인한 검색형으로 둔다(다른 푸마 신발과 같음)
      { label: "푸마 공식몰 — 포에버런 나이트로 3", url: "https://kr.puma.com/kr/ko/search?q=foreverrun%20nitro%203", isOfficial: true },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%ED%8F%AC%EC%97%90%EB%B2%84%EB%9F%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20ForeverRun%20Nitro%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20ForeverRun%20Nitro%203", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://kr.puma.com/kr/ko/pd/x/312942.html",
    stability: "stability",       // 한국몰 「카테고리 : 안정화」 · 미국몰 「Overpronation」
    uses: ["daily"],              // 한국몰 「권장 용도 : 데일리 트레이닝 러닝」 · 미국몰 「Training Runs」
    hasCarbon: false,             // 상품 설명에 판(플레이트) 언급 없음
    blurb: "발이 안쪽으로 기우는 걸 잡아 주는 일상 달리기용 신발이에요.",
    scienceBasis: "푸마 공식몰 표기로 안정화 신발이고, 안정적인 지지력이 필요한 러너에게 권한다고 적혀 있어요.",
    youtubeReviews: [
      { label: "ForeverRun NITRO 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+foreverrun+nitro+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+포에버런+나이트로+3+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-gts-23",
    brand: "Brooks",
    model: "Glycerin GTS 23",
    // 브룩스 미국 공식몰 상품 110503 의 옆모습 사진. 2026-11-23 공식몰 상품 사진과 맞대 같은 신발인지 확인
    imageUrl: "https://www.brooksrunning.com/dw/image/v2/BGPF_PRD/on/demandware.static/-/Sites-brooks-master-catalog/default/dw196250d2/original/110503/110503-154-l-glycerin-gts-23-mens-supportive-cushion-road-running-shoe.png?sw=800&sh=800&sm=fit",
    colorways: ["블랙", "스카이 블루"],   // 크림 브룩스 러닝 공식 브랜드샵 상품명
    widthOptions: ["D", "2E", "4E"],      // 미국몰 「Medium (1D) · Wide (2E) · Extra Wide (4E)」. 한국에서 파는 폭은 확인 못 함
    priceUsd: 180,                // 미국몰 「$180.00」
    // 한국 판매: 크림 「브룩스 러닝 공식 브랜드샵」(kream.co.kr/brand-stores/brooks-running) 상품 1094379 「글리세린 GTS 23 블랙」 정가 209,000원
    priceCheckedAt: "2026-11-23",
    priceKrw: 209000,
    krAvailability: "kr_official",
    buyLinks: [
      // 크림 브룩스 러닝 공식 브랜드샵 상품 https://kream.co.kr/products/1094379 — 구매 링크는 검사기가 확인한 검색형으로 둔다
      // 브룩스 한국 공식몰(brooksrunning.co.kr)은 2026-11-23 연결이 거부돼 상품을 확인하지 못했다 → 넣지 않음
      { label: "KREAM — 브룩스 러닝 공식 브랜드샵 판매", url: "https://kream.co.kr/search?keyword=%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20GTS%2023", isOfficial: true },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%20GTS%2023", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%20GTS%2023", isOfficial: false },
    ],
    gender: "male",
    sourceUrl: "https://www.brooksrunning.com/en_us/mens/shoes/road-running-shoes/glycerin-gts-23/110503.html",
    stability: "stability",       // 미국몰 「SUPPORT Structured support」 · 「GuideRails™」
    uses: ["daily", "long"],      // 미국몰 「BEST FOR Road running, Everyday runs, Long runs」
    hasCarbon: false,             // 상품 설명에 판(플레이트) 언급 없음
    blurb: "발이 안쪽으로 기우는 걸 잡아 주는 일상·장거리용 쿠션 신발이에요.",
    scienceBasis: "브룩스 공식 표기로 지지는 구조형(structured support)이에요.",
    youtubeReviews: [
      { label: "Glycerin GTS 23 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+gts+23+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+GTS+23+리뷰" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-12-14 추가 5종 — Running Warehouse 상품 페이지(scripts/rw-draft.mjs 로 두 번 읽어 같은 값만, 1차 13:54Z · 2차 14:14Z)
  //   · 용도·발볼·판매가·성별: 상품 페이지 원문(줄 끝 주석). 안정성: hyun 님 크롬 화면의 Support 줄(class pill active)
  //   · 무게·밑창 두께·앞뒤 굽 차이: lib/shoes/specs.json(from "retailer") — 무게·두께는 Running Warehouse 가 잰 값, 굽 차이는 브랜드 값
  //   · priceKrw · krAvailability 비움 = 「국내 정가 미확인」 → 목록·상세에는 나오고 추천 후보에서는 빠진다(types.ts priceKrw 머리말).
  //     정가가 들어오면 따로 켜는 것 없이 후보가 된다. 환율로 바꿔 채우지 않는다
  //   · imageUrl 비움 — Running Warehouse·RunRepeat 사진은 쓰지 않는다(화면은 ShoeThumb 의 사진 없음 그림)
  //   · 한글 이름: 아디다스 2켤레는 adizero · adios 한글 표기 근거를 못 찾아 영문 그대로(lib/shoes/aliases.ts)
  //   · colorways · 판단 필드(footTypes 등)는 비움. 설계 특징(scienceBasis)도 비움
  // ─────────────────────────────────────────────────────────────
  {
    id: "hoka-clifton-11",
    brand: "Hoka",
    model: "Clifton 11",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E"], // 「Men's D, Men's 2E」
    priceCheckedAt: "2026-12-16",
    priceKrw: 170000, // KREAM 상품 「Hoka Clifton 11 Black」 · 모델번호 1176572-BBLC · 즉시구매가 170,000원(사이즈 중 최저 · 거래 29건) — https://kream.co.kr/products/1032517
    priceSourceUrl: "https://kream.co.kr/products/1032517",
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 154.95, // 「Price: $154.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 호카 클리프톤 11", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2011", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%2011", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Clifton%2011", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Clifton%2011", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Clifton 11 Men's Shoes Varsity Navy/Faded Navy」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Clifton_11/descpage-HCL11M7.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-14 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Clifton 11 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+11+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+클리프톤+11+리뷰" },
      { label: "Clifton 11 vs 10 비교 검색", url: "https://www.youtube.com/results?search_query=clifton+11+vs+clifton+10" },
    ],
  },
  {
    id: "brooks-adrenaline-gts-26",
    brand: "Brooks",
    model: "Adrenaline GTS 26",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E", "4E"], // 「Men's D, Men's 2E, Men's 4E」
    priceUsd: 154.95, // 「Price: $154.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 브룩스 아드레날린 GTS 26", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2026", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Adrenaline%20GTS%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Adrenaline%20GTS%2026", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Adrenaline GTS 26 Men's Shoes Black/Ebony」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Adrenaline_GTS_26/descpage-BA26M01.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-14 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "안정화 신발이에요. 일상 달리기용이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adrenaline GTS 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+adrenaline+gts+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+아드레날린+GTS+26+리뷰" },
      { label: "GTS 26 vs 25 비교 검색", url: "https://www.youtube.com/results?search_query=adrenaline+gts+26+vs+gts+25" },
    ],
  },
  {
    id: "adidas-adizero-adios-pro-5",
    brand: "Adidas",
    model: "Adizero Adios Pro 5",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 274.95, // 「Price: $274.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 339000, // 아디다스 공식몰 아디제로 목록 상품 KI8294 「Price 339,000 원 아디제로 아디오스 프로 5 러닝화 Men」(할인 표시 없음) · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 아디제로 아디오스 프로 5", url: "https://www.adidas.co.kr/%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C-%EC%95%84%EB%94%94%EC%98%A4%EC%8A%A4-%ED%94%84%EB%A1%9C-5-%EB%9F%AC%EB%8B%9D%ED%99%94/KI8294.html", isOfficial: true },
      { label: "무신사 — Adizero Adios Pro 5", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Adios%20Pro%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Adios%20Pro%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%20Pro%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%20Pro%205", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas adizero Adios Pro 5 Men's Shoes Turbo/Black/Red」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Adios_Pro_5/descpage-A5AAPM1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-14 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    // hasCarbon 비움 — 상품 설명 「Carbon-infused ENERGYRIM is a full-length, U-shaped, perimeter stiffening element, eliminating the need
    //   for rods or a broad plate」(판이 없다고 말한다). 「Unlike other carbon-plated running shoes …」는 다른 신발과 견주는 문장이다
    blurb: "대회용 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adios Pro 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+5+리뷰" },
      { label: "Adios Pro 5 vs 4 비교 검색", url: "https://www.youtube.com/results?search_query=adios+pro+5+vs+adios+pro+4" },
    ],
  },
  {
    id: "saucony-endorphin-speed-6",
    brand: "Saucony",
    model: "Endorphin Speed 6",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E"], // 「Men's D, Men's 2E」
    priceUsd: 179.95, // 「Price: $179.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 써코니 엔돌핀 스피드 6", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%8A%A4%ED%94%BC%EB%93%9C%206", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%8A%A4%ED%94%BC%EB%93%9C%206", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Speed%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Speed%206", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Saucony Endorphin Speed 6 Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/Saucony_Endorphin_Speed_6/descpage-SESP6M0.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-14 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Endorphin Speed 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+speed+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+스피드+6+리뷰" },
      { label: "Endorphin Speed 6 vs 5 비교 검색", url: "https://www.youtube.com/results?search_query=endorphin+speed+6+vs+endorphin+speed+5" },
    ],
  },
  {
    id: "adidas-adizero-evo-sl-2",
    brand: "Adidas",
    model: "Adizero Evo SL 2",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 149.95, // 「Price: $149.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // 아디다스 공식몰 아디제로 목록 상품 LB0593 「Price 209,000 원 아디제로 EVO SL 2 Men」(할인 표시 없음) · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 아디제로 EVO SL 2", url: "https://www.adidas.co.kr/%EC%95%84%EB%94%94%EC%A0%9C%EB%A1%9C-evo-sl-2/LB0593.html", isOfficial: true },
      { label: "무신사 — Adizero Evo SL 2", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Evo%20SL%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Evo%20SL%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Evo%20SL%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Evo%20SL%202", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas adizero Evo SL 2 Men's Shoes Black/White/Black」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Evo_SL_2/descpage-A2ESM04.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-14 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 신발이에요.",
    scienceBasis: "",
    youtubeReviews: [
      { label: "Evo SL 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+evo+sl+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+evo+sl+2+리뷰" },
      { label: "Evo SL 2 vs Evo SL 비교 검색", url: "https://www.youtube.com/results?search_query=adizero+evo+sl+2+vs+evo+sl" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-12-15 추가 32종 — Running Warehouse 상품 페이지(내장 브라우저로 한 페이지씩, 요청 사이 5초 이상 두고 읽음 · 2026-12-15)
  //   · 2026-12-14 5종과 같은 틀(scripts/rw-draft.mjs readPage 규칙). 고른 기준: Surface 「Roads & Pavement」 한 줄 + Best Use 가 규칙 안
  //     + 무게·밑창 두께·앞뒤 굽 차이·판매가가 모두 있고 할인 표시 없음. 이 기준에 못 든 도로 신발 7켤레와 트레일 32켤레는 넣지 않았다
  //   · 같은 틀로 읽은 기존 20켤레(자동 분류 15 + 12-14 5종)와 값이 모두 같은 것을 확인한 뒤 넣었다(scripts 밖 대조, PR 본문)
  //   · 안정성: Support 줄의 class pill active 칸을 화면 DOM 에서 읽음
  //   · priceKrw 비움 = 「국내 정가 미확인」. imageUrl 비움. 판단 필드·scienceBasis 비움
  //   · 같은 날 국내 공식몰에서 정가를 직접 읽은 신발(아디다스 2 · 나이키 1 · 온 1 · 브룩스 1 — 브룩스는 KREAM 공식 브랜드샵)은 priceKrw · priceCheckedAt · 공식몰 상품 링크를 채움.
  //     12-14 5종 중 아디다스 2켤레도 같은 방법으로 채움. 나머지는 국내 공식몰에 없거나(호카는 공식몰이 닫힘) 몰에 닿지 못함 — PR 본문
  //   · 한글 이름: 기존 별칭에 있는 낱말만. 영문 낱말이 남는 신발은 구매 링크 글을 영문 그대로(Altra 는 브랜드 한글 표기 근거 없음)
  //   · 비교 검색 링크는 같은 이름의 숫자 하나 앞 세대가 있을 때만
  // ─────────────────────────────────────────────────────────────
  {
    id: "hoka-mach-7",
    brand: "Hoka",
    model: "Mach 7",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 144.95, // 「Price: $144.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 193600, // KREAM 상품 「Hoka Mach 7 Bell Pepper」 · 모델번호 1171904-BLLP · 「발매가 $145 (약 193,600원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/948433
    priceSourceUrl: "https://kream.co.kr/products/948433",
    priceSource: "KREAM",
    priceConvertedFromUsd: 145,
    buyLinks: [
      { label: "무신사 — 호카 마하 7", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%207", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%207", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mach%207", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mach%207", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Mach 7 Men's Shoes Frost/Neon Yuzu」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Mach_7/descpage-HM7M02.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 241g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 5mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Mach 7 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+7+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+마하+7+리뷰" },
      { label: "Mach 7 vs Mach 6 비교 검색", url: "https://www.youtube.com/results?search_query=mach+7+vs+mach+6" },
    ],
  },
  {
    id: "hoka-cielo-x1-3-0",
    brand: "Hoka",
    model: "Cielo X1 3.0",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 274.95, // 「Price: $274.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 339000, // KREAM 상품 「Hoka Cielo X1 3.0 Alabaster Yellow Gold」 · 모델번호 1171927-AYL · 「발매가 339,000원」 — https://kream.co.kr/products/808053
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Cielo X1 3.0", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Cielo%20X1%203.0", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Cielo%20X1%203.0", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Cielo%20X1%203.0", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Cielo%20X1%203.0", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「HOKA Cielo X1 3.0 Unisex Shoes Neon Yuzu/Thyme」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Cielo_X1_30/descpage-HCX13U1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「Aggressive carbon fiber plate with enhanced toe rocker.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 198g(270mm 사이즈), 밑창 48mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cielo X1 3.0 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+cielo+x1+3.0+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+cielo+x1+3.0+리뷰" },
      { label: "Cielo X1 3.0 vs Cielo X1 2.0 비교 검색", url: "https://www.youtube.com/results?search_query=cielo+x1+3.0+vs+cielo+x1+2.0" },
    ],
  },
  {
    id: "hoka-rocket-x-3",
    brand: "Hoka",
    model: "Rocket X 3",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 249.95, // 「Price: $249.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 299000, // KREAM 상품 「Hoka Rocket X 3 White Black」 · 모델번호 1168724-WBLC · 「발매가 299,000원」 — https://kream.co.kr/products/550693
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 호카 로켓X 3", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%A1%9C%EC%BC%93X%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A1%9C%EC%BC%93X%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Rocket%20X%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Rocket%20X%203", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「HOKA Rocket X 3 Unisex Shoes Alabaster/Frost」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Rocket_X_3/descpage-HRX3U4A.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「The HOKA Rocket X 3 is a responsive carbon-plated racing shoe built to blend race-day propulsion with comfort and control from the 5k to the marathon.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 210g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Rocket X 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+rocket+x+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+로켓x+3+리뷰" },
      { label: "Rocket X 3 vs Rocket X 2 비교 검색", url: "https://www.youtube.com/results?search_query=rocket+x+3+vs+rocket+x+2" },
    ],
  },
  {
    id: "hoka-clifton-pro",
    brand: "Hoka",
    model: "Clifton PRO",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceCheckedAt: "2026-12-16",
    priceKrw: 210000, // KREAM 상품 「Hoka Clifton Pro Cosmic Grey Black - Regular」 · 모델번호 1176510-CMCGR · 즉시구매가 210,000원(체결 0건 · 발매가 칸은 「€150 (약 215,600원)」) · 와이드판(1177531-BKCS) 246,000원은 쓰지 않음 — https://kream.co.kr/products/968961
    priceSourceUrl: "https://kream.co.kr/products/968961",
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 164.95, // 「Price: $164.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 호카 클리프톤 프로", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%20%ED%94%84%EB%A1%9C", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%20%ED%94%84%EB%A1%9C", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Clifton%20PRO", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Clifton%20PRO", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Clifton PRO Men's Shoes Black/Grey」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Clifton_PRO/descpage-HCPROM2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 266g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 8mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Clifton PRO 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+pro+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+클리프톤+프로+리뷰" },
    ],
  },
  {
    id: "hoka-mach-x-3",
    brand: "Hoka",
    model: "Mach X 3",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 189.95, // 「Price: $189.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 249000, // KREAM 상품 「Hoka Mach X 3 White Neon Tangerine」 · 모델번호 1168720-WNG · 「발매가 249,000원」 — https://kream.co.kr/products/597911
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 호카 마하 X 3", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%20X%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%20X%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mach%20X%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mach%20X%203", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Mach X 3 Men's Shoes Black/Neon Nebula」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Mach_X_3/descpage-HMX3M04.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 266g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 5mm예요. 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Mach X 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+x+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+마하+x+3+리뷰" },
      { label: "Mach X 3 vs Mach X 2 비교 검색", url: "https://www.youtube.com/results?search_query=mach+x+3+vs+mach+x+2" },
    ],
  },
  {
    id: "hoka-arahi-9",
    brand: "Hoka",
    model: "Arahi 9",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E"], // 「Men's D, Men's 2E」
    priceCheckedAt: "2026-12-16",
    priceKrw: 167000, // KREAM 상품 「Hoka Arahi 9 Black - Regular」 · 모델번호 1176531-BBLC · 즉시구매가 167,000원(발매가는 「¥19,800」 일본 값이라 쓰지 않음) — https://kream.co.kr/products/1078479
    priceSourceUrl: "https://kream.co.kr/products/1078479",
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 154.95, // 「Price: $154.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 호카 아라히 9", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%209", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Arahi%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Arahi%209", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Arahi 9 Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Arahi_9/descpage-HARI9M4.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 275g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 8mm예요. 밑창은 두꺼운 편이에요. 발볼이 넓은 2E 모델도 있어요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Arahi 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+arahi+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+아라히+9+리뷰" },
      { label: "Arahi 9 vs Arahi 8 비교 검색", url: "https://www.youtube.com/results?search_query=arahi+9+vs+arahi+8" },
    ],
  },
  {
    id: "hoka-gaviota-6",
    brand: "Hoka",
    model: "Gaviota 6",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E"], // 「Men's D, Men's 2E」
    priceUsd: 179.95, // 「Price: $179.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Gaviota 6", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Gaviota%206", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Gaviota%206", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Gaviota%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Gaviota%206", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Gaviota 6 Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Gaviota_6/descpage-HGAVM2.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 283g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 6mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 낮은 편이에요. 발볼이 넓은 2E 모델도 있어요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gaviota 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+gaviota+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+gaviota+6+리뷰" },
      { label: "Gaviota 6 vs Gaviota 5 비교 검색", url: "https://www.youtube.com/results?search_query=gaviota+6+vs+gaviota+5" },
    ],
  },
  {
    id: "hoka-skyward-x-2",
    brand: "Hoka",
    model: "Skyward X 2",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 224.95, // 「Price: $224.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Skyward X 2", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Skyward%20X%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Skyward%20X%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Skyward%20X%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Skyward%20X%202", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「HOKA Skyward X 2 Men's Shoes Carbon Black/Neon Nebula」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Skyward_X_2/descpage-HSKY2M4.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    hasCarbon: true, // 「Revolutionary convex carbon fiber plate for compression and spring-back energy.」
    blurb: "빠른 훈련용 카본 플레이트가 든 중립 신발이에요. 무게 283g(270mm 사이즈), 밑창 49mm, 앞뒤 굽 차이 5mm예요. 무게는 무거운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Skyward X 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+skyward+x+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+skyward+x+2+리뷰" },
    ],
  },
  {
    id: "adidas-hyperboost-edge",
    brand: "Adidas",
    model: "Hyperboost Edge",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 199.95, // 「Price: $199.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 249000, // 아디다스 공식몰 상품 KI0358 「하이퍼부스트 엣지 러닝화 … 가격 249,000 원」 · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 하이퍼부스트 엣지", url: "https://www.adidas.co.kr/%ED%95%98%EC%9D%B4%ED%8D%BC%EB%B6%80%EC%8A%A4%ED%8A%B8-%EC%97%A3%EC%A7%80-%EB%9F%AC%EB%8B%9D%ED%99%94/KI0358.html", isOfficial: true },
      { label: "무신사 — Hyperboost Edge", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Hyperboost%20Edge", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Hyperboost%20Edge", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Hyperboost%20Edge", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Hyperboost%20Edge", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas Hyperboost Edge Men's Shoes Black/Carbon」
    sourceUrl: "https://www.runningwarehouse.com/adidas_Hyperboost_Edge/descpage-ADHBME9.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 247g(270mm 사이즈), 밑창 44mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperboost Edge 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+hyperboost+edge+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+hyperboost+edge+리뷰" },
    ],
  },
  {
    id: "adidas-hyperboost-run",
    brand: "Adidas",
    model: "Hyperboost Run",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 159.95, // 「Price: $159.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // 아디다스 공식몰 상품 KK2010 「하이퍼부스트 런 … 가격 219,000 원」 · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아디다스 공식몰 — 하이퍼부스트 런", url: "https://www.adidas.co.kr/%ED%95%98%EC%9D%B4%ED%8D%BC%EB%B6%80%EC%8A%A4%ED%8A%B8-%EB%9F%B0/KK2010.html", isOfficial: true },
      { label: "무신사 — Hyperboost Run", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Hyperboost%20Run", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Hyperboost%20Run", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Hyperboost%20Run", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Hyperboost%20Run", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas Hyperboost Run Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/adidas_Hyperboost_Run/descpage-ADHBRM1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 247g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperboost Run 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+hyperboost+run+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+hyperboost+run+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-adios-pro-evo-3",
    brand: "Adidas",
    model: "Adizero Adios Pro Evo 3",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 499.95, // 「Price: $499.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 599000, // KREAM 상품 「Adidas Adizero Adios Pro EVO 3 Cloud White Core Black」 · 모델번호 KH7678 · 「발매가 599,000원」 — https://kream.co.kr/products/894858
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Adios Pro Evo 3", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Adios%20Pro%20Evo%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Adios%20Pro%20Evo%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%20Pro%20Evo%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%20Pro%20Evo%203", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「adidas adizero Adios Pro Evo 3 Unisex Shoes White/Black」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Adios_Pro_Evo_3/descpage-AAPE3.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "대회용 중립 신발이에요. 무게 95g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 3mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Adios Pro Evo 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+evo+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+evo+3+리뷰" },
      { label: "Adizero Adios Pro Evo 3 vs Adios Pro Evo 2 비교 검색", url: "https://www.youtube.com/results?search_query=adizero+adios+pro+evo+3+vs+adios+pro+evo+2" },
    ],
  },
  {
    id: "adidas-adizero-prime-x-evo",
    brand: "Adidas",
    model: "Adizero Prime X Evo",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 499.95, // 「Price: $499.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 599000, // KREAM 상품 「Adidas Adizero Prime x EVO Cloud White Core Black」 · 모델번호 KH7677 · 「발매가 599,000원」 — https://kream.co.kr/products/741433
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Prime X Evo", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Prime%20X%20Evo", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Prime%20X%20Evo", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Prime%20X%20Evo", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Prime%20X%20Evo", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「adidas adizero Prime X Evo Unisex Shoes White/Black/Red」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Prime_X_Evo/descpage-AAPXE.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "대회용 중립 신발이에요. 무게 153g(270mm 사이즈), 밑창 50mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Prime X Evo 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+prime+x+evo+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+prime+x+evo+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-prime-x3-strung",
    brand: "Adidas",
    model: "Adizero Prime X3 Strung",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 304.95, // 「Price: $304.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 349000, // KREAM 상품 「Adidas Adizero Prime X3 Strung Blue Cloud White」 · 모델번호 JQ0614 · 「발매가 349,000원」 — https://kream.co.kr/products/941513
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Prime X3 Strung", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Prime%20X3%20Strung", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Prime%20X3%20Strung", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Prime%20X3%20Strung", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Prime%20X3%20Strung", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「adidas adizero Prime X3 Strung Unisex Shoes Purple/Gree」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Prime_X3_Strung/descpage-APX3U2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    hasCarbon: true, // 「Full-length carbon fiber plate is top-loaded for stability, foam loading, and rigid snappiness.」
    blurb: "빠른 훈련용 카본 플레이트가 든 중립 신발이에요. 무게 286g(270mm 사이즈), 밑창 48mm, 앞뒤 굽 차이 7mm예요. 무게는 무거운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Prime X3 Strung 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+prime+x3+strung+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+prime+x3+strung+리뷰" },
    ],
  },
  {
    id: "brooks-ghost-amp",
    brand: "Brooks",
    model: "Ghost AMP",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 149.95, // 「Price: $149.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 브룩스 고스트 AMP", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20AMP", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20AMP", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%20AMP", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%20AMP", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Ghost AMP Men's Shoes Black/Grey/Purple Hebe」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Ghost_AMP/descpage-BGAMPM4.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 252g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 6mm예요. 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ghost AMP 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+amp+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+amp+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-max-3",
    brand: "Brooks",
    model: "Glycerin Max 3",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 199.95, // 「Price: $199.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 267100, // KREAM 상품 「Brooks Running Glycerin Max 3 Blanc Techno Blue - D Medium」 · 모델번호 110516D070 · 「발매가 $200 (약 267,100원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/1181495
    priceSourceUrl: "https://kream.co.kr/products/1181495",
    priceSource: "KREAM",
    priceConvertedFromUsd: 200,
    buyLinks: [
      { label: "무신사 — 브룩스 글리세린 맥스 3", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%EB%A7%A5%EC%8A%A4%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20%EB%A7%A5%EC%8A%A4%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%20Max%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%20Max%203", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Glycerin Max 3 Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Glycerin_Max_3/descpage-BGMX3M4.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 306g(270mm 사이즈), 밑창 48mm, 앞뒤 굽 차이 6mm예요. 무게는 무거운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Glycerin Max 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+max+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+맥스+3+리뷰" },
      { label: "Glycerin Max 3 vs Glycerin Max 2 비교 검색", url: "https://www.youtube.com/results?search_query=glycerin+max+3+vs+glycerin+max+2" },
    ],
  },
  {
    id: "brooks-hyperion-elite-6",
    brand: "Brooks",
    model: "Hyperion Elite 6",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 274.95, // 「Price: $274.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 319000, // KREAM 「브룩스 러닝 공식 브랜드샵」 상품 1094382 「319,000원 30% 223,300원 … 브랜드에서 직접 택배 발송」 — 정가 칸(할인 전) · 2026-12-15 크롬에서 읽음
    krAvailability: "kr_official",
    buyLinks: [
      { label: "브룩스 러닝 공식 브랜드샵(KREAM) — 하이페리온 엘리트 6", url: "https://kream.co.kr/products/1094382", isOfficial: true },
      { label: "무신사 — Hyperion Elite 6", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Elite%206", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Elite%206", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Elite%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Elite%206", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「Brooks Hyperion Elite 6 Unisex Shoes Grey/Yellow/Black」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Hyperion_Elite_6/descpage-B6HYEM1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「Carbon fiber SpeedVault+ plate has a refined shape and steeper angle to optimize force production and aggressive propulsion.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 193g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Elite 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+6+리뷰" },
      { label: "Hyperion Elite 6 vs Hyperion Elite 5 비교 검색", url: "https://www.youtube.com/results?search_query=hyperion+elite+6+vs+hyperion+elite+5" },
    ],
  },
  {
    id: "brooks-hyperion-max-4",
    brand: "Brooks",
    model: "Hyperion Max 4",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 199.95, // 「Price: $199.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 267100, // KREAM 상품 「Brooks Running Hyperion Max 4 Grey Black - D Medium」 · 모델번호 1104981D059 · 「발매가 $200 (약 267,100원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/1184039
    priceSourceUrl: "https://kream.co.kr/products/1184039",
    priceSource: "KREAM",
    priceConvertedFromUsd: 200,
    buyLinks: [
      { label: "무신사 — Hyperion Max 4", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Max%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Max%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Max%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Max%204", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Hyperion Max 4 Men's Shoes Grey/Black/Purple He」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Hyperion_Max_4/descpage-B4HYXM1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 295g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Max 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+4+리뷰" },
      { label: "Hyperion Max 4 vs Hyperion Max 3 비교 검색", url: "https://www.youtube.com/results?search_query=hyperion+max+4+vs+hyperion+max+3" },
    ],
  },
  {
    id: "brooks-beast-gts-26",
    brand: "Brooks",
    model: "Beast GTS 26",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E", "4E"], // 「Men's D, Men's 2E, Men's 4E」
    priceUsd: 169.95, // 「Price: $169.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 브룩스 비스트 GTS 26", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EB%B9%84%EC%8A%A4%ED%8A%B8%20GTS%2026", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EB%B9%84%EC%8A%A4%ED%8A%B8%20GTS%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Beast%20GTS%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Beast%20GTS%2026", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Beast GTS 26 Men's Shoes Gray/Gray/Black Pearl」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Beast_GTS_26/descpage-B26BEM0.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 357g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 10mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요. 발볼이 넓은 2E·4E 모델도 있어요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Beast GTS 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+beast+gts+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+비스트+gts+26+리뷰" },
      { label: "Beast GTS 26 vs Beast 24 비교 검색", url: "https://www.youtube.com/results?search_query=beast+gts+26+vs+beast+24" },
    ],
  },
  {
    id: "asics-gel-nimbus-29",
    brand: "Asics",
    model: "Gel-Nimbus 29",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 169.95, // 「Price: $169.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 아식스 젤님버스 29", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2029", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2029", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Nimbus%2029", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Nimbus%2029", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「ASICS Gel Nimbus 29 Men's Shoes Amazonite/Blue Wave」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_Gel_Nimbus_29/descpage-AN29M5.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 272g(270mm 사이즈), 밑창 44mm, 앞뒤 굽 차이 8mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Nimbus 29 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-nimbus+29+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤님버스+29+리뷰" },
      { label: "Gel-Nimbus 29 vs Gel-Nimbus 28 비교 검색", url: "https://www.youtube.com/results?search_query=gel-nimbus+29+vs+gel-nimbus+28" },
    ],
  },
  {
    id: "asics-s4-yogiri",
    brand: "Asics",
    model: "S4+ Yogiri",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 199.95, // 「Price: $199.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 259000, // KREAM 상품 「Asics S4+ Yogiri Flash Red Carrier Grey」 · 모델번호 1013A158-600 · 「발매가 259,000원」 — https://kream.co.kr/products/582759
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 아식스 S4+ 요기리", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20S4%2B%20%EC%9A%94%EA%B8%B0%EB%A6%AC", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20S4%2B%20%EC%9A%94%EA%B8%B0%EB%A6%AC", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20S4%2B%20Yogiri", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20S4%2B%20Yogiri", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「ASICS S4+ Yogiri Unisex Shoes Vital Green/Black」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_S4_Yogiri/descpage-AS4Y1U2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「This long-distance road racing shoe gifts us top-tier superfoam with a carbon fiber plate, thoughtfully tuned for all of us "normal" runners.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 235g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "S4+ Yogiri 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+s4++yogiri+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+s4++요기리+리뷰" },
    ],
  },
  {
    id: "nike-pegasus-plus-2",
    brand: "Nike",
    model: "Pegasus Plus 2",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 169.95, // 「Price: $169.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // 나이키 공식몰 상품 IM2541-002 「나이키 페가수스 플러스 2 남성 로드 러닝화 219,000 원」 · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "나이키 공식몰 — 페가수스 플러스 2", url: "https://www.nike.com/kr/t/%EB%82%98%EC%9D%B4%ED%82%A4-%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4-%ED%94%8C%EB%9F%AC%EC%8A%A4-2-%EB%82%A8%EC%84%B1-%EB%A1%9C%EB%93%9C-%EB%9F%AC%EB%8B%9D%ED%99%94-k7TxLWJb/IM2541-002", isOfficial: true },
      { label: "무신사 — Pegasus Plus 2", url: "https://www.musinsa.com/search/goods?keyword=Nike%20Pegasus%20Plus%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Nike%20Pegasus%20Plus%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%20Plus%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%20Plus%202", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Nike Pegasus Plus 2 Men's Shoes Black/White/Smoke Grey」
    sourceUrl: "https://www.runningwarehouse.com/Nike_Pegasus_Plus_2/descpage-NMPPSM8.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 252g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 10mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Pegasus Plus 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+plus+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+plus+2+리뷰" },
      { label: "Pegasus Plus 2 vs Pegasus Plus 비교 검색", url: "https://www.youtube.com/results?search_query=pegasus+plus+2+vs+pegasus+plus" },
    ],
  },
  {
    id: "mizuno-wave-horizon-9",
    brand: "Mizuno",
    model: "Wave Horizon 9",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 179.95, // 「Price: $179.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 호라이즌 9", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%ED%98%B8%EB%9D%BC%EC%9D%B4%EC%A6%8C%209", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%ED%98%B8%EB%9D%BC%EC%9D%B4%EC%A6%8C%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Horizon%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Horizon%209", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Mizuno Wave Horizon 9 Men's Shoes Foggy Dew/Dark Slate」
    sourceUrl: "https://www.runningwarehouse.com/Mizuno_Wave_Horizon_9/descpage-MHZONM1.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 309g(270mm 사이즈), 밑창 42mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Horizon 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+horizon+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+호라이즌+9+리뷰" },
      { label: "Wave Horizon 9 vs Wave Horizon 8 비교 검색", url: "https://www.youtube.com/results?search_query=wave+horizon+9+vs+wave+horizon+8" },
    ],
  },
  {
    id: "on-cloudboom-strike-ls",
    brand: "On",
    model: "Cloudboom Strike LS",
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 329.95, // 「Price: $329.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 409000, // KREAM 상품 「On Running Cloudboom Strike LS White Black」 · 모델번호 3UE30010462 · 「발매가 409,000원」 — https://kream.co.kr/products/813186
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Cloudboom Strike LS", url: "https://www.musinsa.com/search/goods?keyword=On%20Cloudboom%20Strike%20LS", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=On%20Cloudboom%20Strike%20LS", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudboom%20Strike%20LS", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudboom%20Strike%20LS", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「On Cloudboom Strike LS Unisex Shoes White/Black」
    sourceUrl: "https://www.runningwarehouse.com/On_Cloudboom_Strike_LS/descpage-OCSLSU1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「On's lightest-ever racing shoe with a game-changing upper, the Cloudboom Strike LS is a carbon-plated super shoe for peak performance in races from the 5K to full marathon.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 184g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 4mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloudboom Strike LS 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudboom+strike+ls+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudboom+strike+ls+리뷰" },
    ],
  },
  {
    id: "on-cloud-x-5",
    brand: "On",
    model: "Cloud X 5",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 159.95, // 「Price: $159.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // On 공식몰(ko-kr) 상품 3MG30081043 「남성 Cloud X 5 Black | Black ₩209,000」 · 2026-12-15 국내 공식몰에서 직접 읽음(할인가 아님)
    krAvailability: "kr_official",
    buyLinks: [
      { label: "온 공식몰 — 클라우드 X 5", url: "https://www.on.com/ko-kr/products/cloud-x-5-m-3mg3008/mens/black-black-shoes-3MG30081043", isOfficial: true },
      { label: "무신사 — Cloud X 5", url: "https://www.musinsa.com/search/goods?keyword=On%20Cloud%20X%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=On%20Cloud%20X%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloud%20X%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloud%20X%205", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「On Cloud X 5 Men's Shoes Eclipse/Black」
    sourceUrl: "https://www.runningwarehouse.com/On_Cloud_X_5/descpage-ONCX5M1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 286g(270mm 사이즈), 밑창 32mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloud X 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloud+x+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloud+x+5+리뷰" },
      { label: "Cloud X 5 vs Cloud X 4 비교 검색", url: "https://www.youtube.com/results?search_query=cloud+x+5+vs+cloud+x+4" },
    ],
  },
  {
    id: "brooks-hyperion-max-3",
    brand: "Brooks",
    model: "Hyperion Max 3",
    successor: "Hyperion Max 4", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/Brooks_Hyperion_Max_4/descpage-B4HYXM1.html
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 200, // 「정가 칸 $200.00 · 판매가 $124.88 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // KREAM 상품 「Brooks Running Hyperion Max 3 Coconut - D Medium」 · 모델번호 1104671D182 · 「발매가 219,000원」 — https://kream.co.kr/products/572389
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Hyperion Max 3", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Max%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Max%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Max%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Max%203", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Hyperion Max 3 Men's Shoes Luminary/Yellow/Black」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Hyperion_Max_3/descpage-B3HYXM8.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 289g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Max 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+3+리뷰" },
      { label: "Hyperion Max 3 vs Hyperion Max 2 비교 검색", url: "https://www.youtube.com/results?search_query=hyperion+max+3+vs+hyperion+max+2" },
    ],
  },
  {
    id: "brooks-launch-12",
    brand: "Brooks",
    model: "Launch 12",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 120, // 「정가 칸 $120.00 · 판매가 $99.96 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — Launch 12", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Launch%2012", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Launch%2012", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Launch%2012", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Launch%2012", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「Brooks Launch 12 Men's Shoes Black/Grey/White」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Launch_12/descpage-B12LAM2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 247g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Launch 12 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+launch+12+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+launch+12+리뷰" },
      { label: "Launch 12 vs Launch 11 비교 검색", url: "https://www.youtube.com/results?search_query=launch+12+vs+launch+11" },
    ],
  },
  {
    id: "asics-gel-cumulus-28",
    brand: "Asics",
    model: "Gel-Cumulus 28",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceCheckedAt: "2026-12-16",
    priceKrw: 134000, // KREAM 상품 「Asics Gel-Cumulus 28 Black Carrier Grey」 · 모델번호 1011C143-003 · 즉시구매가 134,000원(발매가는 「￡135」 영국 값이라 쓰지 않음) — https://kream.co.kr/products/956707
    priceSourceUrl: "https://kream.co.kr/products/956707",
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 145, // 「정가 칸 $145.00 · 판매가 $109.96 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — 아식스 젤큐뮬러스 28", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%ED%81%90%EB%AE%AC%EB%9F%AC%EC%8A%A4%2028", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%ED%81%90%EB%AE%AC%EB%9F%AC%EC%8A%A4%2028", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Cumulus%2028", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Cumulus%2028", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「ASICS Gel Cumulus 28 Men's Shoes Arctic Blue/Aegean Blu」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_Gel_Cumulus_28/descpage-AGC28M2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 255g(270mm 사이즈), 밑창 42mm, 앞뒤 굽 차이 8mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Cumulus 28 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-cumulus+28+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤큐뮬러스+28+리뷰" },
      { label: "Gel-Cumulus 28 vs Gel-Cumulus 27 비교 검색", url: "https://www.youtube.com/results?search_query=gel-cumulus+28+vs+gel-cumulus+27" },
    ],
  },
  {
    id: "asics-dynablast-6",
    brand: "Asics",
    model: "Dynablast 6",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 120, // 「정가 칸 $120.00 · 판매가 $99.95 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — Dynablast 6", url: "https://www.musinsa.com/search/goods?keyword=Asics%20Dynablast%206", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Asics%20Dynablast%206", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Dynablast%206", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Dynablast%206", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「ASICS Dynablast 6 Men's Shoes Blue/Cherry Tomato」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_Dynablast_6/descpage-AS6DYM1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 275g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 8mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Dynablast 6 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+dynablast+6+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+dynablast+6+리뷰" },
      { label: "Dynablast 6 vs Dynablast 5 비교 검색", url: "https://www.youtube.com/results?search_query=dynablast+6+vs+dynablast+5" },
    ],
  },
  {
    id: "asics-gt-1000-15",
    brand: "Asics",
    model: "GT-1000 15",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 115, // 「정가 칸 $115.00 · 판매가 $99.95 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — GT-1000 15", url: "https://www.musinsa.com/search/goods?keyword=Asics%20GT-1000%2015", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Asics%20GT-1000%2015", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20GT-1000%2015", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20GT-1000%2015", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「ASICS GT 1000 15 Men's Shoes Black/Illuminate Yellow」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_GT_1000_15/descpage-AG15M0.html",
    stability: "stability", // 「Stable」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 269g(270mm 사이즈), 밑창 36mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "GT-1000 15 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-1000+15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-1000+15+리뷰" },
      { label: "GT-1000 15 vs GT-1000 14 비교 검색", url: "https://www.youtube.com/results?search_query=gt-1000+15+vs+gt-1000+14" },
    ],
  },
  {
    id: "adidas-terrex-agravic-speed-ultra-2",
    brand: "Adidas",
    model: "Terrex Agravic Speed Ultra 2",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceCheckedAt: "2026-12-16",
    priceKrw: 289000, // 아디다스 국내 공식몰 「정상가 289,000 원」 · JR9100 · 세일가 231,200원 · 품절 — https://www.adidas.co.kr/테렉스-아그라빅-스피드-울트라-2-트레일러닝화/JR9100.html
    priceUsd: 225, // 「정가 칸 $225.00 · 판매가 $149.88 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — Terrex Agravic Speed Ultra 2", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Terrex%20Agravic%20Speed%20Ultra%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Terrex%20Agravic%20Speed%20Ultra%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Terrex%20Agravic%20Speed%20Ultra%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Terrex%20Agravic%20Speed%20Ultra%202", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/adidas_Terrex_Agravic_Speed_Ultra_2/descpage-ADAGSM2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Smooth Trails & Fireroads」 · Best Use 「Super Trail | Race Ultra」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Super Trail | Race Ultra」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 269g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Terrex Agravic Speed Ultra 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+terrex+agravic+speed+ultra+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+terrex+agravic+speed+ultra+2+리뷰" },
    ],
  },
  {
    id: "new-balance-fresh-foam-x-hierro-v9",
    brand: "New Balance",
    model: "Fresh Foam X Hierro v9",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceCheckedAt: "2026-12-16",
    priceKrw: 189000, // KREAM 상품 「New Balance Fresh Foam X Hierro v9 Black Cement Black」 · 모델번호 MTHIERZ9 · 「발매가 189,000원」 · 거래 430건 (뉴발란스 본 사이트는 「판매 준비중」) — https://kream.co.kr/products/451460
    priceSource: "KREAM",
    priceUsd: 159.99, // 「정가 칸 $159.99 · 판매가 $119.88 할인 중(판매가는 쓰지 않음)」
    buyLinks: [
      { label: "무신사 — Fresh Foam X Hierro v9", url: "https://www.musinsa.com/search/goods?keyword=New%20Balance%20Fresh%20Foam%20X%20Hierro%20v9", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=New%20Balance%20Fresh%20Foam%20X%20Hierro%20v9", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%20Hierro%20v9", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%20Hierro%20v9", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/New_Balance_Fresh_Foam_X_Hierro_v9/descpage-NBH9IM9.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Smooth Trails & Fireroads + Rocky & Technical Trails」 · Best Use 「Max Cushion Trail」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Max Cushion Trail」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 306g(270mm 사이즈), 밑창 42mm, 앞뒤 굽 차이 4mm예요. 무게는 무거운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Fresh Foam X Hierro v9 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+hierro+v9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+hierro+v9+리뷰" },
    ],
  },
  {
    id: "hoka-speedgoat-7",
    brand: "Hoka",
    model: "Speedgoat 7",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D", "2E"], // 「Men's D, Men's 2E」
    priceCheckedAt: "2026-12-16",
    priceKrw: 219000, // 무신사 「(남성) 스피드고트 7 - 블랙:아우터 오르빗 / 1171928-BCKT」 정상가 219,000원 · 할인가 175,200원 — https://www.musinsa.com/products/6477848
    priceSourceUrl: "https://www.musinsa.com/products/6477848",
    priceSource: "무신사",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 164.95, // 「Price: $164.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Speedgoat 7", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Speedgoat%207", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Speedgoat%207", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Speedgoat%207", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Speedgoat%207", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Speedgoat_7/descpage-HSG7M01.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Smooth Trails & Fireroads + Rocky & Technical Trails」 · Best Use 「Max Cushion Trail」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Max Cushion Trail」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 272g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 5mm예요. 앞뒤 굽 차이는 낮은 편이에요. 발볼이 넓은 2E 모델도 있어요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Speedgoat 7 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+speedgoat+7+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+speedgoat+7+리뷰" },
    ],
  },
  {
    id: "hoka-tecton-x-4",
    brand: "Hoka",
    model: "Tecton X 4",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceCheckedAt: "2026-12-16",
    priceKrw: 367300, // KREAM 상품 「호카 텍톤 X 4 프로스트 네온 탠저린」 · 모델번호 1176632-FNTN · 「발매가 $275 (약 367,300원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/1050277
    priceSourceUrl: "https://kream.co.kr/products/1050277",
    priceSource: "KREAM",
    priceConvertedFromUsd: 275,
    priceUsd: 274.95, // 「Price: $274.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Tecton X 4", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Tecton%20X%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Tecton%20X%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Tecton%20X%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Tecton%20X%204", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Tecton_X_4/descpage-HTEX4M2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Rocky & Technical Trails」 · Best Use 「Super Trail | Race Ultra」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Super Trail | Race Ultra」
    hasCarbon: true, // 「The HOKA Tecton X 4 is a premium carbon-plated trail racing shoe with lightweight, responsive foam to tackle ultramarathons, set records, and chase PRs on technical terrain.」
    blurb: "카본 플레이트가 든 트레일 신발이에요. 무게 261g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 5mm예요. 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Tecton X 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+tecton+x+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+tecton+x+4+리뷰" },
    ],
  },
  {
    id: "hoka-mafate-5",
    brand: "Hoka",
    model: "Mafate 5",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    // 2026-12-23 KREAM 「마파테 5 시멘트 블랙」 · 모델번호 1168722-CMNTB · 발매가 259,000원. 무신사 정상가(12-16, products/6477847)도 같은 값
    priceKrw: 259000,
    priceCheckedAt: "2026-12-23",
    priceSource: "KREAM",
    priceSourceUrl: "https://kream.co.kr/products/763738",
    priceUsd: 184.95, // 「Price: $184.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Mafate 5", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Mafate%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Mafate%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mafate%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mafate%205", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/HOKA_Mafate_5/descpage-H5MFM02.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Smooth Trails & Fireroads」 · Best Use 「Max Cushion Trail」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Max Cushion Trail」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 315g(270mm 사이즈), 밑창 44mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Mafate 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mafate+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mafate+5+리뷰" },
    ],
  },
  {
    id: "brooks-cascadia-20",
    brand: "Brooks",
    model: "Cascadia 20",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 159.95, // 「Price: $159.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — Cascadia 20", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Cascadia%2020", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Cascadia%2020", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Cascadia%2020", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Cascadia%2020", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Cascadia_20/descpage-B20CAM5.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Rocky & Technical Trails」 · Best Use 「Daily Trainer Trail」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Daily Trainer Trail」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 298g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 6mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cascadia 20 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+cascadia+20+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+cascadia+20+리뷰" },
    ],
  },
  {
    id: "asics-trabuco-15",
    brand: "Asics",
    model: "Trabuco 15",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 149.95, // 「Price: $149.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 아식스 트라부코 15", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%ED%8A%B8%EB%9D%BC%EB%B6%80%EC%BD%94%2015", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%ED%8A%B8%EB%9D%BC%EB%B6%80%EC%BD%94%2015", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Trabuco%2015", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Trabuco%2015", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/ASICS_Trabuco_15/descpage-AT15M0.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Rocky & Technical Trails」 · Best Use 「Daily Trainer Trail」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Daily Trainer Trail」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 281g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 8mm예요. 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Trabuco 15 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+trabuco+15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+트라부코+15+리뷰" },
    ],
  },
  {
    id: "saucony-ride-tr3",
    brand: "Saucony",
    model: "Ride TR3",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 149.95, // 「Price: $149.95」 — 할인 표시 없음
    buyLinks: [
      { label: "무신사 — 써코니 라이드 TR3", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%20TR3", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%20TR3", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Ride%20TR3", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Ride%20TR3", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「… Men's Shoes …」
    sourceUrl: "https://www.runningwarehouse.com/Saucony_Ride_TR3/descpage-SRTR3M3.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    terrain: "trail", // Surface 「Roads & Pavement + Smooth Trails & Fireroads」 · Best Use 「Gravel」
    uses: [], // 도로 용도 칸(일상·장거리·빠른 훈련·대회)에 맞는 Best Use 가 아니다 — 「Gravel」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "트레일 신발이에요. 무게 286g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ride TR3 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+tr3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+라이드+tr3+리뷰" },
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2026-12-15 300켤레 채우기 A — 7종. Running Warehouse 에 스펙 칸이 비어 있던 도로 신발
  //   · 분류(용도·안정성)·판매가·폭·카본: Running Warehouse 상품 페이지(크롬 · 내장 브라우저)
  //   · 무게·밑창 두께·앞뒤 굽 차이: RunRepeat 상품 페이지 「Lab test <모델> Average」 표의 이 신발 칸(specs.json from "runrepeat")
  //   · 할인 중이면 priceUsd 는 정가 칸. priceKrw 비움(국내 정가 미확인). blurb 는 scripts/shoe-blurb.mjs 틀 문장
  // ─────────────────────────────────────────────────────────────
  {
    id: "adidas-adizero-adios-9",
    brand: "Adidas",
    model: "Adizero Adios 9",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 139.95, // 「Price: $139.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 169000, // KREAM 상품 「Adidas Adizero Adios 9 Solar Turbo Core Black」 · 모델번호 KI5699 · 「발매가 169,000원」 — https://kream.co.kr/products/1090444
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Adios 9", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Adios%209", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Adios%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%209", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas adizero Adios 9 Men's Shoes Turbo/Black/Red」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Adios_9/descpage-AD9AAM2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "대회용 중립 신발이에요. 무게 176g(270mm 사이즈), 밑창 25mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Adios 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+9+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-takumi-sen-11",
    brand: "Adidas",
    model: "Adizero Takumi Sen 11",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 184.95, // 「Price: $184.95」 — 할인 표시 없음
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // KREAM 상품 「Adidas Adizero Takumi Sen 11 Solar Turbo Core Black」 · 모델번호 KI5711 · 「발매가 219,000원」 — https://kream.co.kr/products/1077950
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Takumi Sen 11", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Takumi%20Sen%2011", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Takumi%20Sen%2011", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Takumi%20Sen%2011", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Takumi%20Sen%2011", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「adidas adizero Takumi Sen 11 Men's Shoes Purple/Green」
    sourceUrl: "https://www.runningwarehouse.com/adidas_adizero_Takumi_Sen_11/descpage-A11TSM5.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "대회용 중립 신발이에요. 무게 184g(270mm 사이즈), 밑창 31mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Takumi Sen 11 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+takumi+sen+11+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+takumi+sen+11+리뷰" },
    ],
  },
  {
    id: "brooks-hyperion-elite-5",
    brand: "Brooks",
    model: "Hyperion Elite 5",
    successor: "Hyperion Elite 6", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/Brooks_Hyperion_Elite_6/descpage-B6HYEM1.html
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 페이지에 폭 칸(「Men's Shoe Widths」)이 없다
    priceUsd: 275, // 「정가 칸 $275.00 · 판매가 $179.88 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-16",
    priceKrw: 367300, // KREAM 상품 「Brooks Running Hyperion Elite 5 Luminary Yellow」 · 모델번호 1000491D756 · 「발매가 $275 (약 367,300원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/834183
    priceSource: "KREAM",
    priceConvertedFromUsd: 275,
    buyLinks: [
      { label: "무신사 — Hyperion Elite 5", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Elite%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Elite%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Elite%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Elite%205", isOfficial: false },
    ],
    gender: "unisex", // 페이지 제목 「Brooks Hyperion Elite 5 Unisex Shoes Luminary/Yel/Gray」
    sourceUrl: "https://www.runningwarehouse.com/Brooks_Hyperion_Elite_5/descpage-B5HYEM9.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「A custom-sized SpeedVault+ carbon plate is integrated into each shoe for optimal stiffness and propulsion.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 204g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 11mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Elite 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+5+리뷰" },
    ],
  },
  {
    id: "on-cloudboom-strike",
    brand: "On",
    model: "Cloudboom Strike",
    successor: "Cloudboom Strike 2", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/On_Cloudboom_Strike_2/descpage-OCBS2U2.html
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 280, // 「정가 칸 $280.00 · 판매가 $139.88 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-15",
    priceKrw: 329000, // KREAM 상품 「On Running Cloudboom Strike Juniper Limelight」 · 모델번호 3ME30484834 · 「발매가 329,000원」 — https://kream.co.kr/products/820718
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Cloudboom Strike", url: "https://www.musinsa.com/search/goods?keyword=On%20Cloudboom%20Strike", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=On%20Cloudboom%20Strike", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudboom%20Strike", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudboom%20Strike", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「On Cloudboom Strike Men's Shoes Black/White」
    sourceUrl: "https://www.runningwarehouse.com/On_Cloudboom_Strike/descpage-O1CBSM4.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["racing"], // Best Use 「Race Super Shoes」
    hasCarbon: true, // 「The On Cloudboom Strike is a lightweight carbon-plated super shoe built to help runners achieve peak performance in races from the 5K to full marathon.」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 201g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 3mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloudboom Strike 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudboom+strike+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudboom+strike+리뷰" },
    ],
  },
  {
    id: "on-cloudflow-5",
    brand: "On",
    model: "Cloudflow 5",
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 180, // 「정가 칸 $180.00 · 판매가 $124.96 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // KREAM 상품 「On Running Cloudflow 5 Black」 · 모델번호 3MF10111043 · 「발매가 219,000원」 — https://kream.co.kr/products/560840
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Cloudflow 5", url: "https://www.musinsa.com/search/goods?keyword=On%20Cloudflow%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=On%20Cloudflow%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudflow%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudflow%205", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「On Cloudflow 5 Men's Shoes Alloy/Rock」
    sourceUrl: "https://www.runningwarehouse.com/On_Cloudflow_5/descpage-ON5CFM2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 271g(270mm 사이즈), 밑창 33mm, 앞뒤 굽 차이 4mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloudflow 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudflow+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudflow+5+리뷰" },
    ],
  },
  {
    id: "puma-magmax-nitro",
    brand: "Puma",
    model: "MagMax NITRO",
    successor: "MagMax NITRO 2", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/PUMA_MagMax_Nitro_2/descpage-PMMN1MG.html
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 180, // 「정가 칸 $180.00 · 판매가 $99.88 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-15",
    priceKrw: 239000, // KREAM 상품 「Puma Magmax Nitro Black Galactic Gray」 · 모델번호 310088-10 · 「발매가 239,000원」 — https://kream.co.kr/products/495399
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 푸마 맥맥스 나이트로", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%A7%A5%EB%A7%A5%EC%8A%A4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%A7%A5%EB%A7%A5%EC%8A%A4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20MagMax%20NITRO", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20MagMax%20NITRO", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「PUMA MagMax Nitro Men's Shoes Speed Blue/Mint Melt」
    sourceUrl: "https://www.runningwarehouse.com/PUMA_MagMax_Nitro/descpage-PMMN1M2.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["daily"], // Best Use 「Daily Trainers」
    // hasCarbon 비움 — 상품 설명에 carbon · plate 가 함께 든 문장 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 291g(270mm 사이즈), 밑창 43mm, 앞뒤 굽 차이 10mm예요. 무게는 무거운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "MagMax NITRO 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+magmax+nitro+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+맥맥스+나이트로+리뷰" },
    ],
  },
  {
    id: "puma-deviate-nitro-3",
    brand: "Puma",
    model: "Deviate NITRO 3",
    successor: "Deviate NITRO 4", // 2026-12-15 판매 확인 — https://www.runningwarehouse.com/PUMA_Deviate_Nitro_4/descpage-PU4DNMA.html
    imageUrl: "",
    colorways: [],
    widthOptions: ["D"], // 「Men's D」
    priceUsd: 160, // 「정가 칸 $160.00 · 판매가 $84.88 할인 중(판매가는 쓰지 않음)」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // KREAM 상품 「Puma Deviate Nitro 3 White Feather Gray」 · 모델번호 309707-10 · 「발매가 209,000원」 — https://kream.co.kr/products/313771
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 푸마 디비에이트 나이트로 3", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Deviate%20NITRO%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Deviate%20NITRO%203", isOfficial: false },
    ],
    gender: "male", // 페이지 제목 「PUMA Deviate Nitro 3 Men's Shoes Gray Echo/Speed Blue」
    sourceUrl: "https://www.runningwarehouse.com/PUMA_Deviate_Nitro_3/descpage-PUDN3M1.html",
    stability: "neutral", // 「Neutral」 화면에서 읽음 · 2026-12-15 (Support 줄의 class pill active 칸)
    uses: ["tempo"], // Best Use 「Performance Trainers」
    hasCarbon: true, // 「The PUMA Deviate Nitro 3 is a neutral carbon-plated running shoe designed with utmost versatility for uptempo runs and long training sessions.」
    blurb: "빠른 훈련용 카본 플레이트가 든 중립 신발이에요. 무게 268g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 10mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Deviate NITRO 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+deviate+nitro+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+디비에이트+나이트로+3+리뷰" },
    ],
  },
  // ── 2026-12-15 300켤레 채우기 B — 같은 계열 물려받기. 용도·안정성은 사이트의 다음 세대 값, 무게·굽·드롭은 RunRepeat 실측
  {
    id: "hoka-clifton-9",
    brand: "Hoka",
    model: "Clifton 9",
    successor: "Clifton 10", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39553/hoka-clifton-9-21236508-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 145, // RunRepeat Specs 「Price $145」
    priceCheckedAt: "2026-12-16",
    priceKrw: 193600, // KREAM 상품 「Hoka Clifton 9 Black」 · 모델번호 1127895-BBLC · 「발매가 $145 (약 193,600원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/192555
    priceSource: "KREAM",
    priceConvertedFromUsd: 145,
    buyLinks: [
      { label: "무신사 — 호카 클리프톤 9", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%209", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%ED%81%B4%EB%A6%AC%ED%94%84%ED%86%A4%209", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Clifton%209", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Clifton%209", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Clifton 9」
    sourceUrl: "https://runrepeat.com/hoka-clifton-9",
    stability: "neutral", // 같은 계열 hoka-clifton-10 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 hoka-clifton-10 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 249g(270mm 사이즈), 밑창 33mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Clifton 9 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+clifton+9+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+클리프톤+9+리뷰" },
    ],
  },
  {
    id: "hoka-bondi-8",
    brand: "Hoka",
    model: "Bondi 8",
    successor: "Bondi 9", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38861/hoka-bondi-8-21232045-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 165, // RunRepeat Specs 「Price $165」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // KREAM 상품 「Hoka Bondi 8 White - Regular」 · 모델번호 1123202-WWH · 「발매가 199,000원」 — https://kream.co.kr/products/128016
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 호카 본디 8", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%B3%B8%EB%94%94%208", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%B3%B8%EB%94%94%208", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Bondi%208", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Bondi%208", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Bondi 8」
    sourceUrl: "https://runrepeat.com/hoka-bondi-8",
    stability: "neutral", // 같은 계열 hoka-bondi-9 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 hoka-bondi-9 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 311g(270mm 사이즈), 밑창 36mm, 앞뒤 굽 차이 6mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Bondi 8 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+bondi+8+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+본디+8+리뷰" },
    ],
  },
  {
    id: "hoka-mach-5",
    brand: "Hoka",
    model: "Mach 5",
    successor: "Mach 6", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38676/hoka-mach-5-21236514-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-16",
    priceKrw: 186900, // KREAM 상품 「Hoka Mach 5 White Scuba Blue」 · 모델번호 1127893-WSBB · 「발매가 $140 (약 186,900원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/105185
    priceSource: "KREAM",
    priceConvertedFromUsd: 140,
    buyLinks: [
      { label: "무신사 — 호카 마하 5", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mach%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mach%205", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Mach 5」
    sourceUrl: "https://runrepeat.com/hoka-mach-5",
    stability: "neutral", // 같은 계열 hoka-mach-6 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo","daily"], // 같은 계열 hoka-mach-6 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "빠른 훈련·일상 달리기용 중립 신발이에요. 무게 225g(270mm 사이즈), 밑창 31mm, 앞뒤 굽 차이 6mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Mach 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+마하+5+리뷰" },
    ],
  },
  {
    id: "hoka-arahi-7",
    brand: "Hoka",
    model: "Arahi 7",
    successor: "Arahi 8", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40269/hoka-arahi-7-21372292-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 145, // RunRepeat Specs 「Price $145」
    priceCheckedAt: "2026-12-16",
    priceKrw: 193600, // KREAM 상품 「Hoka Arahi 7 Droplet Druzy」 · 모델번호 1147850-DTDR · 「발매가 $145 (약 193,600원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/508205
    priceSource: "KREAM",
    priceConvertedFromUsd: 145,
    buyLinks: [
      { label: "무신사 — 호카 아라히 7", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%207", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EC%95%84%EB%9D%BC%ED%9E%88%207", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Arahi%207", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Arahi%207", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Arahi 7」
    sourceUrl: "https://runrepeat.com/hoka-arahi-7",
    stability: "stability", // 같은 계열 hoka-arahi-8 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily","long"], // 같은 계열 hoka-arahi-8 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 안정화 신발이에요. 무게 266g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 6mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Arahi 7 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+arahi+7+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+아라히+7+리뷰" },
    ],
  },
  {
    id: "hoka-gaviota-5",
    brand: "Hoka",
    model: "Gaviota 5",
    successor: "Gaviota 6", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40134/hoka-gaviota-5-21208099-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 175, // RunRepeat Specs 「Price $175」
    buyLinks: [
      { label: "무신사 — Gaviota 5", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Gaviota%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Gaviota%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Gaviota%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Gaviota%205", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Gaviota 5」
    sourceUrl: "https://runrepeat.com/hoka-gaviota-5",
    stability: "stability", // 같은 계열 hoka-gaviota-6 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 hoka-gaviota-6 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 299g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 2mm예요. 무게는 무거운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gaviota 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+gaviota+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+gaviota+5+리뷰" },
    ],
  },
  {
    id: "hoka-mach-x-2",
    brand: "Hoka",
    model: "Mach X 2",
    successor: "Mach X 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40482/hoka-mach-x-2-22479054-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 190, // RunRepeat Specs 「Price $190」
    priceCheckedAt: "2026-12-16",
    priceKrw: 253700, // KREAM 상품 「Hoka Mach X 2 Black Stardust」 · 모델번호 1169610-BKSTR · 「발매가 $190 (약 253,700원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/524212
    priceSource: "KREAM",
    priceConvertedFromUsd: 190,
    buyLinks: [
      { label: "무신사 — 호카 마하 X 2", url: "https://www.musinsa.com/search/goods?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%20X%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%98%B8%EC%B9%B4%20%EB%A7%88%ED%95%98%20X%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Mach%20X%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Mach%20X%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Mach X 2」
    sourceUrl: "https://runrepeat.com/hoka-mach-x-2",
    stability: "neutral", // 같은 계열 hoka-mach-x-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo"], // 같은 계열 hoka-mach-x-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 247g(270mm 사이즈), 밑창 45mm, 앞뒤 굽 차이 11mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Mach X 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+mach+x+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=호카+마하+x+2+리뷰" },
    ],
  },
  {
    id: "hoka-skyward-x",
    brand: "Hoka",
    model: "Skyward X",
    successor: "Skyward X 2", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40360/hoka-skyward-x-21803214-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 225, // RunRepeat Specs 「Price $225」
    priceCheckedAt: "2026-12-15",
    priceKrw: 279000, // KREAM 상품 「Hoka Skyward X Clear Sea Alpine Blue」 · 모델번호 1147911-CSLP · 「발매가 279,000원」 — https://kream.co.kr/products/551801
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Skyward X", url: "https://www.musinsa.com/search/goods?keyword=Hoka%20Skyward%20X", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Hoka%20Skyward%20X", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Hoka%20Skyward%20X", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Hoka%20Skyward%20X", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「HOKA Skyward X」
    sourceUrl: "https://runrepeat.com/hoka-skyward-x",
    stability: "neutral", // 같은 계열 hoka-skyward-x-2 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo"], // 같은 계열 hoka-skyward-x-2 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "빠른 훈련용 카본 플레이트가 든 중립 신발이에요. 무게 315g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 9mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Skyward X 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+skyward+x+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=hoka+skyward+x+리뷰" },
    ],
  },
  {
    id: "asics-gel-nimbus-26",
    brand: "Asics",
    model: "Gel-Nimbus 26",
    successor: "Gel-Nimbus 27", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // 아식스 공식몰 상품 페이지 「189,000원 스타일 # 1011B794.301」(할인 표시 없음) — https://www.asics.co.kr/p/AKR_112430206-301
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 아식스 젤님버스 26", url: "https://www.asics.co.kr/goods/search?search_text=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2026", isOfficial: true },
      { label: "무신사 — 아식스 젤님버스 26", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2026", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Nimbus%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Nimbus%2026", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Gel Nimbus 26」
    sourceUrl: "https://runrepeat.com/asics-gel-nimbus-26",
    stability: "neutral", // 같은 계열 asics-gel-nimbus-27 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 asics-gel-nimbus-27 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 303g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Nimbus 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-nimbus+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤님버스+26+리뷰" },
    ],
  },
  {
    id: "asics-gel-kayano-31",
    brand: "Asics",
    model: "Gel-Kayano 31",
    successor: "Gel-Kayano 32", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 165, // RunRepeat Specs 「Price $165」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // 아식스 공식몰 상품 페이지 「189,000원 151,200원 20%」— 정상가 칸(할인가는 쓰지 않음) — https://www.asics.co.kr/p/AKR_112510101-102
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 아식스 젤카야노 31", url: "https://www.asics.co.kr/goods/search?search_text=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EC%B9%B4%EC%95%BC%EB%85%B8%2031", isOfficial: true },
      { label: "무신사 — 아식스 젤카야노 31", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EC%B9%B4%EC%95%BC%EB%85%B8%2031", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EC%B9%B4%EC%95%BC%EB%85%B8%2031", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Kayano%2031", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Kayano%2031", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Gel Kayano 31」
    sourceUrl: "https://runrepeat.com/asics-gel-kayano-31",
    stability: "stability", // 같은 계열 asics-gel-kayano-32 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 asics-gel-kayano-32 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 295g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 12mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Kayano 31 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-kayano+31+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤카야노+31+리뷰" },
    ],
  },
  {
    id: "asics-magic-speed-4",
    brand: "Asics",
    model: "Magic Speed 4",
    successor: "Magic Speed 5", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 170, // RunRepeat Specs 「Price $170」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // 아식스 공식몰 상품 페이지 「199,000원 159,200원 20%」— 정상가 칸(할인가는 쓰지 않음) — https://www.asics.co.kr/p/AKR_112511102-751
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 아식스 매직스피드 4", url: "https://www.asics.co.kr/goods/search?search_text=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A7%A4%EC%A7%81%EC%8A%A4%ED%94%BC%EB%93%9C%204", isOfficial: true },
      { label: "무신사 — 아식스 매직스피드 4", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A7%A4%EC%A7%81%EC%8A%A4%ED%94%BC%EB%93%9C%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%A7%A4%EC%A7%81%EC%8A%A4%ED%94%BC%EB%93%9C%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Magic%20Speed%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Magic%20Speed%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Magic Speed 4」
    sourceUrl: "https://runrepeat.com/asics-magic-speed-4",
    stability: "neutral", // 같은 계열 asics-magic-speed-5 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo","racing"], // 같은 계열 asics-magic-speed-5 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "빠른 훈련·대회용 카본 플레이트가 든 중립 신발이에요. 무게 237g(270mm 사이즈), 밑창 43mm, 앞뒤 굽 차이 10mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Magic Speed 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+magic+speed+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+매직스피드+4+리뷰" },
    ],
  },
  {
    id: "asics-sonicblast",
    brand: "Asics",
    model: "Sonicblast",
    successor: "소닉블라스트 2", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 180, // RunRepeat Specs 「Price $180」
    priceCheckedAt: "2026-12-15",
    priceKrw: 229000, // 아식스 공식몰 상품 페이지 「229,000원 스타일 # 1011C083.100」(할인 표시 없음) — https://www.asics.co.kr/p/AKR_112530237-100
    krAvailability: "kr_official",
    buyLinks: [
      { label: "아식스 공식몰 — 아식스 소닉블라스트", url: "https://www.asics.co.kr/goods/search?search_text=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%86%8C%EB%8B%89%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8", isOfficial: true },
      { label: "무신사 — 아식스 소닉블라스트", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%86%8C%EB%8B%89%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%86%8C%EB%8B%89%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Sonicblast", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Sonicblast", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Sonicblast」
    sourceUrl: "https://runrepeat.com/asics-sonicblast",
    stability: "neutral", // 같은 계열 asics-22447 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","tempo"], // 같은 계열 asics-22447 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·빠른 훈련용 중립 신발이에요. 무게 255g(270mm 사이즈), 밑창 45mm, 앞뒤 굽 차이 9mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Sonicblast 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+sonicblast+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+소닉블라스트+리뷰" },
    ],
  },
  {
    id: "asics-novablast-4",
    brand: "Asics",
    model: "Novablast 4",
    successor: "Novablast 5", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40234/asics-novablast-4-2-21237238-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「아식스 노바블라스트 4 블랙 그래파이트 그레이」 · 모델번호 1011B693-002 · 「발매가 159,000원」 — https://kream.co.kr/products/289973
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 아식스 노바블라스트 4", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Novablast%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Novablast%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Novablast 4」
    sourceUrl: "https://runrepeat.com/asics-novablast-4",
    stability: "neutral", // 같은 계열 asics-novablast-5 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long","tempo"], // 같은 계열 asics-novablast-5 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리·빠른 훈련용 중립 신발이에요. 무게 259g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 9mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Novablast 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+novablast+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+노바블라스트+4+리뷰" },
    ],
  },
  {
    id: "asics-gt-2000-13",
    brand: "Asics",
    model: "GT-2000 13",
    successor: "GT-2000 14", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40483/asics-gt-2000-13-22057396-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 186900, // KREAM 상품 「Asics GT-2000 13 Piedmont Grey Black」 · 모델번호 1011B861-020 · 「발매가 $140 (약 186,900원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/376317
    priceSource: "KREAM",
    priceConvertedFromUsd: 140,
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    buyLinks: [
      { label: "무신사 — GT-2000 13", url: "https://www.musinsa.com/search/goods?keyword=Asics%20GT-2000%2013", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Asics%20GT-2000%2013", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20GT-2000%2013", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20GT-2000%2013", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS GT 2000 13」
    sourceUrl: "https://runrepeat.com/asics-gt-2000-13",
    stability: "stability", // 같은 계열 asics-gt-2000-14 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 asics-gt-2000-14 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 264g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 9mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "GT-2000 13 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-2000+13+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-2000+13+리뷰" },
    ],
  },
  {
    id: "asics-gel-cumulus-26",
    brand: "Asics",
    model: "Gel-Cumulus 26",
    successor: "Gel-Cumulus 27", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40309/asics-gel-cumulus-26-21471996-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    buyLinks: [
      { label: "무신사 — 아식스 젤큐뮬러스 26", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%ED%81%90%EB%AE%AC%EB%9F%AC%EC%8A%A4%2026", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%ED%81%90%EB%AE%AC%EB%9F%AC%EC%8A%A4%2026", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Cumulus%2026", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Cumulus%2026", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Gel Cumulus 26」
    sourceUrl: "https://runrepeat.com/asics-gel-cumulus-26",
    stability: "neutral", // 같은 계열 asics-gel-cumulus-27 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 asics-gel-cumulus-27 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 259g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Cumulus 26 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-cumulus+26+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤큐뮬러스+26+리뷰" },
    ],
  },
  {
    id: "asics-superblast",
    brand: "Asics",
    model: "Superblast",
    successor: "Superblast 2", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39357/asics-superblast-21166034-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 267100, // KREAM 상품 「Asics Superblast Diva Pink Aquamarine」 · 모델번호 1013A127-700 · 「발매가 $200 (약 267,100원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/140175
    priceSource: "KREAM",
    priceConvertedFromUsd: 200,
    priceUsd: 200, // RunRepeat Specs 「Price $200」
    buyLinks: [
      { label: "무신사 — 아식스 슈퍼블라스트", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Superblast", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Superblast", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Superblast」
    sourceUrl: "https://runrepeat.com/asics-superblast",
    stability: "neutral", // 같은 계열 asics-superblast-2 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long","racing"], // 같은 계열 asics-superblast-2 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리·대회용 중립 신발이에요. 무게 244g(270mm 사이즈), 밑창 43mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Superblast 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+superblast+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+슈퍼블라스트+리뷰" },
    ],
  },
  {
    id: "asics-dynablast-5",
    brand: "Asics",
    model: "Dynablast 5",
    successor: "Dynablast 6", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40629/asics-dynablast-5-23377130-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 120, // RunRepeat Specs 「Price $120」
    priceCheckedAt: "2026-12-16",
    priceKrw: 160200, // KREAM 상품 「Asics Dynablast 5 Blue Fade White」 · 모델번호 1011B983-401 · 「발매가 $120 (약 160,200원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/602773
    priceSource: "KREAM",
    priceConvertedFromUsd: 120,
    buyLinks: [
      { label: "무신사 — Dynablast 5", url: "https://www.musinsa.com/search/goods?keyword=Asics%20Dynablast%205", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Asics%20Dynablast%205", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Dynablast%205", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Dynablast%205", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Dynablast 5」
    sourceUrl: "https://runrepeat.com/asics-dynablast-5",
    stability: "neutral", // 같은 계열 asics-dynablast-6 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 asics-dynablast-6 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 264g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Dynablast 5 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+dynablast+5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+dynablast+5+리뷰" },
    ],
  },
  {
    id: "asics-gt-1000-14",
    brand: "Asics",
    model: "GT-1000 14",
    successor: "GT-1000 15", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40866/asics-gt-1000-14-23324300-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 112000, // KREAM 상품 「Asics GT-1000 14 Black」 · 모델번호 1011C077-003 · 즉시구매가 112,000원(발매가 칸 없음 · 거래 2건) — https://kream.co.kr/products/977373
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 110, // RunRepeat Specs 「Price $110」
    buyLinks: [
      { label: "무신사 — GT-1000 14", url: "https://www.musinsa.com/search/goods?keyword=Asics%20GT-1000%2014", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Asics%20GT-1000%2014", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20GT-1000%2014", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20GT-1000%2014", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS GT 1000 14」
    sourceUrl: "https://runrepeat.com/asics-gt-1000-14",
    stability: "stability", // 같은 계열 asics-gt-1000-15 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 asics-gt-1000-15 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 272g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 10mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "GT-1000 14 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-1000+14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gt-1000+14+리뷰" },
    ],
  },
  {
    id: "asics-gel-kayano-30",
    brand: "Asics",
    model: "Gel-Kayano 30",
    successor: "Gel-Kayano 31", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40013/asics-gel-kayano-30-21161600-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Asics Gel-Kayano 30 Deep Ocean White」 · 모델번호 1011B548-402 · 「발매가 189,000원」 — https://kream.co.kr/products/268907
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 아식스 젤카야노 30", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EC%B9%B4%EC%95%BC%EB%85%B8%2030", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EC%B9%B4%EC%95%BC%EB%85%B8%2030", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Kayano%2030", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Kayano%2030", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Gel Kayano 30」
    sourceUrl: "https://runrepeat.com/asics-gel-kayano-30",
    stability: "stability", // 같은 계열 asics-gel-kayano-32 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 asics-gel-kayano-32 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 303g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 12mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Kayano 30 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-kayano+30+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤카야노+30+리뷰" },
    ],
  },
  {
    id: "asics-gel-nimbus-25",
    brand: "Asics",
    model: "Gel-Nimbus 25",
    successor: "Gel-Nimbus 26", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39530/asics-gel-nimbus-25-21232027-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 167000, // KREAM 상품 「Asics Gel-Nimbus 25 White Illusion Blue」 · 모델번호 1011B547-104 · 즉시구매가 167,000원(발매가 칸 없음 · 거래 21건) — https://kream.co.kr/products/203310
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    buyLinks: [
      { label: "무신사 — 아식스 젤님버스 25", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2025", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EC%A0%A4%EB%8B%98%EB%B2%84%EC%8A%A4%2025", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Gel-Nimbus%2025", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Gel-Nimbus%2025", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Gel Nimbus 25」
    sourceUrl: "https://runrepeat.com/asics-gel-nimbus-25",
    stability: "neutral", // 같은 계열 asics-gel-nimbus-27 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 asics-gel-nimbus-27 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 289g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Gel-Nimbus 25 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+gel-nimbus+25+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+젤님버스+25+리뷰" },
    ],
  },
  {
    id: "asics-novablast-3",
    brand: "Asics",
    model: "Novablast 3",
    successor: "Novablast 4", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38705/asics-novablast-3-21232021-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 149000, // KREAM 상품 「Asics Novablast 3 Ocean Haze Black」 · 모델번호 1011B458-404 · 「발매가 149,000원」 — https://kream.co.kr/products/213705
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 아식스 노바블라스트 3", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EC%8B%9D%EC%8A%A4%20%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B8%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Asics%20Novablast%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Asics%20Novablast%203", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「ASICS Novablast 3」
    sourceUrl: "https://runrepeat.com/asics-novablast-3",
    stability: "neutral", // 같은 계열 asics-novablast-5 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long","tempo"], // 같은 계열 asics-novablast-5 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리·빠른 훈련용 중립 신발이에요. 무게 242g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Novablast 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=asics+novablast+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아식스+노바블라스트+3+리뷰" },
    ],
  },
  {
    id: "nike-pegasus-41",
    brand: "Nike",
    model: "Pegasus 41",
    successor: "Pegasus 42", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40390/nike-pegasus-41-21635997-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「나이키 에어 줌 페가수스 41 블랙 앤트러사이트」 · 모델번호 FD2722-002 · 「발매가 159,000원」 — https://kream.co.kr/products/335638
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 나이키 페가수스 41", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2041", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2041", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%2041", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%2041", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Nike Pegasus 41」
    sourceUrl: "https://runrepeat.com/nike-pegasus-41",
    stability: "neutral", // 같은 계열 nike-pegasus-42 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 nike-pegasus-42 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 281g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 11mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Pegasus 41 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+41+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+41+리뷰" },
    ],
  },
  {
    id: "nike-vomero-17",
    brand: "Nike",
    model: "Vomero 17",
    successor: "Vomero 18", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39687/nike-vomero-17-21212199-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Nike Vomero 17 White Pure Platinum」 · 모델번호 FB1309-104 · 「발매가 189,000원」 — https://kream.co.kr/products/387734
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 나이키 보메로 17", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%2017", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EB%B3%B4%EB%A9%94%EB%A1%9C%2017", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Vomero%2017", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Vomero%2017", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Nike Vomero 17」
    sourceUrl: "https://runrepeat.com/nike-vomero-17",
    stability: "neutral", // 같은 계열 nike-vomero-18 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 nike-vomero-18 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 282g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Vomero 17 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+vomero+17+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+보메로+17+리뷰" },
    ],
  },
  {
    id: "nike-structure-25",
    brand: "Nike",
    model: "Structure 25",
    successor: "Structure 26", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40189/nike-structure-25-primary-21282143-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 149000, // KREAM 상품 「Nike Structure 25 Black Iron Grey」 · 모델번호 DJ7883-002 · 「발매가 149,000원」 — https://kream.co.kr/products/187885
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 나이키 스트럭처 25", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%2025", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%8A%A4%ED%8A%B8%EB%9F%AD%EC%B2%98%2025", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Structure%2025", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Structure%2025", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Nike Structure 25」
    sourceUrl: "https://runrepeat.com/nike-structure-25",
    stability: "stability", // 같은 계열 nike-structure-26 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 nike-structure-26 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 302g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 12mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Structure 25 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+structure+25+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+스트럭처+25+리뷰" },
    ],
  },
  {
    id: "nike-winflo-11",
    brand: "Nike",
    model: "Winflo 11",
    successor: "Winflo 12", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40344/nike-winflo-11-21643961-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 105, // RunRepeat Specs 「Price $105」
    priceCheckedAt: "2026-12-15",
    priceKrw: 119000, // KREAM 상품 「Nike Winflo 11 Black Anthracite」 · 모델번호 FJ9509-002 · 「발매가 119,000원」 — https://kream.co.kr/products/385655
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 나이키 윈플로 11", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%9C%88%ED%94%8C%EB%A1%9C%2011", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%EC%9C%88%ED%94%8C%EB%A1%9C%2011", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Winflo%2011", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Winflo%2011", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Nike Winflo 11」
    sourceUrl: "https://runrepeat.com/nike-winflo-11",
    stability: "neutral", // 같은 계열 nike-winflo-12 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 nike-winflo-12 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 295g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 12mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Winflo 11 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+winflo+11+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+윈플로+11+리뷰" },
    ],
  },
  {
    id: "nike-pegasus-40",
    brand: "Nike",
    model: "Pegasus 40",
    successor: "Pegasus 41", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39801/nike-pegasus-40-21212260-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 130, // RunRepeat Specs 「Price $130」
    priceCheckedAt: "2026-12-15",
    priceKrw: 149000, // KREAM 상품 「Nike Air Zoom Pegasus 40 Black Iron Grey」 · 모델번호 DV3853-001 · 「발매가 149,000원」 — https://kream.co.kr/products/126545
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 나이키 페가수스 40", url: "https://www.musinsa.com/search/goods?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2040", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%82%98%EC%9D%B4%ED%82%A4%20%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4%2040", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Nike%20Pegasus%2040", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Nike%20Pegasus%2040", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Nike Pegasus 40」
    sourceUrl: "https://runrepeat.com/nike-pegasus-40",
    stability: "neutral", // 같은 계열 nike-pegasus-42 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 nike-pegasus-42 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 275g(270mm 사이즈), 밑창 30mm, 앞뒤 굽 차이 10mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Pegasus 40 리뷰 검색", url: "https://www.youtube.com/results?search_query=nike+pegasus+40+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=나이키+페가수스+40+리뷰" },
    ],
  },
  {
    id: "on-cloudrunner-2",
    brand: "On",
    model: "Cloudrunner 2",
    successor: "Cloudrunner 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/21319/on-cloudrunner-2-21644119-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 150, // RunRepeat Specs 「Price $150」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「On Running Cloudrunner 2 Frost White」 · 모델번호 3ME10140622 · 「발매가 189,000원」 — https://kream.co.kr/products/290947
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 온러닝 클라우드러너 2", url: "https://www.musinsa.com/search/goods?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%9F%AC%EB%84%88%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%98%A8%EB%9F%AC%EB%8B%9D%20%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EB%9F%AC%EB%84%88%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloudrunner%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloudrunner%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「On Cloudrunner 2」
    sourceUrl: "https://runrepeat.com/on-cloudrunner-2",
    stability: "neutral", // 같은 계열 on-cloudrunner-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 on-cloudrunner-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 275g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 9mm예요. 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloudrunner 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloudrunner+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=온러닝+클라우드러너+2+리뷰" },
    ],
  },
  {
    id: "on-cloud-x-4",
    brand: "On",
    model: "Cloud X 4",
    successor: "Cloud X 5", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40475/on-cloud-x-4-lab-test-and-review-22211751-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 150, // RunRepeat Specs 「Price $150」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「On Running Cloud X 4 Ivory Black」 · 모델번호 3ME30040791 · 「발매가 189,000원」 — https://kream.co.kr/products/324046
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Cloud X 4", url: "https://www.musinsa.com/search/goods?keyword=On%20Cloud%20X%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=On%20Cloud%20X%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=On%20Cloud%20X%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=On%20Cloud%20X%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「On Cloud X 4」
    sourceUrl: "https://runrepeat.com/on-cloud-x-4",
    stability: "neutral", // 같은 계열 on-cloud-x-5 에서 물려받음 (RunRepeat Arch support 「표기 없음」)
    uses: ["daily"], // 같은 계열 on-cloud-x-5 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 268g(270mm 사이즈), 밑창 30mm, 앞뒤 굽 차이 9mm예요. 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Cloud X 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloud+x+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=on+cloud+x+4+리뷰" },
    ],
  },
  {
    id: "new-balance-fresh-foam-x-1080-v14",
    brand: "New Balance",
    model: "Fresh Foam X 1080 v14",
    successor: "Fresh Foam X 1080 v15", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40532/new-balance-fresh-foam-x-1080-v-14-22470928-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 165, // RunRepeat Specs 「Price $165」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // KREAM 상품 「New Balance Fresh Foam X 1080v14 Black Black Metallic - D Standard」 · 모델번호 M1080K14 · 「발매가 199,000원」 — https://kream.co.kr/products/418767
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Fresh Foam X 1080 v14", url: "https://www.musinsa.com/search/goods?keyword=New%20Balance%20Fresh%20Foam%20X%201080%20v14", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=New%20Balance%20Fresh%20Foam%20X%201080%20v14", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%201080%20v14", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%201080%20v14", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「New Balance Fresh Foam X 1080 v14」
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-1080-v14",
    stability: "neutral", // 같은 계열 nb-1080-v15 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 nb-1080-v15 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 285g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 4mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Fresh Foam X 1080 v14 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+1080+v14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+1080+v14+리뷰" },
    ],
  },
  {
    id: "new-balance-fresh-foam-x-860-v14",
    brand: "New Balance",
    model: "Fresh Foam X 860 v14",
    successor: "860 v15", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40383/new-balance-fresh-foam-x-860-v-14-22110006-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 179000, // KREAM 상품 「New Balance Fresh Foam X 860v14 Olivine Silver Metallic - D Standard」 · 모델번호 M860H14 · 「발매가 179,000원」 — https://kream.co.kr/products/480873
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Fresh Foam X 860 v14", url: "https://www.musinsa.com/search/goods?keyword=New%20Balance%20Fresh%20Foam%20X%20860%20v14", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=New%20Balance%20Fresh%20Foam%20X%20860%20v14", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%20860%20v14", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%20860%20v14", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「New Balance Fresh Foam X 860 v14」
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-860-v14",
    stability: "stability", // 같은 계열 nb-860-v15 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 nb-860-v15 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 295g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 9mm예요. 무게는 무거운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Fresh Foam X 860 v14 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+860+v14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+860+v14+리뷰" },
    ],
  },
  {
    id: "new-balance-fresh-foam-x-more-v5",
    brand: "New Balance",
    model: "Fresh Foam X More v5",
    successor: "Fresh Foam X More v6", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40481/new-balance-fresh-foam-x-more-v-5-21889889-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 155, // RunRepeat Specs 「Price $155」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // KREAM 상품 「New Balance Fresh Foam X More v5 Black Cement Sea Salt - D Standard」 · 모델번호 MMORCD5 · 「발매가 209,000원」 — https://kream.co.kr/products/643245
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Fresh Foam X More v5", url: "https://www.musinsa.com/search/goods?keyword=New%20Balance%20Fresh%20Foam%20X%20More%20v5", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=New%20Balance%20Fresh%20Foam%20X%20More%20v5", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=New%20Balance%20Fresh%20Foam%20X%20More%20v5", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=New%20Balance%20Fresh%20Foam%20X%20More%20v5", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「New Balance Fresh Foam X More v5」
    sourceUrl: "https://runrepeat.com/new-balance-fresh-foam-x-more-v5",
    stability: "neutral", // 같은 계열 nb-fresh-foam-x-more-v6 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 nb-fresh-foam-x-more-v6 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 308g(270mm 사이즈), 밑창 42mm, 앞뒤 굽 차이 8mm예요. 무게는 무거운 편이고 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Fresh Foam X More v5 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+more+v5+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=new+balance+fresh+foam+x+more+v5+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-adios-pro-3",
    brand: "Adidas",
    model: "Adizero Adios Pro 3",
    successor: "Adizero Adios Pro 4", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38793/adidas-adizero-adios-pro-3-2-21158464-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 250, // RunRepeat Specs 「Price $250」
    priceCheckedAt: "2026-12-15",
    priceKrw: 279000, // KREAM 상품 「Adidas Adizero Adios Pro 3 Ivory Crystal Sand」 · 모델번호 IG6442 · 「발매가 279,000원」 — https://kream.co.kr/products/268638
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Adios Pro 3", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Adios%20Pro%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Adios%20Pro%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%20Pro%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%20Pro%203", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「adidas Adizero Adios Pro 3」
    sourceUrl: "https://runrepeat.com/adidas-adizero-adios-pro-3",
    stability: "neutral", // 같은 계열 adidas-adizero-adios-pro-4 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 adidas-adizero-adios-pro-4 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 218g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Adios Pro 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+pro+3+리뷰" },
    ],
  },
  {
    id: "adidas-supernova-rise-2",
    brand: "Adidas",
    model: "Supernova Rise 2",
    successor: "Supernova Rise 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40637/adidas-supernova-rise-2-22781441-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「Adidas Supernova Rise 2 Core Black Carbon」 · 모델번호 JS0493 · 「발매가 159,000원」 — https://kream.co.kr/products/557557
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 아디다스 슈퍼노바 라이즈 2", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%EB%9D%BC%EC%9D%B4%EC%A6%88%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%EB%9D%BC%EC%9D%B4%EC%A6%88%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Supernova%20Rise%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Supernova%20Rise%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「adidas Supernova Rise 2」
    sourceUrl: "https://runrepeat.com/adidas-supernova-rise-2",
    stability: "neutral", // 같은 계열 adidas-supernova-rise-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 adidas-supernova-rise-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 257g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 10mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Supernova Rise 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+supernova+rise+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+슈퍼노바+라이즈+2+리뷰" },
    ],
  },
  {
    id: "adidas-supernova-prima-2",
    brand: "Adidas",
    model: "Supernova Prima 2",
    successor: "Supernova Prima 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/41056/adidas-supernova-prima-2-24641026-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-16",
    priceKrw: 213700, // KREAM 상품 「Adidas Supernova Prima 2 Core Black Cloud White」 · 모델번호 JS1887 · 「발매가 $160 (약 213,700원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/1115270
    priceSource: "KREAM",
    priceConvertedFromUsd: 160,
    buyLinks: [
      { label: "무신사 — 아디다스 슈퍼노바 프리마 2", url: "https://www.musinsa.com/search/goods?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%ED%94%84%EB%A6%AC%EB%A7%88%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%95%84%EB%94%94%EB%8B%A4%EC%8A%A4%20%EC%8A%88%ED%8D%BC%EB%85%B8%EB%B0%94%20%ED%94%84%EB%A6%AC%EB%A7%88%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Supernova%20Prima%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Supernova%20Prima%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「adidas Supernova Prima 2」
    sourceUrl: "https://runrepeat.com/adidas-supernova-prima-2",
    stability: "neutral", // 같은 계열 adidas-supernova-prima-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 adidas-supernova-prima-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 264g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Supernova Prima 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+supernova+prima+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=아디다스+슈퍼노바+프리마+2+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-adios-8",
    brand: "Adidas",
    model: "Adizero Adios 8",
    successor: "Adizero Adios 9", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39958/adidas-adizero-adios-8-2-21158463-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 130, // RunRepeat Specs 「Price $130」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「Adidas Adizero Adios 8 Spark Core Black」 · 모델번호 IG5646 · 「발매가 159,000원」 — https://kream.co.kr/products/346379
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Adios 8", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Adios%208", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Adios%208", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Adios%208", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Adios%208", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「adidas Adizero Adios 8」
    sourceUrl: "https://runrepeat.com/adidas-adizero-adios-8",
    stability: "neutral", // 같은 계열 adidas-adizero-adios-9 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 adidas-adizero-adios-9 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "대회용 중립 신발이에요. 무게 210g(270mm 사이즈), 밑창 28mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Adios 8 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+8+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+adios+8+리뷰" },
    ],
  },
  {
    id: "adidas-adizero-takumi-sen-10",
    brand: "Adidas",
    model: "Adizero Takumi Sen 10",
    successor: "Adizero Takumi Sen 11", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40282/adidas-adizero-takumi-sen-10-21639007-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 180, // RunRepeat Specs 「Price $180」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // KREAM 상품 「Adidas Adizero Takumi Sen 10 Cloud White Core Black」 · 모델번호 IH5712 · 「발매가 209,000원」 — https://kream.co.kr/products/428624
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Adizero Takumi Sen 10", url: "https://www.musinsa.com/search/goods?keyword=Adidas%20Adizero%20Takumi%20Sen%2010", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Adidas%20Adizero%20Takumi%20Sen%2010", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Adidas%20Adizero%20Takumi%20Sen%2010", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Adidas%20Adizero%20Takumi%20Sen%2010", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「adidas Adizero Takumi Sen 10」
    sourceUrl: "https://runrepeat.com/adidas-adizero-takumi-sen-10",
    stability: "neutral", // 같은 계열 adidas-adizero-takumi-sen-11 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 adidas-adizero-takumi-sen-11 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "대회용 중립 신발이에요. 무게 200g(270mm 사이즈), 밑창 31mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adizero Takumi Sen 10 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+takumi+sen+10+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=adidas+adizero+takumi+sen+10+리뷰" },
    ],
  },
  {
    id: "saucony-kinvara-15",
    brand: "Saucony",
    model: "Kinvara 15",
    successor: "Kinvara 16", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40428/saucony-kinvara-15-21929783-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 197000, // KREAM 상품 「Saucony Kinvara 15 Blue Red」 · 모델번호 S20967-23 · 즉시구매가 197,000원(발매가 칸 없음 · 거래 1건, 유일한 체결 280 사이즈 159,000원 25/07/25 · 2026-12-16 다시 봄: 같은 값, KREAM 검색 「킨바라 15」 기본판 상품은 이것 하나) — https://kream.co.kr/products/526920
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 120, // RunRepeat Specs 「Price $120」
    buyLinks: [
      { label: "무신사 — 써코니 킨바라 15", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%82%A8%EB%B0%94%EB%9D%BC%2015", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%82%A8%EB%B0%94%EB%9D%BC%2015", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Kinvara%2015", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Kinvara%2015", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Kinvara 15」
    sourceUrl: "https://runrepeat.com/saucony-kinvara-15",
    stability: "neutral", // 같은 계열 saucony-kinvara-16 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","tempo"], // 같은 계열 saucony-kinvara-16 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·빠른 훈련용 중립 신발이에요. 무게 194g(270mm 사이즈), 밑창 28mm, 앞뒤 굽 차이 4mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Kinvara 15 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+kinvara+15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+킨바라+15+리뷰" },
    ],
  },
  {
    id: "saucony-ride-17",
    brand: "Saucony",
    model: "Ride 17",
    successor: "Ride 18", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40236/saucony-ride-17-21258652-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「Saucony Ride 17 White Black」 · 모델번호 S20924-200 · 「발매가 159,000원」 — https://kream.co.kr/products/519181
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 써코니 라이드 17", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%2017", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EB%9D%BC%EC%9D%B4%EB%93%9C%2017", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Ride%2017", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Ride%2017", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Ride 17」
    sourceUrl: "https://runrepeat.com/saucony-ride-17",
    stability: "neutral", // 같은 계열 saucony-ride-18 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 saucony-ride-18 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 288g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 9mm예요. 무게는 무거운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ride 17 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+ride+17+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+라이드+17+리뷰" },
    ],
  },
  {
    id: "saucony-triumph-22",
    brand: "Saucony",
    model: "Triumph 22",
    successor: "Triumph 23", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40254/saucony-triumph-22-21679523-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Saucony Triumph 22 White Citron」 · 모델번호 S20964-135 · 「발매가 189,000원」 — https://kream.co.kr/products/461996
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 써코니 트라이엄프 22", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2022", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2022", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Triumph%2022", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Triumph%2022", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Triumph 22」
    sourceUrl: "https://runrepeat.com/saucony-triumph-22",
    stability: "neutral", // 같은 계열 saucony-triumph-23 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 saucony-triumph-23 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 286g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 10mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Triumph 22 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+triumph+22+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+트라이엄프+22+리뷰" },
    ],
  },
  {
    id: "saucony-guide-17",
    brand: "Saucony",
    model: "Guide 17",
    successor: "Guide 18", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40313/saucony-guide-17-21392314-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-16",
    priceKrw: 186900, // KREAM 상품 「Saucony Guide 17 White Gum」 · 모델번호 S20936-202 · 「발매가 $140 (약 186,900원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/1115000
    priceSource: "KREAM",
    priceConvertedFromUsd: 140,
    buyLinks: [
      { label: "무신사 — 써코니 가이드 17", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EA%B0%80%EC%9D%B4%EB%93%9C%2017", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EA%B0%80%EC%9D%B4%EB%93%9C%2017", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Guide%2017", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Guide%2017", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Guide 17」
    sourceUrl: "https://runrepeat.com/saucony-guide-17",
    stability: "stability", // 같은 계열 saucony-guide-18 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 saucony-guide-18 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 275g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 7mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Guide 17 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+guide+17+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+가이드+17+리뷰" },
    ],
  },
  {
    id: "saucony-endorphin-speed-4",
    brand: "Saucony",
    model: "Endorphin Speed 4",
    successor: "Endorphin Speed 5", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40335/saucony-endorphin-speed-4-21350768-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 170, // RunRepeat Specs 「Price $170」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // KREAM 상품 「Saucony Endorphin Speed 4 Black」 · 모델번호 S20940-100 · 「발매가 209,000원」 — https://kream.co.kr/products/290026
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 써코니 엔돌핀 스피드 4", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%8A%A4%ED%94%BC%EB%93%9C%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%8A%A4%ED%94%BC%EB%93%9C%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Speed%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Speed%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Endorphin Speed 4」
    sourceUrl: "https://runrepeat.com/saucony-endorphin-speed-4",
    stability: "neutral", // 같은 계열 saucony-endorphin-speed-5 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo","racing","daily"], // 같은 계열 saucony-endorphin-speed-5 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "빠른 훈련·대회·일상 달리기용 중립 신발이에요. 무게 237g(270mm 사이즈), 밑창 36mm, 앞뒤 굽 차이 9mm예요. 무게는 가벼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Endorphin Speed 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+speed+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+스피드+4+리뷰" },
    ],
  },
  {
    id: "saucony-endorphin-elite",
    brand: "Saucony",
    model: "Endorphin Elite",
    successor: "Endorphin Elite 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39600/saucony-endorphin-elite-21230515-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 329000, // KREAM 상품 「써코니 엔돌핀 엘리트 슬라임」 · 모델번호 S20768-30 · 「발매가 329,000원」 — https://kream.co.kr/products/197002
    priceSource: "KREAM",
    priceUsd: 275, // RunRepeat Specs 「Price $275」
    buyLinks: [
      { label: "무신사 — 써코니 엔돌핀 엘리트", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%97%98%EB%A6%AC%ED%8A%B8", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%EC%97%94%EB%8F%8C%ED%95%80%20%EC%97%98%EB%A6%AC%ED%8A%B8", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Endorphin%20Elite", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Endorphin%20Elite", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Endorphin Elite」
    sourceUrl: "https://runrepeat.com/saucony-endorphin-elite",
    stability: "neutral", // 같은 계열 saucony-endorphin-elite-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 saucony-endorphin-elite-3 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 203g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 8mm예요. 무게는 가벼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Endorphin Elite 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+endorphin+elite+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+엔돌핀+엘리트+리뷰" },
    ],
  },
  {
    id: "saucony-kinvara-14",
    brand: "Saucony",
    model: "Kinvara 14",
    successor: "Kinvara 15", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39554/saucony-kinvara-14-21237229-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 120, // RunRepeat Specs 「Price $120」
    priceCheckedAt: "2026-12-15",
    priceKrw: 119000, // KREAM 상품 「Saucony Kinvara 14 Triple Black」 · 모델번호 S20823-12 · 「발매가 119,000원」 — https://kream.co.kr/products/196998
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 써코니 킨바라 14", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%82%A8%EB%B0%94%EB%9D%BC%2014", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%82%A8%EB%B0%94%EB%9D%BC%2014", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Kinvara%2014", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Kinvara%2014", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Kinvara 14」
    sourceUrl: "https://runrepeat.com/saucony-kinvara-14",
    stability: "neutral", // 같은 계열 saucony-kinvara-16 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","tempo"], // 같은 계열 saucony-kinvara-16 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·빠른 훈련용 중립 신발이에요. 무게 194g(270mm 사이즈), 밑창 30mm, 앞뒤 굽 차이 4mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Kinvara 14 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+kinvara+14+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+킨바라+14+리뷰" },
    ],
  },
  {
    id: "saucony-triumph-21",
    brand: "Saucony",
    model: "Triumph 21",
    successor: "Triumph 22", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39928/saucony-triumph-21-21230526-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Saucony Triumph 21 Black White」 · 모델번호 S20881-10 · 「발매가 189,000원」 — https://kream.co.kr/products/196978
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 써코니 트라이엄프 21", url: "https://www.musinsa.com/search/goods?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2021", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EC%8D%A8%EC%BD%94%EB%8B%88%20%ED%8A%B8%EB%9D%BC%EC%9D%B4%EC%97%84%ED%94%84%2021", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Saucony%20Triumph%2021", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Saucony%20Triumph%2021", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Saucony Triumph 21」
    sourceUrl: "https://runrepeat.com/saucony-triumph-21",
    stability: "neutral", // 같은 계열 saucony-triumph-23 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 saucony-triumph-23 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 282g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 11mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Triumph 21 리뷰 검색", url: "https://www.youtube.com/results?search_query=saucony+triumph+21+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=써코니+트라이엄프+21+리뷰" },
    ],
  },
  {
    id: "puma-velocity-nitro-4",
    brand: "Puma",
    model: "Velocity NITRO 4",
    successor: "Velocity NITRO 5", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40911/puma-velocity-nitro-4-23536936-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 186900, // KREAM 상품 「Puma Velocity Nitro 4 Puma Black」 · 모델번호 311140-04 · 「발매가 $140 (약 186,900원)」 — 미국 정가를 KREAM 이 환율로 바꾼 값 — https://kream.co.kr/products/556619
    priceSource: "KREAM",
    priceConvertedFromUsd: 140,
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    buyLinks: [
      { label: "무신사 — 푸마 벨로시티 나이트로 4", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%B2%A8%EB%A1%9C%EC%8B%9C%ED%8B%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%B2%A8%EB%A1%9C%EC%8B%9C%ED%8B%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Velocity%20NITRO%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Velocity%20NITRO%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA Velocity Nitro 4」
    sourceUrl: "https://runrepeat.com/puma-velocity-nitro-4",
    stability: "neutral", // 같은 계열 puma-velocity-nitro-5 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 puma-velocity-nitro-5 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 224g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 10mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Velocity NITRO 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+velocity+nitro+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+벨로시티+나이트로+4+리뷰" },
    ],
  },
  {
    id: "puma-deviate-nitro-2",
    brand: "Puma",
    model: "Deviate NITRO 2",
    successor: "Deviate NITRO 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39172/puma-deviate-nitro-2-21237211-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // KREAM 상품 「Puma Deviate Nitro 2 White」 · 모델번호 376807-15 · 「발매가 199,000원」 — https://kream.co.kr/products/156410
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 푸마 디비에이트 나이트로 2", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Deviate%20NITRO%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Deviate%20NITRO%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA Deviate Nitro 2」
    sourceUrl: "https://runrepeat.com/puma-deviate-nitro-2",
    stability: "neutral", // 같은 계열 puma-deviate-nitro-4 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","tempo"], // 같은 계열 puma-deviate-nitro-4 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "일상 달리기·빠른 훈련용 카본 플레이트가 든 중립 신발이에요. 무게 257g(270mm 사이즈), 밑창 32mm, 앞뒤 굽 차이 6mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Deviate NITRO 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+deviate+nitro+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+디비에이트+나이트로+2+리뷰" },
    ],
  },
  {
    id: "puma-magnify-nitro-2",
    brand: "Puma",
    model: "Magnify NITRO 2",
    successor: "Magnify NITRO 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39930/puma-magnify-nitro-2-21147563-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 165000, // KREAM 상품 「Puma Magnify Nitro 2 White Glacier Grey」 · 모델번호 376909-03 · 즉시구매가 165,000원(발매가 칸 없음 · 거래 5건) — https://kream.co.kr/products/353122
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 150, // RunRepeat Specs 「Price $150」
    buyLinks: [
      { label: "무신사 — 푸마 매그니파이 나이트로 2", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%A7%A4%EA%B7%B8%EB%8B%88%ED%8C%8C%EC%9D%B4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%A7%A4%EA%B7%B8%EB%8B%88%ED%8C%8C%EC%9D%B4%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Magnify%20NITRO%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Magnify%20NITRO%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA Magnify Nitro 2」
    sourceUrl: "https://runrepeat.com/puma-magnify-nitro-2",
    stability: "neutral", // 같은 계열 puma-magnify-nitro-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 puma-magnify-nitro-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 281g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 9mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Magnify NITRO 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+magnify+nitro+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+매그니파이+나이트로+2+리뷰" },
    ],
  },
  {
    id: "puma-foreverrun-nitro-2",
    brand: "Puma",
    model: "ForeverRun NITRO 2",
    successor: "ForeverRun NITRO 3", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 150, // RunRepeat Specs 「Price $150」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // 푸마 공식몰 상품 페이지 「111,440 원 가격인하 199,000 원」 — 할인 중이라 정상가 칸 199,000원 — https://kr.puma.com/kr/ko/pd/%ED%8F%AC%EC%97%90%EB%B2%84%EB%9F%B0-%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C-2-%3Cbr%3Eforeverrun-nitro-2/310109.html
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 푸마 포에버런 나이트로 2", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%ED%8F%AC%EC%97%90%EB%B2%84%EB%9F%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%ED%8F%AC%EC%97%90%EB%B2%84%EB%9F%B0%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20ForeverRun%20NITRO%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20ForeverRun%20NITRO%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA ForeverRun Nitro 2」
    sourceUrl: "https://runrepeat.com/puma-foreverrun-nitro-2",
    stability: "stability", // 같은 계열 puma-foreverrun-nitro-3 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 puma-foreverrun-nitro-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 291g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 9mm예요. 무게는 무거운 편이고 밑창은 얇은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "ForeverRun NITRO 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+foreverrun+nitro+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+포에버런+나이트로+2+리뷰" },
    ],
  },
  {
    id: "puma-deviate-nitro-elite-3",
    brand: "Puma",
    model: "Deviate NITRO Elite 3",
    successor: "Deviate NITRO Elite 4", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40422/puma-deviate-nitro-elite-3-22069868-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 230, // RunRepeat Specs 「Price $230」
    priceCheckedAt: "2026-12-15",
    priceKrw: 289000, // KREAM 상품 「Puma Deviate Nitro Elite 3 White Sun Stream」 · 모델번호 309809-10 · 「발매가 289,000원」 — https://kream.co.kr/products/588391
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 푸마 디비에이트 나이트로 엘리트 3", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%20%EC%97%98%EB%A6%AC%ED%8A%B8%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%EB%94%94%EB%B9%84%EC%97%90%EC%9D%B4%ED%8A%B8%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%20%EC%97%98%EB%A6%AC%ED%8A%B8%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Deviate%20NITRO%20Elite%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Deviate%20NITRO%20Elite%203", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA Deviate Nitro Elite 3」
    sourceUrl: "https://runrepeat.com/puma-deviate-nitro-elite-3",
    stability: "neutral", // 같은 계열 puma-deviate-nitro-elite-4 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 puma-deviate-nitro-elite-4 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 204g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 11mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Deviate NITRO Elite 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+deviate+nitro+elite+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+디비에이트+나이트로+엘리트+3+리뷰" },
    ],
  },
  {
    id: "puma-fast-r-nitro-elite-2",
    brand: "Puma",
    model: "Fast-R NITRO Elite 2",
    successor: "FAST-R Nitro Elite 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40329/puma-fast-r-nitro-elite-2-21449285-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 260, // RunRepeat Specs 「Price $260」
    priceCheckedAt: "2026-12-15",
    priceKrw: 369000, // KREAM 상품 「Puma Fast-R Nitro Elite 2 Glowing Red Black」 · 모델번호 310683-04 · 「발매가 369,000원」 — https://kream.co.kr/products/944352
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 푸마 패스트알 나이트로 엘리트 2", url: "https://www.musinsa.com/search/goods?keyword=%ED%91%B8%EB%A7%88%20%ED%8C%A8%EC%8A%A4%ED%8A%B8%EC%95%8C%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%20%EC%97%98%EB%A6%AC%ED%8A%B8%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%ED%91%B8%EB%A7%88%20%ED%8C%A8%EC%8A%A4%ED%8A%B8%EC%95%8C%20%EB%82%98%EC%9D%B4%ED%8A%B8%EB%A1%9C%20%EC%97%98%EB%A6%AC%ED%8A%B8%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Puma%20Fast-R%20NITRO%20Elite%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Puma%20Fast-R%20NITRO%20Elite%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「PUMA Fast-R Nitro Elite 2」
    sourceUrl: "https://runrepeat.com/puma-fast-r-nitro-elite-2",
    stability: "neutral", // 같은 계열 puma-fast-r-nitro-elite-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 puma-fast-r-nitro-elite-3 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 264g(270mm 사이즈), 밑창 40mm, 앞뒤 굽 차이 8mm예요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Fast-R NITRO Elite 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=puma+fast-r+nitro+elite+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=푸마+패스트알+나이트로+엘리트+2+리뷰" },
    ],
  },
  {
    id: "brooks-ghost-16",
    brand: "Brooks",
    model: "Ghost 16",
    successor: "Ghost 17", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40307/brooks-ghost-16-21769307-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 169000, // KREAM 상품 「브룩스 러닝 고스트 16 블랙 에보니 - D 미디움」 · 모델번호 1104181D020 · 「발매가 169,000원」 — https://kream.co.kr/products/562233
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 고스트 16", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2016", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2016", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%2016", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%2016", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Ghost 16」
    sourceUrl: "https://runrepeat.com/brooks-ghost-16",
    stability: "neutral", // 같은 계열 brooks-ghost-17 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 brooks-ghost-17 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 266g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 12mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ghost 16 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+16+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+16+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-21",
    brand: "Brooks",
    model: "Glycerin 21",
    successor: "Glycerin 22", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40266/brooks-glycerin-21-21493721-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // KREAM 상품 「Brooks Running Glycerin 21 Khaki - D Medium」 · 모델번호 1104191D293 · 「발매가 199,000원」 — https://kream.co.kr/products/289551
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 글리세린 21", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2021", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2021", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%2021", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%2021", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Glycerin 21」
    sourceUrl: "https://runrepeat.com/brooks-glycerin-21",
    stability: "neutral", // 같은 계열 brooks-glycerin-22 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 brooks-glycerin-22 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 278g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 11mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Glycerin 21 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+21+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+21+리뷰" },
    ],
  },
  {
    id: "brooks-adrenaline-gts-24",
    brand: "Brooks",
    model: "Adrenaline GTS 24",
    successor: "Adrenaline GTS 25", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40538/brooks-adrenaline-gts-24-2-22723083-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Brooks Running Adrenaline GTS 24 Black - D Medium」 · 모델번호 1104371D020 · 「발매가 189,000원」 — https://kream.co.kr/products/519194
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 아드레날린 GTS 24", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2024", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2024", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Adrenaline%20GTS%2024", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Adrenaline%20GTS%2024", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Adrenaline GTS 24」
    sourceUrl: "https://runrepeat.com/brooks-adrenaline-gts-24",
    stability: "stability", // 같은 계열 brooks-adrenaline-gts-25 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 brooks-adrenaline-gts-25 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 291g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 14mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adrenaline GTS 24 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+adrenaline+gts+24+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+아드레날린+gts+24+리뷰" },
    ],
  },
  {
    id: "brooks-launch-11",
    brand: "Brooks",
    model: "Launch 11",
    successor: "Launch 12", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40643/brooks-launch-11-22723085-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 120, // RunRepeat Specs 「Price $120」
    buyLinks: [
      { label: "무신사 — Launch 11", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Launch%2011", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Launch%2011", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Launch%2011", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Launch%2011", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Launch 11」
    sourceUrl: "https://runrepeat.com/brooks-launch-11",
    stability: "neutral", // 같은 계열 brooks-launch-12 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 brooks-launch-12 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 237g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 10mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Launch 11 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+launch+11+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+launch+11+리뷰" },
    ],
  },
  {
    id: "brooks-hyperion-max-2",
    brand: "Brooks",
    model: "Hyperion Max 2",
    successor: "Hyperion Max 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40403/brooks-hyperion-max-2-21825588-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 180, // RunRepeat Specs 「Price $180」
    priceCheckedAt: "2026-12-15",
    priceKrw: 219000, // KREAM 상품 「Brooks Running Hyperion Max 2 Cobalt Green Gecko - D Medium」 · 모델번호 1104341D492 · 「발매가 219,000원」 — https://kream.co.kr/products/464237
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Hyperion Max 2", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Max%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Max%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Max%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Max%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Hyperion Max 2」
    sourceUrl: "https://runrepeat.com/brooks-hyperion-max-2",
    stability: "neutral", // 같은 계열 brooks-hyperion-max-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo"], // 같은 계열 brooks-hyperion-max-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 262g(270mm 사이즈), 밑창 33mm, 앞뒤 굽 차이 7mm예요. 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Max 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+max+2+리뷰" },
    ],
  },
  {
    id: "brooks-ghost-max-3",
    brand: "Brooks",
    model: "Ghost Max 3",
    successor: "Ghost Max 4", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40935/brooks-ghost-max-3-23740532-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 179000, // KREAM 상품 「Brooks Running Ghost Max 3 White - D Medium」 · 모델번호 1104641D162 · 「발매가 179,000원」 — https://kream.co.kr/products/916105
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 고스트 맥스 3", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20%EB%A7%A5%EC%8A%A4%203", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%20%EB%A7%A5%EC%8A%A4%203", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%20Max%203", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%20Max%203", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Ghost Max 3」
    sourceUrl: "https://runrepeat.com/brooks-ghost-max-3",
    stability: "neutral", // 같은 계열 brooks-ghost-max-4 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 brooks-ghost-max-4 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 303g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 7mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ghost Max 3 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+max+3+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+맥스+3+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-gts-22",
    brand: "Brooks",
    model: "Glycerin GTS 22",
    successor: "Glycerin GTS 23", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40659/brooks-glycerin-gts-22-22723084-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 165, // RunRepeat Specs 「Price $165」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // KREAM 상품 「Brooks Running Glycerin GTS 22 Black - D Medium」 · 모델번호 1104461D020 · 「발매가 209,000원」 — https://kream.co.kr/products/519164
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 글리세린 GTS 22", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20GTS%2022", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%20GTS%2022", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%20GTS%2022", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%20GTS%2022", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Glycerin GTS 22」
    sourceUrl: "https://runrepeat.com/brooks-glycerin-gts-22",
    stability: "stability", // 같은 계열 brooks-glycerin-gts-23 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily","long"], // 같은 계열 brooks-glycerin-gts-23 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 안정화 신발이에요. 무게 305g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 10mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Glycerin GTS 22 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+gts+22+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+gts+22+리뷰" },
    ],
  },
  {
    id: "brooks-hyperion-elite-4",
    brand: "Brooks",
    model: "Hyperion Elite 4",
    successor: "Hyperion Elite 5", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40130/brooks-hyperion-elite-4-21503911-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 250, // RunRepeat Specs 「Price $250」
    priceCheckedAt: "2026-12-15",
    priceKrw: 279000, // KREAM 상품 「Brooks Running Hyperion Elite 4 Blue Wash - D Medium」 · 모델번호 1000531D134 · 「발매가 279,000원」 — https://kream.co.kr/products/473140
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — Hyperion Elite 4", url: "https://www.musinsa.com/search/goods?keyword=Brooks%20Hyperion%20Elite%204", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Brooks%20Hyperion%20Elite%204", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Hyperion%20Elite%204", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Hyperion%20Elite%204", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Hyperion Elite 4」
    sourceUrl: "https://runrepeat.com/brooks-hyperion-elite-4",
    stability: "neutral", // 같은 계열 brooks-hyperion-elite-6 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 brooks-hyperion-elite-6 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 220g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 12mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Hyperion Elite 4 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+4+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+hyperion+elite+4+리뷰" },
    ],
  },
  {
    id: "brooks-ghost-15",
    brand: "Brooks",
    model: "Ghost 15",
    successor: "Ghost 16", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39319/brooks-ghost-15-21189517-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    buyLinks: [
      { label: "무신사 — 브룩스 고스트 15", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2015", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B3%A0%EC%8A%A4%ED%8A%B8%2015", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Ghost%2015", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Ghost%2015", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Ghost 15」
    sourceUrl: "https://runrepeat.com/brooks-ghost-15",
    stability: "neutral", // 같은 계열 brooks-ghost-17 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 brooks-ghost-17 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 279g(270mm 사이즈), 밑창 36mm, 앞뒤 굽 차이 13mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Ghost 15 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+ghost+15+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+고스트+15+리뷰" },
    ],
  },
  {
    id: "brooks-glycerin-20",
    brand: "Brooks",
    model: "Glycerin 20",
    successor: "Glycerin 21", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/38387/brooks-glycerin-20-21232040-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 160, // RunRepeat Specs 「Price $160」
    priceCheckedAt: "2026-12-15",
    priceKrw: 199000, // KREAM 상품 「Brooks Running Glycerin 20 Black - D Medium」 · 모델번호 1103821D020 · 「발매가 199,000원」 — https://kream.co.kr/products/289571
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 글리세린 20", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2020", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EA%B8%80%EB%A6%AC%EC%84%B8%EB%A6%B0%2020", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Glycerin%2020", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Glycerin%2020", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Glycerin 20」
    sourceUrl: "https://runrepeat.com/brooks-glycerin-20",
    stability: "neutral", // 같은 계열 brooks-glycerin-22 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 brooks-glycerin-22 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 297g(270mm 사이즈), 밑창 37mm, 앞뒤 굽 차이 13mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Glycerin 20 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+glycerin+20+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+글리세린+20+리뷰" },
    ],
  },
  {
    id: "brooks-adrenaline-gts-23",
    brand: "Brooks",
    model: "Adrenaline GTS 23",
    successor: "Adrenaline GTS 24", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39680/brooks-adrenaline-gts-23-21189509-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // KREAM 상품 「Brooks Running Adrenaline GTS 23 Black - D Medium」 · 모델번호 1103911D020 · 「발매가 189,000원」 — https://kream.co.kr/products/289562
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 브룩스 아드레날린 GTS 23", url: "https://www.musinsa.com/search/goods?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2023", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%B8%8C%EB%A3%A9%EC%8A%A4%20%EC%95%84%EB%93%9C%EB%A0%88%EB%82%A0%EB%A6%B0%20GTS%2023", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Brooks%20Adrenaline%20GTS%2023", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Brooks%20Adrenaline%20GTS%2023", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Brooks Adrenaline GTS 23」
    sourceUrl: "https://runrepeat.com/brooks-adrenaline-gts-23",
    stability: "stability", // 같은 계열 brooks-adrenaline-gts-25 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 brooks-adrenaline-gts-25 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 286g(270mm 사이즈), 밑창 34mm, 앞뒤 굽 차이 13mm예요. 무게는 무거운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Adrenaline GTS 23 리뷰 검색", url: "https://www.youtube.com/results?search_query=brooks+adrenaline+gts+23+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=브룩스+아드레날린+gts+23+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rider-28",
    brand: "Mizuno",
    model: "Wave Rider 28",
    successor: "Wave Rider 29", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40619/mizuno-wave-rider-28-22701457-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「Mizuno Wave Rider 28 Black Silver」 · 모델번호 J1GC246301 · 「발매가 159,000원」 — https://kream.co.kr/products/705051
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 라이더 28", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2028", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2028", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rider%2028", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rider%2028", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Rider 28」
    sourceUrl: "https://runrepeat.com/mizuno-wave-rider-28",
    stability: "neutral", // 같은 계열 mizuno-wave-rider-29 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 mizuno-wave-rider-29 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 276g(270mm 사이즈), 밑창 39mm, 앞뒤 굽 차이 15mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Rider 28 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rider+28+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+라이더+28+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-inspire-21",
    brand: "Mizuno",
    model: "Wave Inspire 21",
    successor: "Wave Inspire 22", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40673/mizuno-wave-inspire-21-23053633-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    priceCheckedAt: "2026-12-15",
    priceKrw: 159000, // KREAM 상품 「Mizuno Wave Inspire 21 White Grape Leaf Black Sand」 · 모델번호 J1GC254455 · 「발매가 159,000원」 — https://kream.co.kr/products/880981
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 인스파이어 21", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%9D%B8%EC%8A%A4%ED%8C%8C%EC%9D%B4%EC%96%B4%2021", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%9D%B8%EC%8A%A4%ED%8C%8C%EC%9D%B4%EC%96%B4%2021", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Inspire%2021", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Inspire%2021", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Inspire 21」
    sourceUrl: "https://runrepeat.com/mizuno-wave-inspire-21",
    stability: "stability", // 같은 계열 mizuno-wave-inspire-22 에서 물려받음 (RunRepeat Arch support 「Stability」)
    uses: ["daily"], // 같은 계열 mizuno-wave-inspire-22 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 안정화 신발이에요. 무게 286g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 13mm예요. 무게는 무거운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Inspire 21 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+inspire+21+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+인스파이어+21+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-sky-8",
    brand: "Mizuno",
    model: "Wave Sky 8",
    successor: "Wave Sky 9", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40459/mizuno-wave-sky-8-21976365-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 164000, // KREAM 상품 「Mizuno Wave Sky 8 Plein Air Laser Blue」 기본판 · 모델번호 J1GC240201 · 즉시구매가 164,000원(체결 0건) — https://kream.co.kr/products/956031
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 170, // RunRepeat Specs 「Price $170」
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 스카이 8", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%8A%A4%EC%B9%B4%EC%9D%B4%208", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EC%8A%A4%EC%B9%B4%EC%9D%B4%208", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Sky%208", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Sky%208", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Sky 8」
    sourceUrl: "https://runrepeat.com/mizuno-wave-sky-8",
    stability: "neutral", // 같은 계열 mizuno-wave-sky-9 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 mizuno-wave-sky-9 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 271g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 10mm예요. 밑창은 두꺼운 편이고 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Sky 8 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+sky+8+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+스카이+8+리뷰" },
    ],
  },
  {
    id: "mizuno-neo-vista-2",
    brand: "Mizuno",
    model: "Neo Vista 2",
    successor: "Neo Vista 3", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 200, // RunRepeat Specs 「Price $200」
    priceCheckedAt: "2026-12-15",
    priceKrw: 209000, // 미즈노 공식몰 상품 페이지 「소비자가 209,000원 · 판매가 167,200원」(J1GC2539 남성) — 소비자가 — https://kor.mizuno.com/product/detail.html?product_no=11329
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — 미즈노 네오 비스타 2", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EB%B9%84%EC%8A%A4%ED%83%80%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EB%B9%84%EC%8A%A4%ED%83%80%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Neo%20Vista%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Neo%20Vista%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Neo Vista 2」
    sourceUrl: "https://runrepeat.com/mizuno-neo-vista-2",
    stability: "neutral", // 같은 계열 mizuno-neo-vista-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","tempo"], // 같은 계열 mizuno-neo-vista-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·빠른 훈련용 중립 신발이에요. 무게 264g(270mm 사이즈), 밑창 46mm, 앞뒤 굽 차이 9mm예요. 밑창은 두꺼운 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Neo Vista 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+neo+vista+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+네오+비스타+2+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rebellion-pro-2",
    brand: "Mizuno",
    model: "Wave Rebellion Pro 2",
    successor: "Wave Rebellion Pro 3", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40291/mizuno-wave-rebellion-pro-2-21387842-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 250, // RunRepeat Specs 「Price $250」
    priceCheckedAt: "2026-12-15",
    priceKrw: 249000, // KREAM 상품 「Mizuno Wave Rebellion Pro 2 Dubarry Cranberry」 · 모델번호 U1GD241702 · 「발매가 249,000원」 — https://kream.co.kr/products/433207
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 리벨리온 프로 2", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%A6%AC%EB%B2%A8%EB%A6%AC%EC%98%A8%20%ED%94%84%EB%A1%9C%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%A6%AC%EB%B2%A8%EB%A6%AC%EC%98%A8%20%ED%94%84%EB%A1%9C%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rebellion%20Pro%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rebellion%20Pro%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Rebellion Pro 2」
    sourceUrl: "https://runrepeat.com/mizuno-wave-rebellion-pro-2",
    stability: "neutral", // 같은 계열 mizuno-wave-rebellion-pro-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["racing"], // 같은 계열 mizuno-wave-rebellion-pro-3 에서 물려받음
    hasCarbon: true, // RunRepeat Specs Features 「Carbon plate」
    blurb: "대회용 카본 플레이트가 든 중립 신발이에요. 무게 209g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 2mm예요. 무게는 가벼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Rebellion Pro 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rebellion+pro+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+리벨리온+프로+2+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rebellion-flash-2",
    brand: "Mizuno",
    model: "Wave Rebellion Flash 2",
    successor: "Wave Rebellion Flash 3", // 사이트에 있는 다음 세대
    imageUrl: "",
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 170, // RunRepeat Specs 「Price $170」
    priceCheckedAt: "2026-12-15",
    priceKrw: 189000, // 미즈노 공식몰 상품 페이지 「소비자가 189,000원 · 판매가 151,200원」(J1GC2435 남성) — 소비자가 — https://kor.mizuno.com/product/detail.html?product_no=9777
    krAvailability: "kr_official",
    buyLinks: [
      { label: "무신사 — Wave Rebellion Flash 2", url: "https://www.musinsa.com/search/goods?keyword=Mizuno%20Wave%20Rebellion%20Flash%202", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=Mizuno%20Wave%20Rebellion%20Flash%202", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rebellion%20Flash%202", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rebellion%20Flash%202", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Rebellion Flash 2」
    sourceUrl: "https://runrepeat.com/mizuno-wave-rebellion-flash-2",
    stability: "neutral", // 같은 계열 mizuno-wave-rebellion-flash-3 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["tempo"], // 같은 계열 mizuno-wave-rebellion-flash-3 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "빠른 훈련용 중립 신발이에요. 무게 239g(270mm 사이즈), 밑창 35mm, 앞뒤 굽 차이 3mm예요. 무게는 가벼운 편, 밑창은 얇은 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Rebellion Flash 2 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rebellion+flash+2+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rebellion+flash+2+리뷰" },
    ],
  },
  {
    id: "mizuno-neo-zen",
    brand: "Mizuno",
    model: "Neo Zen",
    successor: "Neo Zen 2", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/40640/mizuno-neo-zen-22947041-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceUsd: 150, // RunRepeat Specs 「Price $150」
    priceCheckedAt: "2026-12-15",
    priceKrw: 169000, // KREAM 상품 「Mizuno Neo Zen White Tang Orange」 · 모델번호 J1GC258257 · 「발매가 169,000원」 — https://kream.co.kr/products/583495
    priceSource: "KREAM",
    buyLinks: [
      { label: "무신사 — 미즈노 네오 젠", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EC%A0%A0", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EB%84%A4%EC%98%A4%20%EC%A0%A0", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Neo%20Zen", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Neo%20Zen", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Neo Zen」
    sourceUrl: "https://runrepeat.com/mizuno-neo-zen",
    stability: "neutral", // 같은 계열 mizuno-neo-zen-2 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily"], // 같은 계열 mizuno-neo-zen-2 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기용 중립 신발이에요. 무게 234g(270mm 사이즈), 밑창 41mm, 앞뒤 굽 차이 7mm예요. 무게는 가벼운 편, 밑창은 두꺼운 편이고 앞뒤 굽 차이는 낮은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Neo Zen 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+neo+zen+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+네오+젠+리뷰" },
    ],
  },
  {
    id: "mizuno-wave-rider-27",
    brand: "Mizuno",
    model: "Wave Rider 27",
    successor: "Wave Rider 28", // 사이트에 있는 다음 세대
    imageUrl: "https://cdn.runrepeat.com/storage/gallery/product_primary/39992/mizuno-wave-rider-27-21208144-720.jpg", // RunRepeat 대표 사진(착용) — 나중에 바꿀 사진(2026-12-16 hyun 님)
    colorways: [],
    widthOptions: [],
    widthUnknown: true, // 폭은 물려받지 않는다 — 이 세대의 폭을 확인한 자료 없음
    priceCheckedAt: "2026-12-16",
    priceKrw: 197000, // KREAM 상품 「Mizuno Wave Rider 27 Black Grey」 · 모델번호 J1GC230352 · 즉시구매가 197,000원(발매가 칸 없음 · 거래 4건) — https://kream.co.kr/products/385508
    priceSource: "KREAM",
    priceFromSeller: true, // 판매처 가격(발매가 아님) — 화면은 「약 N원」. 2026-12-16 hyun 님: 공식 가격이 없으면 살 수 있는 곳 가격
    priceUsd: 140, // RunRepeat Specs 「Price $140」
    buyLinks: [
      { label: "무신사 — 미즈노 웨이브 라이더 27", url: "https://www.musinsa.com/search/goods?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2027", isOfficial: false },
      { label: "KREAM (리셀·정품검수)", url: "https://kream.co.kr/search?keyword=%EB%AF%B8%EC%A6%88%EB%85%B8%20%EC%9B%A8%EC%9D%B4%EB%B8%8C%20%EB%9D%BC%EC%9D%B4%EB%8D%94%2027", isOfficial: false },
      { label: "쿠팡 검색", url: "https://www.coupang.com/np/search?q=Mizuno%20Wave%20Rider%2027", isOfficial: false },
      { label: "다나와 최저가", url: "https://search.danawa.com/dsearch.php?query=Mizuno%20Wave%20Rider%2027", isOfficial: false },
    ],
    gender: "male", // RunRepeat 실측 「men's US 9」 · 페이지 제목 「Mizuno Wave Rider 27」
    sourceUrl: "https://runrepeat.com/mizuno-wave-rider-27",
    stability: "neutral", // 같은 계열 mizuno-wave-rider-29 에서 물려받음 (RunRepeat Arch support 「Neutral」)
    uses: ["daily","long"], // 같은 계열 mizuno-wave-rider-29 에서 물려받음
    // hasCarbon 비움 — 물려받지 않고, 이 세대의 카본 판을 확인한 자료 없음
    blurb: "일상 달리기·장거리용 중립 신발이에요. 무게 279g(270mm 사이즈), 밑창 38mm, 앞뒤 굽 차이 13mm예요. 앞뒤 굽 차이는 높은 편이에요.", // 틀 문장 — scripts/shoe-blurb.mjs
    scienceBasis: "",
    youtubeReviews: [
      { label: "Wave Rider 27 리뷰 검색", url: "https://www.youtube.com/results?search_query=mizuno+wave+rider+27+review" },
      { label: "한국어 리뷰 검색", url: "https://www.youtube.com/results?search_query=미즈노+웨이브+라이더+27+리뷰" },
    ],
  },
];

/** 사람 원장 + 스펙 원장(lib/shoes/specs.json) — 2026-11-24 스펙 칸은 specs.json 에서만 온다 */
export const MANUAL_SHOES: Shoe[] = withSpecs(ENTRIES);

/** 화면·추천이 보는 전체 목록 = 사람 원장 + 공식몰 자동 확인 다음 세대 (2026-11-10, lib/shoes/auto.ts) */
export const SHOES: Shoe[] = withAutoNextGen(MANUAL_SHOES);
/**
 * 목록·개수에 쓰는 신발 — 같은 모델의 여성판(variantOf)은 공용판 카드 하나로 본다 (2026-11-23 hyun 님 「남녀 같이 팔면 같이 보여준다」).
 * 여성판 상세 주소는 SHOES 로 그대로 열린다.
 */
export const LISTED_SHOES: Shoe[] = SHOES.filter((s) => !s.variantOf);
/** 사이트에 보이는 신발 수 = 분류된 신발 + 분류 전 새 계열 (2026-12-02 hyun 님 결정: 신발 수에 넣고 추천에서만 뺀다) */
export const SHOE_COUNT: number = LISTED_SHOES.length + NEW_FAMILIES.length;
