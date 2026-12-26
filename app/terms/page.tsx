
export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12 text-gray-800">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">이용약관 및 면책 고지</h1>
      <p className="text-sm text-gray-400 mb-10">최종 업데이트: 2026년 12월</p>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">1. 서비스 목적</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          뛰다가아메리카노(이하 "본 서비스")는 러닝화 선택에 도움을 드리기 위한 <strong>정보 제공 목적</strong>의
          웹사이트입니다. 본 서비스의 추천 결과는 일부 연구 자료를 참고하되 상당 부분은 이 사이트가 정한
          기준으로 점수를 매기는 알고리즘이 생성하며(아래 3항), 어떠한 경우에도 <strong>의료적 조언, 전문 처방, 또는 개인 진단을 대체하지 않습니다.</strong>
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">2. 면책 조항</h2>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-4">
          <p className="text-sm font-semibold text-amber-800 mb-1">중요 고지</p>
          <p className="text-sm leading-relaxed text-amber-700">
            본 서비스에서 제공하는 신발 추천, 체형 분석, 발 타입 안내, 부상 예방 콘텐츠 등의 모든 정보는
            <strong> 참고용 정보 제공</strong>이며, 의료적 진단·처방이나 전문 피팅을 대체하지 않습니다.
            개인의 신체 조건, 기저 질환, 부상 이력, 달리기 자세 등 다양한 개인차에 의해 결과가 달라질 수 있으니,
            최종 선택과 판단은 이용자 본인의 몫입니다.
          </p>
        </div>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          <li>본 서비스는 정보 제공자로서, 제공된 정보를 참고해 내린 신발 선택·운동 등 이용자의 실제 행위와 그 결과에 대해서는 책임지지 않습니다.</li>
          <li>기저 질환(당뇨, 관절질환, 족부 질환 등)이 있거나 통증이 있는 경우, 신발 선택 전 전문 의료인과 상담하시길 권장합니다.</li>
          <li>본 서비스의 정보는 정기적으로 업데이트되나, 신발 스펙·가격·판매 여부는 변경될 수 있습니다.</li>
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">3. 추천 알고리즘 근거</h2>
        <p className="text-sm leading-relaxed text-gray-700 mb-3">
          {/* 2026-10-06: 「다음 학술 논문을 참고하여 설계」 → 논문마다 알고리즘에서 맡는 역할이 달라 나눠 적었다.
              Malisoux 2020 을 「쿠셔닝 경도와 체중」 근거로 걸어 두고 반대 방향으로 쓰고 있었다(recommend.ts v4). */}
          추천 순서는 고른 조건과 맞는지(발볼·용도·예산)와, 연구로 확인한 몇 가지 점수로 정합니다.
          근거를 찾지 못한 점수는 2026-11-23에 모두 0점으로 바꿨습니다. 추천 결과를 절대적 기준으로 삼지 마세요.
        </p>
        <p className="text-sm font-medium text-gray-700 mb-1">점수에 쓰는 연구</p>
        <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside mb-3">
          <li>Malisoux et al. (2016) Br J Sports Med — 모션컨트롤화 시험. 발이 안쪽으로 쏠리는 사람에서 부상 위험이 낮았음 → 평발을 고르면 안정화 신발을 조금 먼저 보여 줌</li>
          <li>Willems et al. (2021) J Orthop Sports Phys Ther — 같은 시험의 2차 분석</li>
          <li>Malisoux et al. (2016) Am J Sports Med — 앞뒤 굽 차이 10·6·0mm 시험. 가끔 뛰는 사람은 낮은 굽, 꾸준히 뛰는 사람은 높은 굽에서 위험이 낮았음(하위 집단) → 달려 온 기간에 맞는 굽 차이의 신발을 조금 먼저 보여 줌</li>
          {/* 2026-12-26 아래 목록에서 옮김. 전 문장 「딱딱한 신발은 체중과 무관하게 위험했고」는 초록과 달랐다 — 초록에서 위험이 뚜렷하게 높았던 것은 가벼운 쪽(1.80배, 1.09–2.98)이고 무거운 쪽(1.23배, 0.75–2.03)은 뚜렷하지 않았다 */}
          <li>Malisoux et al. (2020) Am J Sports Med — 체중이 가벼운 러너는 푹신한 신발에서 부상이 적었음 → 가벼운 체중을 고르면 푹신한 신발을 조금 먼저 보여 줌</li>
          <li>Buldt &amp; Menz (2018) J Foot Ankle Res — 발 폭에 안 맞는 신발이 발 통증과 관련 → 넓은 발볼을 고르면 앞쪽이 넓은 신발을 먼저 보여 줌</li>
        </ul>
        <p className="text-sm font-medium text-gray-700 mb-1">점수에 쓰지 않는 이유가 된 연구</p>
        <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside mb-3">
          <li>Richards et al. (2009) Br J Sports Med — 발 타입별 처방을 지지하는 연구를 찾지 못한 고찰(2009년 기준)</li>
          <li>Knapik et al. (2009) J Strength Cond Res — 발 모양에 맞춰 신발을 골라도 부상이 줄지 않은 시험 → 발 모양 맞춤 가점을 없앰</li>
          <li>Wunderlich &amp; Cavanagh (2001) Med Sci Sports Exerc — 남녀 발 모양이 다르다는 측정 연구로 착용감은 시험하지 않음 → 여성 전용 틀이라고 먼저 보여 주지 않고, 여성에게는 여성판을 보여 줌</li>
          <li>Bolliger et al. (2026) Sports Med Open — 느린 속도에서도 카본화의 산소 비용이 낮았음 → 처음 달리는 사람에게도 카본화를 뒤로 미루지 않음</li>
        </ul>
        <p className="text-sm font-medium text-gray-700 mb-1">고른 값과 맞는지 보는 점수(연구가 아니라 선택)</p>
        <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
          <li>고른 발볼에 맞는 폭이 있는지, 고른 용도에 맞는지, 예산 안인지</li>
          <li>고르는 규칙: 점수 → 같으면 예산을 고른 경우 정가 낮은 순, 예산이 「상관없음」이면 정가 높은 순(같은 정도로 맞으면 상위 모델 먼저), 상위 4켤레는 브랜드가 겹치지 않게, 평발이면 안정화 최대 3켤레 + 중립 1켤레 (2026-11-23 변경)</li>
          <li>막 시작한 단계는 예산을 고르지 않아도 점수가 같으면 정가 낮은 순이에요 (2026-12-16 변경)</li>
          <li>추천 4켤레는 지금 나와 있는 모델로 채워요. 조건(발볼·용도·예산)에 맞는 지금 모델이 4켤레보다 적을 때만 이전 세대를 뒤에 붙여요. 이전 세대는 신발 목록과 상세 페이지에서 볼 수 있어요 (2026-12-16 변경)</li>
          <li>「좋아하는 신발 느낌」을 고르면, 점수가 같은 신발 중 고른 느낌(푹신 · 단단 · 두꺼움 · 얇음)에 맞는 신발을 먼저, 가벼움을 고르면 270mm로 잰 무게가 가벼운 신발을 먼저 보여 드려요. 점수 자체는 바뀌지 않아요 (2026-12-16 변경)</li>
          <li>「조건에 맞는 신발 더 보기」는 같은 순서의 다음 4켤레예요 (2026-12-16 변경)</li>
          <li>공식 판매처 목록에서 보이지 않는 신발은 추천하지 않고, 신발 목록에서는 맨 뒤에 둬요. 상세 페이지에는 정보로 그대로 있어요 (2026-12-16 변경)</li>
          <li>용도를 고르지 않으면 일상 · 장거리 · 빠른 훈련 · 대회용을 한 켤레씩 보여 드려요. 막 시작한 단계는 대회 자리에 일상용을 한 켤레 더 보여 드려요 (2026-12-16 변경)</li>
          <li>막 시작한 단계를 고르고 용도를 고르지 않으면, 대회 전용 신발은 상위 4켤레에서 빼요. 남는 신발이 2켤레보다 적으면 빼지 않아요 (2026-12-16 변경)</li>
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">4. 추천 순서와 광고</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          추천 결과는 입력된 신체 데이터와 알고리즘 점수만을 기반으로 합니다.
          <strong>어떤 브랜드도 돈을 내고 순위를 올릴 수 없습니다.</strong>
          특정 브랜드를 우대하거나 배제하지 않습니다.
        </p>
        <p className="text-sm leading-relaxed text-gray-700 mt-3">
          {/* 2026-10-06: 「어떠한 금전적 대가도 받지 않습니다」였다. 2026-09-08 부터 쿠팡 파트너스 링크를
              운영 중이라(lib/shoes/affiliate.ts) 이 조항 스스로 약속한 「도입하면 갱신」을 지키지 않고 있었다. */}
          2026년 9월부터 일부 신발의 쿠팡 링크를 <strong>쿠팡 파트너스 제휴 링크</strong>로 운영합니다.
          이 링크를 통해 구매가 이뤄지면 일정액의 수수료를 받을 수 있으며, 해당 페이지 상단에 그 사실을 고지합니다.
          브랜드·판매자로부터 받는 협찬이나 광고비는 없습니다.
          제휴 여부는 <strong>추천 점수 계산에 들어가지 않습니다.</strong>
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">5. 구매 책임</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          본 서비스에서 제공하는 구매 링크는 사용자 편의를 위한 것이며, 실제 구매는 해당 쇼핑몰의
          약관을 따릅니다. 구매·배송·환불 등 거래 관련 문제는 해당 판매자에게 직접 문의하세요.
          본 서비스는 외부 쇼핑몰과의 거래에 관여하지 않습니다.
        </p>
        {/* 2026-11-10 운영자: 공식몰이 아닌 곳으로 연결하는 신발이 늘어(호카·브룩스 등) 가품 우려를 따로 적는다 */}
        <p className="mt-3 text-sm leading-relaxed text-gray-700">
          브랜드 공식몰이 아닌 판매처(오픈마켓, 리셀 플랫폼, 가격비교로 연결된 쇼핑몰 등)에서 판매하는 상품의 정품 여부, 상태,
          교환·환불은 해당 판매처와 판매자의 책임입니다. 본 서비스는 그 상품을 직접 확인하거나 보증하지 않습니다.
          정품 보장이 필요하면 브랜드 공식몰이나 공식 판매처에서 구매하시기 바랍니다.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">6. 개인정보</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          추천 계산은 사용자의 브라우저에서 처리됩니다. 추천기에서 고른 답(키·체중은 구간 값)과 추천된 신발은
          이름·IP 없이 통계로 모으며, 추천기 화면의 「통계에 포함하지 않기」로 끌 수 있습니다.
          모으는 칸과 보관 기간은 <a href="/privacy" className="underline">개인정보 처리방침</a>에 적었습니다.
        </p>
      </section>

      {/* 2026-12-24 초안 — 커뮤니티 문구는 운영자 확인 필요 */}
      <section className="mb-10">
        <h2 className="text-base font-semibold text-gray-900 mb-3">7. 커뮤니티</h2>
        <ul className="text-sm leading-relaxed text-gray-700 space-y-2 list-disc list-inside">
          <li>글과 답글의 내용은 쓴 사람의 책임입니다. 부상·통증 이야기는 경험 공유이며 진단이나 치료를 대신하지 않습니다.</li>
          <li>정해 둔 욕설 낱말은 자동으로 가려져 올라갑니다. 그 밖의 글은 쓰는 즉시 보입니다.</li>
          <li>혐오·비하, 협박, 다른 사람의 개인정보, 광고, 도배는 운영자가 확인한 뒤 지울 수 있습니다. 글과 답글의 신고 단추로 알려 주세요. 신고만으로 글이 사라지지는 않습니다.</li>
          <li>글과 답글은 쓸 때 넣은 비밀번호로 지웁니다. 비밀번호를 잊으면 직접 지울 수 없습니다.</li>
          <li>지운 글은 화면에서 사라지며, 원문과 IP의 보관은 <a href="/privacy" className="underline">개인정보 처리방침</a>을 따릅니다.</li>
        </ul>
      </section>

      <section>
        <h2 className="text-base font-semibold text-gray-900 mb-3">8. 약관 변경</h2>
        <p className="text-sm leading-relaxed text-gray-700">
          본 약관은 서비스 운영 상황에 따라 사전 고지 없이 변경될 수 있습니다.
          변경된 약관은 페이지 상단의 업데이트 일자를 기준으로 효력이 발생합니다.
          본 서비스를 계속 이용하면 변경된 약관에 동의한 것으로 간주합니다.
        </p>
      </section>

      <div className="mt-12 pt-6 border-t border-gray-100 text-xs text-gray-400">
        <p>본 사이트는 의료기기나 의료서비스가 아닌 정보 제공 서비스입니다.</p>
        <p className="mt-1">문의: 뛰다가아메리카노 운영팀</p>
      </div>
    </main>
  );
}
