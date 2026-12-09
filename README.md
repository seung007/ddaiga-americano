# 뛰다가 아메리카노

러닝화 고르기, 부상 정보, 대회 일정, 달리기 코스를 한곳에 모은 러닝 정보 사이트입니다.
혼자 기획하고 만들어 실제로 운영하고 있습니다.

- 사이트: https://ddaiga-americano.vercel.app
- 만든 사람: 조승현 ([GitHub](https://github.com/seung007) · [블로그](https://mynote46175.tistory.com/))

## 한눈에 (2026-12 기준)

| 항목 | 값 |
|---|---|
| 러닝화 | 172종 수록, 그중 140종을 추천에 사용 |
| 공식몰 정가 | 92종을 매일 자동 확인 (공식몰 8곳) |
| 맞춤 추천 | 발볼·용도·예산과 논문 근거 3가지로 4켤레 |
| 러닝 가이드 | 31편, 글마다 근거 논문을 밝힘 |
| 반영 전 자동 검사 | 27개 + 빌드 |

## 구조

세 저장소로 나눠 맡깁니다. 수집기나 원장 서버가 멈춰도 사이트는 마지막으로 검사를 통과한 데이터로 계속 동작합니다.

```
ddaiga-pipeline (Python, 비공개)     ddaiga-ledger (Spring Boot, 비공개)     ddaiga-americano (Next.js, 이 저장소)
 공식몰·대회 일정 매일 수집      →    수집 회차 원문 기록 (PostgreSQL)
            └──────── 검사 27개 + 빌드를 통과한 JSON 만 ───────────────→   화면에 보여 주기
```

| 저장소 | 맡는 일 |
|---|---|
| ddaiga-pipeline | 공식몰 8곳과 대회 사이트에서 정가·대회 일정을 매일 수집합니다. robots.txt를 지키고, 반영 전에 이 저장소의 검사와 빌드를 돌려 통과한 값만 올립니다 |
| ddaiga-ledger | 수집 회차의 원문과 「상품 ↔ 신발」 연결을 받아 PostgreSQL에 기록합니다. 지금은 수집기와 함께 도는 그림자 단계이고, 판정 규칙은 아직 Python에 있습니다 |
| ddaiga-americano | 커밋된 JSON으로 화면을 만듭니다. 링크·인용·대회 일정·사진 등을 `npm run check`로 검사합니다 |

## 사용자 요청으로 넣은 기능

홍보 글에 달린 요청을 받아 기능을 더했습니다.

| 받은 요청 | 반영한 것 |
|---|---|
| 신발 종류가 더 다양했으면 좋겠다 | 러닝화 172종으로 늘리고, 공식몰 정가를 매일 자동으로 확인 |
| 마라톤 같은 대회 일정을 보고 싶다 | 대회 일정 페이지를 만들고 일정 수집을 자동화 |
| 내 조건에 맞는 신발을 알고 싶다 | 발볼·용도·예산을 고르면 4켤레를 근거와 함께 추천 |

## 가이드 글을 만드는 방법

- 주제는 러닝 오픈채팅에서 그 걱정을 말한 **사람 수**를 세어 고릅니다. 제목도 사람들이 실제로 쓰는 말로 정합니다.
- AI 초안은 문장마다 출처 원문과 대조합니다. 판정자 2개(서로 분리)와 규칙 검사(숫자·서지)를 돌려, 두 판정자가 모두 걸면 문장을 지우고 하나만 걸면 사람이 확인합니다.
- AI 초안으로 쓴 4편 모두 사람이 확인한 뒤 게시했습니다.

## 주요 기능

| 페이지 | 내용 |
|---|---|
| `/shoe-finder` | 몇 가지 질문에 답하면 맞는 러닝화 4켤레를 추천 |
| `/shoes`, `/compare`, `/tier-list` | 러닝화 정보, 두 신발 비교, 용도별 정리 |
| `/injury` | 러닝 가이드와 부상 정보, 근거 논문 |
| `/races` | 국내 마라톤과 러닝 대회 일정 |
| `/courses` | 한강 러닝 코스 |
| `/tools` | 페이스 계산, 30분 달리기 계획, 신발 수명, 신발 좌우 확인 |
| `/community` | 러너 게시판 (Supabase 로그인) |

## 기술 스택

| 분야 | 기술 |
|---|---|
| 프론트엔드 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| 데이터와 로그인 | Supabase |
| 수집 (비공개 저장소) | Python, GitHub Actions |
| 데이터 원장 (비공개 저장소) | Java 17, Spring Boot, PostgreSQL, Flyway |
| 배포와 분석 | Vercel, Google Analytics 4 |
| 검사 | Node.js 스크립트, GitHub Actions |

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # 검사 전체를 한 번에 실행
```

`.env.local`에 아래 값을 넣어야 로그인과 분석이 동작합니다.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_GA_ID=
```
