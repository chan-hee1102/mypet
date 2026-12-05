import './globals.css';
import './board.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { SITE } from '@/lib/site';
import ContactWidget from '@/components/ContactWidget';
import { Analytics } from '@vercel/analytics/react';
import { Suspense } from 'react';
import VisitTracker from '@/components/VisitTracker';
import { ImchBeacon } from '@/components/ImchBeacon';
import SiteJsonLd from '@/components/SiteJsonLd';
import { Wordmark } from '@/components/Brand';
import { SiteNav } from '@/components/SiteNav';
import { SHOP_LIVE } from '@/lib/shop';
import { TopCards } from '@/components/TopCards';
import { Disclosure } from '@/components/board/ShopCards';
import { TOP_CARDS } from '@/lib/topCards';

/** 만든 곳(TAIF)의 다른 공개 서비스 — 이 사이트는 뺀다. 비공개 사이트는 넣지 않는다 */
const FAMILY_SITES = [
  { name: 'KOSTOCK 주식 테마', url: 'https://kostock.taif.kr' },
  { name: '팔자직설 사주풀이', url: 'https://saju.taif.kr' },
  { name: '직장인 계산기', url: 'https://calc.taif.kr' },
  { name: '성향 테스트', url: 'https://test.taif.kr' },
  { name: '결혼·이사 비용 계산기', url: 'https://cost.taif.kr' },
  { name: '소원 비행기', url: 'https://wish.taif.kr' },
];

/*
  2026-11-19 전면 개편 — 「키우기 안내판」. 2,900원 리포트(결제·AI 답변)는 전부 걷어냈다.
  수익은 품종별 준비물 카드의 쿠팡 파트너스 수수료(lib/shop.ts). 대가성 문구는 머리 띠 바로 아래(맨 위 「준비물 1순위」 카드 위, 2026-12-01)와 꼬리말에.
  ⚠️ 「AI」라고 부르지 않는다 — 내용은 품종 표준·수의 지침을 사람이 정리한 것이고 숫자는 계산식이다.
*/
const TITLE = '마이펫 — 강아지·고양이 품종별 키우기 안내판';
const DESCRIPTION =
  '강아지 130종·고양이 58종, 품종마다 하루 사료량·산책·빗질·미용·배변·조심할 질환과 준비물을 한 장에 정리했어요.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: '마이펫',
  openGraph: {
    type: 'website',
    url: SITE.url,
    siteName: '마이펫',
    title: TITLE,
    description: DESCRIPTION,
    locale: 'ko_KR',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  verification: {
    // 구글 서치콘솔 소유확인(속성 https://mypet.taif.kr/, 2026-09-26) — 확인 뒤에도 지우지 말 것
    google: '6I00I70OE7LS_5E0KC2gT3lvy48NDAAZFLymQUgFu2U',
    // 네이버 서치어드바이저 소유확인 · 빙 웹마스터 소유확인(2026-09-27) — 확인 뒤에도 지우지 말 것
    other: {
      'naver-site-verification': 'ce285daa384d1170d4dd8146059fe75ddb5d57a9',
      'msvalidate.01': 'BEDEA6B8C02AFAA25F4D03B262F1C87B',
    },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        {/*
          본문 서체: Pretendard(SIL OFL — 상업 사용 가능). 한국 앱 화면에서 가장 익숙한 산세리프라
          「토스처럼」 읽히는 기준이 된다. dynamic-subset은 화면에 나온 글자 조각만 받는다(가변 굵기 하나).
        */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <SiteJsonLd />
        <header className="site-header">
          <div className="site-header-in">
            <Link href="/" className="wordmark" aria-label="마이펫 처음으로">
              <Wordmark />
            </Link>
            <SiteNav />
          </div>
        </header>

        {/* 모든 페이지 맨 위 「준비물 1순위」 카드 두 장 + 그 위 대가성 문구(2026-12-01). 주소로 고르는 클라이언트 컴포넌트 — 정적 생성 그대로 */}
        <TopCards data={TOP_CARDS} disclosure={<Disclosure />} />

        {children}

        <footer className="site-footer">
          <div className="site-footer-in">
            <nav className="footer-links" aria-label="사이트 안내">
              <Link href="/breed">품종 안내판</Link>
              <Link href="/start/dog">처음 데려온다면</Link>
              <Link href="/guide">정보 가이드</Link>
              <Link href="/tools">계산기</Link>
              <Link href="/month">개월별 사료 양·몸무게</Link>
              <Link href="/weight">체중별 사료 양</Link>
              <Link href="/list">품종 모아 보기</Link>
              <Link href="/compare">품종 비교</Link>
              <Link href="/age">나이별 사람 나이</Link>
              <Link href="/can-eat">먹어도 되나요</Link>
              <Link href="/ranking">인기 품종 순위</Link>
              <Link href="/sources">정보 기준</Link>
              <Link href="/terms">이용약관</Link>
              <Link href="/privacy"><strong>개인정보처리방침</strong></Link>
              <ContactWidget />
            </nav>
            {/* 같은 운영자(카이랩)의 생활용품 고르기 안내판 모음 imch — 2026-12-02 사장님 「마이펫에 imch 링크」.
                반려동물 집에서 자주 찾는 청소기(털)·공기청정기(털·냄새) 채널은 바로 잇는다. utm_source=mypet 은 imch 유입 집계용, 사이트 수는 바뀌니 숫자를 쓰지 않는다 */}
            <p className="footer-family">
              같은 운영자의 생활용품 고르기 안내판{' '}
              <a href="https://imch.app/?utm_source=mypet&utm_medium=footer">imch</a>
              <span aria-hidden="true"> · </span>
              <a href="https://cleaner.imch.app/?utm_source=mypet&utm_medium=footer">청소기픽</a>
              <span aria-hidden="true"> · </span>
              <a href="https://air.imch.app/?utm_source=mypet&utm_medium=footer">공기픽</a>
            </p>
            {/* 만든 곳(TAIF)의 다른 공개 서비스 — 구글이 새 사이트를 찾을 길(2026-12-05, taif.kr 바닥글 「만든 서비스」와 같은 목록) */}
            <p className="footer-family">
              TAIF가 만든 다른 서비스{' '}
              {FAMILY_SITES.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && <span aria-hidden="true"> · </span>}
                  <a href={s.url}>{s.name}</a>
                </span>
              ))}
            </p>
            {/* 운영자 정보 — 결제를 걷어내 통신판매 표기 의무는 없지만, 쿠팡 파트너스 수익을 내는 사업자라 그대로 밝힌다 */}
            <details className="biz-fold">
              <summary>{SITE.company} 사업자 정보</summary>
              <p className="footer-biz">
                상호 {SITE.company} · 대표 {SITE.ceo} · 사업자등록번호 {SITE.bizNo}
<br />
                {SITE.address}<br />
                {SITE.email}{SITE.phone && <> · {SITE.phone}</>}
              </p>
            </details>
            <p className="footer-note">
              마이펫의 내용은 일반적인 관리 정보이며 수의사의 진찰과 진료를 대신하지 않아요.
              {SHOP_LIVE ? <><br />마이펫은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</> : null}
            </p>
          </div>
        </footer>
        <Analytics />
        {/* 방문 기록(유입·클릭·이탈). 쿠키를 만들지 않는다 — components/VisitTracker.tsx 주석 참고.
            useSearchParams를 쓰므로 Suspense로 감싼다(없으면 전체 페이지가 CSR로 떨어진다). */}
        <Suspense fallback={null}><VisitTracker /></Suspense>
        {/* 같은 방문·쿠팡 카드 클릭을 imch 관리 화면(픽 사이트 24곳과 같은 기준)으로도 보낸다 — components/ImchBeacon 머리말, 처리방침 1-⑤ */}
        <ImchBeacon />
      </body>
    </html>
  );
}
