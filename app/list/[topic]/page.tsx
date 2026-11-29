import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { FaqList, JsonLd, breadcrumbJsonLd, faqJsonLd } from '@/components/seo/SeoBits';
import { ORG_REF, socialMeta } from '@/lib/breedSeo';
import { LISTS, LIST_UPDATED, isList, listCopy, listPath } from '@/lib/breedLists';
import { NAVER_BING_ONLY } from '@/lib/searchScope';
import { SITE } from '@/lib/site';

/**
 * 품종 모아 보기(2026-11-30) — 「고양이 수명」「털 안 빠지는 강아지」「소형견 종류」처럼 품종을 묶어서 찾는 검색어에 답하는 목록 7장.
 * 결론 문단 → 표 → 자주 묻는 질문 → 다른 목록 → 근거. 숫자와 문장은 전부 lib/breedLists(품종 안내판과 같은 자료로 계산).
 */
export const dynamicParams = process.env.NODE_ENV === 'development';

export function generateStaticParams() {
  return LISTS.map((topic) => ({ topic }));
}

export function generateMetadata({ params }: { params: { topic: string } }): Metadata {
  if (!isList(params.topic)) return {};
  const { title, description } = listCopy(params.topic);
  const url = `${SITE.url}${listPath(params.topic)}`;
  return { title: `${title} | 마이펫`, description, alternates: { canonical: url }, robots: NAVER_BING_ONLY, ...socialMeta(title, description, url) };
}

export default function ListPage({ params }: { params: { topic: string } }) {
  if (!isList(params.topic)) notFound();
  const slug = params.topic;
  const { title, description, question, answerHead, answer, tables, faq, related, sources } = listCopy(slug);
  const url = `${SITE.url}${listPath(slug)}`;

  return (
    <main className="container guide">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: title,
            description,
            inLanguage: 'ko',
            datePublished: LIST_UPDATED,
            dateModified: LIST_UPDATED,
            mainEntityOfPage: url,
            image: `${SITE.url}/opengraph-image`,
            author: ORG_REF,
            publisher: ORG_REF,
            citation: sources.map((x) => ({ '@type': 'CreativeWork', name: x.title, url: x.url })),
          },
          faqJsonLd([{ q: answerHead, a: answer }, ...faq]),
          breadcrumbJsonLd([
            { name: '홈', url: SITE.url },
            { name: '품종 안내판', url: `${SITE.url}/breed` },
            { name: '모아 보기', url: `${SITE.url}/list` },
            { name: title, url },
          ]),
        ]}
      />

      <nav className="gcrumb">
        <Link href="/breed">품종 안내판</Link> <span>›</span> <Link href="/list">모아 보기</Link>
      </nav>
      <h1 className="gtitle">{title}</h1>
      <p className="gquestion">{question}</p>

      <div className="ganswer">
        <div className="ganswer-head">{answerHead}</div>
        <p>{answer}</p>
      </div>

      {tables.map((t) => (
        <section key={t.h2} className="bsec">
          <h2>{t.h2}</h2>
          <div className={`gtable-wrap${t.tall ? ' gtable-wrap--tall' : ''}`}>
            <table className={`gtable gtable--num${t.fit ? ' gtable--fit' : ''}`}>
              <thead>
                <tr>
                  {t.cols.map((c) => (
                    <th key={c.label} className={c.num ? 'num' : undefined}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.name}>
                    <td>{r.href ? <Link href={r.href}><b>{r.name}</b></Link> : <b>{r.name}</b>}</td>
                    {r.cells.map((cell, i) => (
                      <td key={i} className={t.cols[i + 1]?.num ? 'num' : undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <FaqList items={faq} />

      <section className="grelated">
        <h2>함께 보기</h2>
        <div className="blinks">
          {related.map((x) => (
            <Link key={x.href} href={x.href}>
              {x.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="gsources">
        <h2>근거 자료</h2>
        <ul>
          {sources.map((x) => (
            <li key={x.url}>
              <span className="gsrc-org">{x.org}</span>
              <a href={x.url} target="_blank" rel="noopener noreferrer nofollow">
                {x.title}
              </a>
            </li>
          ))}
        </ul>
        <p className="gdisclaimer">
          <Icon name="info" size={14} /> 품종마다의 원문 링크는 각 품종 안내판에 있어요. <b>수의사의 진찰과 진료를 대신하지 않아요.</b>
        </p>
      </section>
    </main>
  );
}
