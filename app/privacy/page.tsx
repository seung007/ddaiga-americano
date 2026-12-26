import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/site";
import { CONTACT_KEEP } from "@/lib/contact/shared";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "개인정보 처리방침 — 뛰다가 아메리카노",
  description:
    "뛰다가 아메리카노가 수집·처리하는 정보와 그 목적, 보관 방식, 이용자 권리를 안내합니다. 추천기 답은 키·체중 구간 같은 선택지 값만 통계로 모읍니다.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12 text-gray-800">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">개인정보 처리방침</h1>
      <p className="text-sm text-gray-400 mb-10">최종 업데이트: 2026년 12월</p>

      <section className="mb-10">
        <p className="text-sm leading-relaxed text-gray-700">
          뛰다가아메리카노(이하 &quot;본 서비스&quot;)는 이용자의 개인정보를 중요하게 생각하며,
          「개인정보 보호법」을 준수합니다. 본 방침은 본 서비스가 어떤 정보를 어떤 목적으로
          다루는지, 그리고 이용자가 가진 권리를 안내합니다.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">1. 수집하는 정보</h2>
        {/* 2026-12-03: 「신체 입력값은 서버에 저장되지 않습니다」가 더는 사실이 아니어서 고쳤다 — 추천기 답을 통계로 모은다
            (lib/finderStats.ts · supabase/2026-12-03_finder_stats.sql). 「익명」이라고 단정하지 않고 빼는 칸을 적는다:
            방문이 적어 날짜·성별·구간 조합으로 사람이 좁혀질 여지가 있다 */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-4 mb-4">
          <p className="text-sm font-semibold text-emerald-800 mb-1">추천기 답은 구간 값으로 통계에 모읍니다</p>
          <p className="text-sm leading-relaxed text-emerald-700">
            「추천 결과 보기」를 누르면 아래 값이 날짜(일 단위)와 함께 <strong>Supabase(데이터 보관 서비스)</strong>에 저장됩니다.
            이름·IP(인터넷 접속 주소)·기기 번호·정확한 시각·직접 쓴 글은 통계 표에 넣지 않습니다.
          </p>
          <ul className="mt-2 text-sm leading-relaxed text-emerald-700 space-y-1 list-disc list-inside">
            <li>모으는 칸: 날짜, 용도, 달리기 경험, 일주일 거리, 성별, 키 구간, 체중 구간, 발볼·발 모양, 아팠던 곳, 예산, 추천된 신발 4개, 직접 답했는지·공유 주소로 봤는지</li>
            <li>공유 주소로 본 경우: 용도와 추천된 신발만 모읍니다</li>
            <li>따로 세는 것: 구매 링크 누름, 공유, 링크 복사, 비교 추가. 어느 추천에서 나온 행동인지는 저장하지 않습니다</li>
            <li>끄는 방법: 추천기 화면의 「통계에 포함하지 않기」를 누르면 이 브라우저에서는 위 통계와 추천기 관련 Google Analytics 이벤트를 보내지 않습니다. 브라우저의 사이트 데이터를 지우면 이 설정도 지워집니다</li>
            <li>「지난 추천 다시 보기」용 답은 이 브라우저의 저장소(localStorage)에만 30일 남고, 30일이 지나면 지워집니다</li>
          </ul>
        </div>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          {/* 2026-10-12 (council Steward·Dev): 「페이지를 닫으면 사라짐」「외부 전송 없음」이 코드와 달랐다 —
              shoe-finder 는 입력을 localStorage 에 남기고, 완료 이벤트에 성별·러닝 수준을 GA 로 보낸다. 사실대로 고쳤다. */}
          <li><strong>추천기 입력값</strong>(키·체중 구간·발볼·발 모양·용도·예산·성별 등): 선택지 값을 위 상자대로 통계에 모읍니다. 답 전체는 이 브라우저 저장소에 30일 보관(지난 추천 다시 보기). Google Analytics 이벤트에는 <strong>성별·러닝 수준 선택값만</strong> 포함되고 키·체중은 보내지 않습니다</li>
          <li><strong>추천 피드백</strong>(별점 1~5, 남기고 싶은 말(선택), 그때 추천된 신발 id, 키·체중 구간으로 나눈 체형 구분, 보낸 시각): 추천 결과 아래 「의견 보내기」를 누를 때만 Supabase에 저장됩니다. 「통계에 포함하지 않기」와 상관없이 직접 보낸 것만 저장되며, 이름·연락처는 묻지 않습니다</li>
          <li><strong>러닝화 기록장</strong>(신발 이름·달린 거리·날짜): 이 브라우저 저장소에만 보관, 서버 미저장. 파일로 내보내기·전부 지우기 가능</li>
          <li><strong>30분 달리기 플랜</strong>(단계·회차·한 날짜): 진행 상황은 이 브라우저 저장소에만 보관, 서버 미저장. 「처음부터 다시」로 지우기 가능. 수료증에 넣는 이름은 저장하지 않습니다</li>
          <li><strong>도구 사용 통계</strong>: 가상 달리기의 목표 거리·페이스, 기록장에 더한 거리(숫자만), 두께 비교에서 고른 신발(목록 id), 30분 달리기 플랜의 단계·회차 번호, 가이드 글의 「근거 보기」를 연 횟수와 「도움이 됐나요?」 예/아니요(글 주소만), 찜한 신발(목록 id) 등. 직접 입력한 신발 이름은 보내지 않습니다</li>
          <li><strong>찜한 러닝화</strong>(목록 id): 이 브라우저 저장소에만 보관, 서버 미저장</li>
          {/* 2026-12-24 초안 — 커뮤니티 문구는 운영자 확인 필요. 이 파일에서 커뮤니티가 나오는 줄 전부 */}
          <li id="community" className="scroll-mt-24"><strong>커뮤니티 글과 답글</strong>: 쓴 내용의 원문, 자동으로 붙은 닉네임, 쓴 시각, 접속 IP, 비밀번호(되돌릴 수 없게 섞은 값)를 Supabase에 저장합니다. IP와 원문은 화면에 보이지 않고 운영 목적으로만 씁니다</li>
          <li><strong>커뮤니티 신고</strong>: 신고한 글이나 답글, 적은 이유(선택), 신고한 시각을 Supabase에 저장합니다. 신고 기록에 IP는 넣지 않습니다</li>
          {/* 2026-12-26 초안: 문의 문구는 운영자 확인 필요. 이 파일에서 문의 기능이 나오는 줄 전부(1항, 2항, 4항, 6항) */}
          <li><strong>문의</strong>: 제목과 내용, 쓴 시각, 접속 IP, 비밀번호(되돌릴 수 없게 섞은 값)를 Supabase에 저장합니다.</li>
          <li><strong>이용 통계</strong>(방문 페이지, 체류 시간, 기기·브라우저 종류, 대략적 지역, 유입 경로): 아래 3항의 분석 도구를 통해 자동 수집</li>
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">2. 이용 목적</h2>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          <li>신체 데이터 기반 맞춤 러닝화 추천 결과 생성</li>
          <li>커뮤니티 글 표시, 본인 확인 후 삭제, 욕설 낱말 가리기, 분쟁이나 신고가 있을 때 확인</li>
          <li>문의에 답하기, 본인 확인 후 답 보기, 연달아 보내는 것 막기</li>
          <li>서비스 개선을 위한 방문·이용 패턴 분석(어떤 콘텐츠가 도움이 되는지 파악)</li>
        </ul>
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          본 서비스는 입력값을 마케팅·광고 타겟팅에 사용하지 않으며, 추천 결과는 오직
          신체 데이터 점수만으로 산출됩니다(광고비 기준 정렬 없음).
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">3. 분석 도구 (쿠키 등)</h2>
        <p className="text-sm leading-relaxed text-gray-700 mb-3">
          본 서비스는 방문 통계 파악을 위해 다음 도구를 사용합니다. 이들 도구는 쿠키 또는
          유사 기술로 익명에 가까운 이용 데이터를 수집하며, <strong>키·체중 등 신체 입력값과는 연결되지 않습니다.</strong>
        </p>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          <li><strong>Google Analytics 4</strong> — 방문·페이지뷰·이벤트 측정. Google의 개인정보처리방침에 따라 처리됩니다.</li>
          <li><strong>Vercel Analytics</strong> — 페이지뷰·성능 측정. 쿠키 없이 익명 집계 방식으로 수집됩니다.</li>
        </ul>
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          이용자는 브라우저 설정에서 쿠키를 거부하거나, 광고 차단·추적 방지 확장 프로그램으로
          분석 도구 수집을 차단할 수 있습니다. 차단해도 추천 기능은 정상 작동합니다.
        </p>
        {/* 2026-10-14: 코스 지도를 카카오맵으로 — 지도를 그릴 때 브라우저가 카카오 서버에 직접 요청한다(IP 등이 카카오에 전달됨) */}
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          <strong>지도</strong>: 한강 코스와 Shoe Map 페이지의 지도는 <strong>카카오맵</strong>(카카오)으로 표시하며, 카카오맵을 쓸 수 없을 때는
          OpenStreetMap 지도를 표시합니다. 지도를 불러올 때 이용자의 브라우저가 해당 지도 서버에 직접 접속하므로, 접속 IP 등
          일반적인 접속 정보가 그 회사의 방침에 따라 처리됩니다. 「가까운 코스 찾기」의
          위치는 브라우저 안에서만 계산하고 어디에도 보내지 않습니다.
        </p>
        {/* 2026-12-24 Shoe Map 문장 — 운영자 확인. 매장을 찾을 때 지도 가운데 좌표와 찾는 반경이 카카오로 간다(components/shoe-map/engines.ts kakaoSearchPage) */}
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          <strong>Shoe Map 매장 찾기</strong>: 지도에 보이는 곳이나 그 근처의 매장을 찾을 때 이용자의 브라우저가 지도 가운데 좌표와 찾는 범위, 브랜드 이름을
          카카오로 보냅니다. 내 위치 단추를 누르고 브라우저의 위치 권한을 허용하면, 그 위치의 동 이름을 알아내려고 좌표를 카카오로
          보냅니다. 위치가 서울이면 그 좌표가 지도 가운데가 되어 매장을 찾을 때 카카오로 한 번 더 전달됩니다. 단추를 누르지 않으면 위치를
          묻지 않습니다. 본 서비스는 이 위치와 오차, 동 이름, 지도 좌표를 저장하지 않습니다.
        </p>
        {/* 2026-12-03 hyun 님 지시: 통계 표에는 IP 가 없지만, 요청을 받는 Supabase 서버의 접속 기록에는 남을 수 있다 */}
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          <strong>추천기 통계</strong>: 1항 상자의 값은 이용자의 브라우저가 <strong>Supabase</strong> 서버에 직접 보냅니다. 통계 표에는 IP를 넣지 않지만,
          Supabase의 접속 기록에는 접속 IP 등 일반적인 접속 정보가 남을 수 있으며 그 회사의 방침에 따라 처리됩니다.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">4. 보관 및 제3자 제공</h2>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          <li>추천기 통계(1항 상자): 12개월이 지난 줄은 지우고, 달마다 칸별로 합친 숫자(예: 그 달 「장거리」를 고른 횟수)만 남깁니다. 칸을 엮은 조합은 남기지 않습니다.</li>
          <li>「지난 추천 다시 보기」용 답: 이 브라우저에 30일 보관한 뒤 지웁니다.</li>
          <li>커뮤니티 글과 답글의 원문, IP, 비밀번호 섞은 값: 5년 보관한 뒤 지웁니다. 글을 지우면 화면에서는 바로 사라지지만 원문과 IP는 이 기간 동안 남습니다.</li>
          <li>문의의 IP는 {CONTACT_KEEP.ipDays}일 뒤, 비밀번호 섞은 값은 {CONTACT_KEEP.rawYears}년 뒤 지웁니다. 문의 내용과 답은 개인을 알아볼 수 있는 부분을 지운 것만 남깁니다.</li>
          <li>이용 통계는 분석 도구 제공사(Google·Vercel)의 정책에 따라 보관됩니다.</li>
          <li>본 서비스는 이용자 정보를 제3자에게 판매·대여하지 않습니다.</li>
          <li>법령에 따른 요청이 있는 경우를 제외하고 외부에 제공하지 않습니다.</li>
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">5. 외부 링크</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          추천 결과의 구매 링크(공식몰·네이버 쇼핑 등)와 유튜브 리뷰 링크는 외부 사이트로
          연결됩니다. 외부 사이트의 개인정보 처리는 해당 사이트의 방침을 따르며, 본 서비스는
          이에 대해 책임지지 않습니다.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">6. 이용자의 권리</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          커뮤니티 글과 답글은 쓸 때 넣은 비밀번호로 화면에서 지울 수 있습니다. 보관 중인 원문과 IP의 열람·정정·삭제는
          운영팀에 요청할 수 있습니다. 문의는 문의 번호와 비밀번호로 볼 수 있습니다. 그 밖에는 식별 가능한 개인정보를 저장하지 않습니다. 분석 데이터 수집을 원치 않으면 위 3항의 방법으로 차단할 수 있습니다.
          추천기 통계는 추천기 화면의 「통계에 포함하지 않기」로 끌 수 있습니다.
          14세 미만 아동의 개인정보는 수집하지 않습니다.
        </p>
      </section>

      <section>
        <h2 className="text-base font-semibold text-gray-900 mb-3">7. 방침 변경 및 문의</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          본 방침은 서비스 운영 상황에 따라 변경될 수 있으며, 변경 시 본 페이지 상단의 업데이트
          일자로 효력이 발생합니다. 개인정보 관련 문의는 운영팀으로 연락해 주세요.
        </p>
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          문의 메일 : <a href={`mailto:${CONTACT_EMAIL}`} className="underline hover:text-gray-900">{CONTACT_EMAIL}</a>
        </p>
      </section>

      <div className="mt-12 pt-6 border-t border-gray-100 text-xs text-gray-400">
        <p>본 사이트는 의료기기나 의료서비스가 아닌 정보 제공 서비스입니다.</p>
        <p className="mt-1">
          관련 문서:{" "}
          <a href="/terms" className="underline hover:text-gray-600">이용약관 및 면책 고지</a>
        </p>
        <p className="mt-1">문의: 뛰다가아메리카노 운영팀</p>
      </div>
    </main>
  );
}
