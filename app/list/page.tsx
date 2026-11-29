import type { Metadata } from 'next';
import Link from 'next/link';
import { LISTS, listCopy, listPath } from '@/lib/breedLists';
import { NAVER_BING_ONLY } from '@/lib/searchScope';
import { SITE } from '@/lib/site';

/** 품종 모아 보기 허브(2026-11-30) — 수명·털 빠짐·체구로 묶은 목록 7장으로 가는 길(푸터·품종 안내판 목록에서 링크) */
const TITLE = '강아지·고양이 품종 모아 보기 — 수명·털 빠짐·체구별';
const DESC = '강아지·고양이 품종을 수명, 털 빠짐, 체구(소형견·중형견·대형견)로 묶어 한 표에 정리했어요.';

export const metadata: Metadata = { title: `${TITLE} | 마이펫`, description: DESC, alternates: { canonical: `${SITE.url}/list` }, robots: NAVER_BING_ONLY };

export default function ListHub() {
  return (
    <main className="container guide">
      <nav className="gcrumb">
        <Link href="/breed">품종 안내판</Link> <span>›</span> 모아 보기
      </nav>
      <h1 className="gtitle">{TITLE}</h1>
      <p className="gquestion">{DESC}</p>
      <section className="bsec">
        <div className="blinks">
          {LISTS.map((s) => (
            <Link key={s} href={listPath(s)}>
              {listCopy(s).title}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
