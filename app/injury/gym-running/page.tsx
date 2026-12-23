import type { Metadata } from "next";
import Link from "next/link";
import FaqSection, { type FaqItem } from "@/components/FaqSection";
import ArticleJsonLd from "@/components/ArticleJsonLd";
import ArticleMeta, { AuthorNote } from "@/components/ArticleMeta";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import TableOfContents from "@/components/TableOfContents";
import { Lead, P, H2, H3, Warn, Num, KeyPoints, Steps, OneLine, Caveat, Sources, Src, Ref } from "@/components/guide/Read";
import { pageUrl } from "@/lib/site";

/**
 * 헬스장 러닝 트레이닝 (2026-12-23 신설)
 *
 * 운영자가 정한 것: 제목 · 목적 3개의 이름(체지방 감소 / 심폐 지구력 향상 / 인터벌 트레이닝) · 루틴 8개
 * 근거 판정: docs/판정/gym-running.jsonl — 효과 문장은 거기서 본문까지 확인한 것(등급 1~3)만 쓴다
 *
 * 뺀 것 (2026-12-23)
 *   · 경사 인터벌: 오르막 시험을 모아도 심폐 지구력이 뚜렷하게 오르지 않았다(PMID 42536523)
 *   · 초급·중급·상급 딱지: 종류별 수준을 정한 논문이나 지침을 못 찾았다
 *   · 인터벌은 스피드를 올리는 훈련이라는 줄: 심폐 지구력도 오른다(PMID 37927356 · 32485945)
 *   · 템포 달리기의 효과: 본문을 연 연구가 없다. 확인하면 채운다(PMID 17414804)
 *   · 어느 훈련이 체지방을 더 줄이는지, 경사가 평지보다 더 줄이는지: 근거를 못 찾았다
 * 구성 값의 출처: 경사 걷기 = 국내 매체 기사 · 걷기-달리기 8번 = lib/guide/walkRun.ts A단계 ·
 *   나머지 = 운영자가 러닝 매체와 코치 글에서 고른 값 · 앞뒤 10분 = training-types 와 같은 사이트 기준
 */

const PAGE_URL = pageUrl("/injury/gym-running");
const TITLE = "헬스장 러닝 트레이닝";
const DESC =
  "러닝머신에서 체지방 감소, 심폐 지구력 향상, 인터벌 트레이닝을 할 때 몇 분을 어떻게 걷고 뛰는지 8가지로 나눠 담았어요. 연구에서 확인된 효과만 적었어요.";

export const metadata: Metadata = {
  title: `${TITLE} | 뛰다가 아메리카노`,
  description: DESC,
  alternates: { canonical: "/injury/gym-running" },
};

const FAQ: FaqItem[] = [
  {
    q: "경사를 올리면 체지방이 더 빠지나요?",
    a: "평지보다 더 빠진다는 연구는 찾지 못했어요. 경사를 올리면 같은 속도로 걸어도 **운동이 세져요**. 평지가 편해졌을 때 경사를 조금씩 올려 보세요.",
  },
  {
    q: "처음인데 인터벌부터 해도 되나요?",
    a: "가벼운 러닝부터 권해요. 인터벌은 빠르게 뛰고 쉬기를 번갈아 하는 훈련이에요. 대화가 되는 속도로 **30분을 꾸준히** 뛸 수 있을 때 **주 한 번**부터 넣어 보세요.",
  },
  {
    q: "식사는 그대로 두고 운동만 해도 체중이 줄어요?",
    a: "줄었다는 시험이 있어요. 과체중이거나 비만인 18~30세가 평소대로 먹으면서 러닝머신에서 걷기와 조깅을 했어요. **주 5회, 10개월** 이어 간 결과이고, 한 번에 **400~600kcal**를 쓰는 양이었어요.",
  },
];

const linkCls = "text-emerald-700 underline";
const td = "break-keep px-2 py-2 align-top";

/** 훈련 한 가지의 순서표 — 위에서 아래로 따라 하면 되는 순서다 */
function Plan({ rows }: { rows: { part: string; time: string; how: string }[] }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full border-collapse text-base">
        <thead>
          <tr className="bg-gray-100 text-left text-sm">
            <th className="p-2.5">순서</th>
            <th className="whitespace-nowrap p-2.5">시간·거리</th>
            <th className="p-2.5">세기</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.part} className="border-t border-gray-100">
              <td className={`${td} whitespace-nowrap font-medium text-gray-900`}>{r.part}</td>
              <td className={`${td} whitespace-nowrap tabular-nums text-gray-800`}>{r.time}</td>
              <td className={`${td} text-gray-600`}>{r.how}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function GymRunningPage() {
  return (
    <>
      <ArticleJsonLd headline={TITLE} description={DESC} url={PAGE_URL} datePublished="2026-12-23" />
      <BreadcrumbJsonLd
        trail={[
          ["러닝 가이드", "/injury"],
          ["헬스장 러닝 트레이닝", "/injury/gym-running"],
        ]}
      />
      <main>
      <article className="mx-auto max-w-2xl px-5 py-10 text-gray-800">
        <Link href="/injury" className="mb-5 inline-block text-sm text-emerald-600 hover:underline">
          ← 러닝 가이드
        </Link>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">훈련 방법 · 러닝머신</span>
        </div>
        <h1 className="break-keep text-[28px] font-bold leading-tight text-gray-900">{TITLE}</h1>
        <ArticleMeta href="/injury/gym-running" compact checked={11} />

        <KeyPoints
          items={[
            <><strong>체지방 감소</strong>는 경사 걷기나 걷기-달리기로 해요. 하루가 아니라 일주일 합계를 채워요.</>,
            <><strong>심폐 지구력 향상</strong>은 가벼운 러닝부터 시작해요. 익숙해지면 장거리 달리기와 템포 달리기로 넘어가요.</>,
            <><strong>인터벌 트레이닝</strong>은 심폐 지구력도 올려요. 인터벌은 빠르게 뛰고 쉬기를 번갈아 하는 훈련이에요.</>,
          ]}
        />

        <Lead>
          러닝머신에 올라갔는데 뭘 눌러야 할지 모르겠다면, 목적부터 고르세요. 목적이 정해지면 걸을지 뛸지, 얼마나 할지도
          정해져요.
        </Lead>

        <TableOfContents
          items={[
            { id: "fat", label: "체지방 감소" },
            { id: "endurance", label: "심폐 지구력 향상" },
            { id: "interval", label: "인터벌 트레이닝" },
            { id: "speed", label: "속도 맞추기" },
          ]}
        />

        {/* ── 1 ─────────────────────────────────────────── */}
        <h2 id="fat" className={H2}>
          <Num n={1} />체지방 감소, 어떤 훈련을 하나요?
        </h2>
        <P>
          <strong>걷기만 할 거면 경사 걷기, 조금 뛰고 싶으면 걷기-달리기를 골라 보세요.</strong> 둘 중 이어 갈 수 있는 걸로
          하면 돼요.
        </P>
        <P>
          체지방은 한 번이 아니라 <strong>일주일 합계</strong>로 봐요. 과체중이거나 비만인 어른들의 시험 116편을 모아 보니,
          체지방이 뚜렷하게 줄려면 일주일에 150분 넘게 필요할 수 있었어요. 30분씩 5번이 150분이에요.
        </P>

        <h3 id="incline-walk" className={`${H3} scroll-mt-20`}>경사 걷기는 오르막을 20~30분</h3>
        <Plan
          rows={[
            { part: "준비 걷기", time: "5분", how: "경사 0~2%, 시속 3~4km" },
            { part: "오르막 걷기", time: "20~30분", how: "경사 3~6%, 시속 4~5km" },
            { part: "끝 걷기", time: "5분", how: "천천히" },
          ]}
        />
        <P>
          걷기만 해도 배 쪽 지방이 줄었다는 작은 시험이 있어요. 비만인 여성 20명을 둘로 나눠 한쪽만 12주 동안 주 3회, 한 번에
          50~70분 걷게 했어요.
        </P>
        <P>
          경사를 올리면 같은 속도로 걸어도 운동이 세져요. 경사 8%로 걸을 때 심박수와 산소를 쓰는 양이 평지보다 높았어요.
        </P>
        <P>
          <strong>몸무게 70kg인 사람이 경사 6%, 시속 5km로 30분 걸으면 약 219kcal</strong>예요. 쉬고 있을 때 쓰는 열량도
          들어간 값이에요.
        </P>
        <Caveat>
          지방이 줄었다는 시험은 경사 없이 걸었어요. 경사가 평지보다 체지방을 더 줄이는지는 찾지 못했어요. 순서표는{" "}
          <a href="https://lady.khan.co.kr/health/article/202610020700031" target="_blank" rel="noopener noreferrer" className="underline">국내 매체 기사</a>에
          나온 예예요.
        </Caveat>

        <h3 id="walk-run" className={`${H3} scroll-mt-20`}>걷기-달리기는 1분 달리고 2분 걷기</h3>
        <Plan
          rows={[
            { part: "준비 걷기", time: "5분", how: "편하게" },
            { part: "달리기", time: "1분씩 6~8번", how: "말이 편하게 나옴" },
            { part: "사이 걷기", time: "2분씩", how: "숨이 돌아오게" },
            { part: "끝 걷기", time: "5분", how: "천천히" },
          ]}
        />
        <P>
          러닝머신에서 걷기와 조깅을 함께 한 시험에서 체중이 줄었어요. 과체중이거나 비만인 18~30세가 식사를 바꾸지 않고 주 5회,
          10개월 이어 간 결과예요.
        </P>
        <Caveat>
          걷기와 조깅을 섞은 연구이고, 1분 달리고 2분 걷는 이 순서를 시험한 연구는 아니에요. 6번은 코치 글에 나온 예이고, 8번은{" "}
          <Link href="/injury/start-running#progression" className="underline">처음 달리기 글</Link>의 첫 단계와 같아요.
        </Caveat>

        <OneLine>한 번에 많이 하기보다 이어 갈 수 있는 걸 골라 일주일 합계를 채워요.</OneLine>

        {/* ── 2 ─────────────────────────────────────────── */}
        <h2 id="endurance" className={H2}>
          <Num n={2} />심폐 지구력 향상, 어떤 훈련을 하나요?
        </h2>
        <P>
          <strong>가벼운 러닝부터 하고, 편해지면 시간을 늘려 보세요.</strong> 심폐 지구력은 심장과 폐가 산소를 보내 오래
          움직이게 하는 힘이에요.
        </P>

        <h3 id="easy" className={`${H3} scroll-mt-20`}>가벼운 러닝(쉬운 달리기)은 이어서 20분</h3>
        <Plan
          rows={[
            { part: "준비 걷기", time: "5분", how: "편하게" },
            { part: "이어 달리기", time: "20분", how: "말이 편하게 나옴" },
            { part: "끝 걷기", time: "5분", how: "천천히" },
          ]}
        />
        <P>
          운동하지 않던 어른도 달리기를 이어 가면 심장과 폐가 산소를 쓰는 능력이 올라요. 여러 시험을 모아 본 결과이고, 참가자는
          평균 일주일에 2.3시간 달렸어요.
        </P>
        <Caveat>20분은 러닝 매체와 코치 글에 나온 예예요. 편해지면 달리는 시간을 조금씩 늘려 보세요.</Caveat>

        <h3 id="long" className={`${H3} scroll-mt-20`}>장거리 달리기(LSD)는 쉬운 속도로 60분</h3>
        <Plan rows={[{ part: "이어 달리기", time: "60분", how: "말이 편하게 나옴" }]} />
        <P>
          처음부터 60분을 채우지 않아도 돼요. 운동하지 않던 30~50세 남성들의 시험에서는{" "}
          <strong>한 번에 35분부터 90분까지, 16주에 걸쳐</strong> 늘렸어요. 가볍게 이어 달린 사람들의 산소를 쓰는 능력이 평균
          10.6% 올랐어요.
        </P>
        <Caveat>
          60분은 이 범위 안에서 고른 예예요. 거리를 얼마나 늘릴지는{" "}
          <Link href="/injury/training-types#long" className="underline">훈련 종류 글</Link>에 있어요.
        </Caveat>

        <h3 id="tempo" className={`${H3} scroll-mt-20`}>템포 달리기(템포런)는 말이 끊기기 시작하는 속도로 20분</h3>
        <Plan
          rows={[
            { part: "준비 달리기", time: "10분", how: "말이 편하게 나옴" },
            { part: "템포 달리기", time: "20분", how: "말이 끊기기 시작함" },
            { part: "끝 달리기", time: "10분", how: "말이 편하게 나옴" },
          ]}
        />
        <P>대화가 되는 속도로 30분을 꾸준히 뛸 수 있을 때 넣기를 권해요. 중간에 쉬지 않고 이어서 달려요.</P>
        <Caveat>
          20분은 러닝 매체와 코치 글에 나온 예이고, 앞뒤 10분은 저희가 정한 기준이에요. 템포 달리기의 효과는 아직 연구 본문을
          확인하지 못해서 비워 뒀어요.
        </Caveat>

        <OneLine>말이 편하게 나오는 속도로 오래 뛰는 시간을 먼저 늘려요. 템포 달리기는 그다음이에요.</OneLine>

        {/* ── 3 ─────────────────────────────────────────── */}
        <h2 id="interval" className={H2}>
          <Num n={3} />인터벌 트레이닝, 어떻게 하나요?
        </h2>
        <P>
          <strong>말이 거의 안 나올 만큼 빠르게 뛰고, 쉬고, 다시 뛰어요.</strong> 대화가 되는 속도로 30분을 꾸준히 뛸 수 있을 때
          주 한 번부터 넣기를 권해요.
        </P>
        <P>
          인터벌은 심폐 지구력도 올려요. 과체중이거나 비만인 어른들의 시험을 모아 보니, 쉬지 않고 이어서 운동한 사람들보다 산소를
          쓰는 능력이 조금 더 올랐어요.
        </P>
        <Caveat>달리기와 자전거 시험을 함께 모은 결과예요.</Caveat>

        <h3 id="km1" className={`${H3} scroll-mt-20`}>1km 인터벌은 5번, 사이에 2분 조깅</h3>
        <Plan
          rows={[
            { part: "준비 달리기", time: "10분", how: "말이 편하게 나옴" },
            { part: "빠르게", time: "1km씩 5번", how: "말이 거의 안 나옴" },
            { part: "사이 조깅", time: "2분씩", how: "숨이 돌아오게" },
            { part: "끝 달리기", time: "10분", how: "말이 편하게 나옴" },
          ]}
        />

        <h3 id="m400" className={`${H3} scroll-mt-20`}>400m 인터벌은 6~8번, 사이에 1분 30초 조깅</h3>
        <Plan
          rows={[
            { part: "준비 달리기", time: "10분", how: "말이 편하게 나옴" },
            { part: "빠르게", time: "400m씩 6~8번", how: "말이 거의 안 나옴" },
            { part: "사이 조깅", time: "1분 30초씩", how: "숨이 돌아오게" },
            { part: "끝 달리기", time: "10분", how: "말이 편하게 나옴" },
          ]}
        />
        <Caveat>
          1km와 400m 순서표는 러닝 매체와 코치 글에 나온 예예요. 그 거리와 횟수를 시험한 연구는 찾지 못했어요. 앞뒤 10분은 저희가
          정한 기준이에요.
        </Caveat>

        <h3 id="sprint" className={`${H3} scroll-mt-20`}>30초 전력은 4~6번, 사이에 3분 쉬기</h3>
        <Plan
          rows={[
            { part: "준비 달리기", time: "10분", how: "말이 편하게 나옴" },
            { part: "전력 달리기", time: "30초씩 4~6번", how: "말이 거의 안 나옴" },
            { part: "사이 걷기", time: "3분씩", how: "숨이 돌아오게" },
            { part: "끝 걷기", time: "5분", how: "천천히" },
          ]}
        />
        <P>
          젊은 어른 25명을 나눈 시험에서 30초 전력을 8주 동안 주 3회 하자 산소를 쓰는 능력과 60m 달리기 기록이 함께 좋아졌어요.
          30~60분씩 이어 달린 사람들도 둘 다 좋아졌어요.
        </P>
        <Warn title="30초 전력은 가장 나중에 해 보세요">
          이 시험에서 가벼운 부상을 입은 3명이 모두 30초 전력을 한 사람들이었어요(1명은 훈련과 관계없는 부상). 연구는 러닝머신이
          아니라 약한 오르막길에서 했어요. 그래서 러닝머신에서 시속 몇 km로 달릴지는 적지 않았어요.
        </Warn>
        <Caveat>
          연구에서는 5번으로 시작해 10번까지 늘렸어요. 4~6번은{" "}
          <Link href="/injury/training-types#interval" className="underline">훈련 종류 글</Link>과 같은 저희 기준이에요.
        </Caveat>

        <OneLine>인터벌은 심폐 지구력도 함께 올려요. 쉬운 달리기가 편해진 다음에 주 한 번부터 넣어요.</OneLine>

        {/* ── 4 ─────────────────────────────────────────── */}
        <h2 id="speed" className={H2}>
          <Num n={4} />러닝머신 속도는 어떻게 맞추나요?
        </h2>
        <P>
          <strong>달리면서 한 문장을 소리 내어 말해 보세요.</strong> 이걸 말하기 테스트라고 해요. 운동이 얼마나 센지 가늠하는
          믿을 만한 방법이에요.
        </P>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-base">
            <thead>
              <tr className="bg-gray-100 text-left text-sm">
                <th className="p-2.5">말해 보면</th>
                <th className="p-2.5">맞는 훈련</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-100">
                <td className={`${td} font-medium text-gray-900`}>말이 편하게 나옴</td>
                <td className={`${td} text-gray-600`}>걷기-달리기, 가벼운 러닝, 장거리 달리기</td>
              </tr>
              <tr className="border-t border-gray-100">
                <td className={`${td} font-medium text-gray-900`}>말이 끊기기 시작함</td>
                <td className={`${td} text-gray-600`}>템포 달리기</td>
              </tr>
              <tr className="border-t border-gray-100">
                <td className={`${td} font-medium text-gray-900`}>말이 거의 안 나옴</td>
                <td className={`${td} text-gray-600`}>1km, 400m, 30초 전력</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Steps
          items={[
            { t: "준비 시간에는 느리게 시작해요.", d: "걷기나 쉬운 달리기로 몸을 풀어요." },
            { t: "속도를 조금 올리고 한 문장을 말해 봐요.", d: "표에서 고른 훈련과 맞으면 그대로 가요." },
            { t: "말이 더 안 나오면 속도를 내려요.", d: "숫자보다 말이 나오는 정도가 먼저예요." },
          ]}
        />
        <P>
          훈련마다 더 자세한 설명은 <Link href="/injury/training-types" className={linkCls}>훈련 종류 글</Link>에 있어요. 달리다가
          아프면 <Link href="/injury/start-running#pain" className={linkCls}>멈춰야 할 신호</Link>를 먼저 보세요.
        </P>

        <OneLine>러닝머신 숫자보다 말이 나오는 정도로 속도를 맞춰요.</OneLine>

        <div className="mt-14">
          <FaqSection items={FAQ} />
        </div>

        <Sources>
          <Src n={1}>
            <strong>Jayedi et al. (2024)</strong> 과체중·비만 성인 6,880명, 시험 116편을 모았어요. 일주일 운동 시간이 30분 늘 때마다 체중이 0.52kg, 체지방률이 0.37%포인트 더 줄었고, 뚜렷하게 줄려면 중간 세기 이상으로 일주일에 150분 넘게 필요할 수 있다고 봤어요. 유산소 운동 전체를 합친 값이에요.
            <Ref>JAMA Netw Open 7(12):e2452185 · <a href="https://pubmed.ncbi.nlm.nih.gov/39724371/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={2}>
            <strong>Donnelly et al. (2013)</strong> 과체중·비만 18~30세 141명을 나눈 시험이에요. 러닝머신 걷기와 조깅을 주 5회, 10개월 했고 한 번에 400kcal를 쓴 사람들은 평균 3.9kg, 600kcal를 쓴 사람들은 평균 5.2kg 줄었어요.
            <Ref>Obesity 21(3):E219-28 · <a href="https://pubmed.ncbi.nlm.nih.gov/23592678/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={3}>
            <strong>Hong et al. (2014)</strong> 체질량지수 25 이상인 여성 20명을 둘로 나눈 시험이에요. 12주 동안 주 3회, 50~70분 걸은 사람들의 배 피하지방과 내장지방이 줄었어요. 경사는 쓰지 않았어요.
            <Ref>J Exerc Nutrition Biochem 18(3):277-85 · <a href="https://pubmed.ncbi.nlm.nih.gov/25566464/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={4}>
            <strong>Magal et al. (2022)</strong> 건강한 성인 21명이 경사 0%, 4%, 8%에서 15분씩 걸었어요. 산소를 쓰는 양은 4%와 8%에서, 심박수는 8%에서 평지보다 뚜렷하게 높았어요. 체지방은 재지 않았어요.
            <Ref>Int J Exerc Sci 15(2):113-124 · <a href="https://pubmed.ncbi.nlm.nih.gov/36895797/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={5}>
            <strong>Hespanhol Junior et al. (2015)</strong> 운동하지 않던 어른의 달리기 시험 49편을 살폈어요. 달리기를 이어 간 사람들의 최대산소섭취량이 올랐어요. 평균 주 3.7회, 2.3시간이었고 걷기를 섞은 프로그램도 들어 있어요.
            <Ref>Sports Med 45(10):1455-68 · <a href="https://pubmed.ncbi.nlm.nih.gov/26178328/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={6}>
            <strong>Kemmler et al. (2014)</strong> 운동하지 않던 30~50세 남성 81명, 16주 시험이에요. 최대심박수의 65~75%로 이어 달린 사람들의 최대산소섭취량이 10.6%, 센 달리기를 한 사람들은 15.6% 올랐고 둘의 차이는 뚜렷하지 않았어요.
            <Ref>Biomed Res Int 843095 · <a href="https://pubmed.ncbi.nlm.nih.gov/24738073/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={7}>
            <strong>Kramer et al. (2023)</strong> 과체중·비만 성인의 시험 11편을 모았어요. 인터벌을 한 사람들의 최대산소섭취량이 이어서 운동한 사람들보다 조금 더 올랐고, 체지방률은 더 줄지 않았어요.
            <Ref>J Exerc Sci Fit 21(4):385-394 · <a href="https://pubmed.ncbi.nlm.nih.gov/37927356/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={8}>
            <strong>Litleskare et al. (2020)</strong> 젊은 성인 25명, 8주 시험이에요. 30초 전력 5~10번(사이 3분)과 30~60분 이어 달리기를 비교했고 최대산소섭취량이 5.5%와 3.8% 올랐어요. 둘의 차이는 뚜렷하지 않았어요.
            <Ref>Int J Environ Res Public Health 17(11):3865 · <a href="https://pubmed.ncbi.nlm.nih.gov/32485945/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={9}>
            <strong>Reed &amp; Pipe (2014)</strong> 말하기 테스트는 타당하고 믿을 만한 강도 기준이에요.
            <Ref>Curr Opin Cardiol 29(5):475-80 · <a href="https://pubmed.ncbi.nlm.nih.gov/25010379/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={10}>
            <strong>Jang et al. (2020)</strong> 열량 계산에 쓴 미국스포츠의학회 걷기 식이 표 1에 있어요. 심장병 환자에서는 이 식이 실제보다 높게 나왔어요.
            <Ref>J Clin Med 9(6):1889 · <a href="https://pubmed.ncbi.nlm.nih.gov/32560313/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
          <Src n={11}>
            <strong>Hata et al. (2024)</strong> 산소 1L를 쓰면 5kcal로 바꿔 계산했어요. 이 글의 열량 계산도 같아요.
            <Ref>Front Sports Act Living 6:1522214 · <a href="https://pubmed.ncbi.nlm.nih.gov/39867647/" target="_blank" rel="noopener noreferrer">PubMed</a></Ref>
          </Src>
        </Sources>

        <AuthorNote />

        <p className="mt-4 break-keep text-xs leading-5 text-gray-400">
          이 글은 일반적인 정보이고 의사의 진단이나 치료를 대신하지 않아요. 통증이 계속되면 전문의와 상담하세요.
        </p>
      </article>
      </main>
    </>
  );
}
