import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { Disclosure, ShopCards } from '@/components/board/ShopCards';
import { FaqList, JsonLd, breadcrumbJsonLd, faqJsonLd, type Faq } from '@/components/seo/SeoBits';
import FoodCalc from '@/components/tools/FoodCalc';
import {
  adultFeedingRows, adultWord, baseName, breedNotes, gramText, growthFacts, isBigDog, kindOf, nameWithAlias, neighbors, ORG_REF,
  PUBLISHED, UPDATED, puppyFeedingRows, socialMeta, SOURCES, titleName,
} from '@/lib/breedSeo';
import { FEATURED_BREEDS, breedPath, breedSlugOf, featuredBreeds, fmtKg, slugMatches, type BreedRow } from '@/lib/growth';
import { josa } from '@/lib/josa';
import { CUP_GRAM, careOf, cupText, shopIntro } from '@/lib/care';
import { hasLive, picksFor } from '@/lib/shop';
import { KGS, comparePath, pairsOf } from '@/lib/seoPages';
import { NAVER_BING_ONLY } from '@/lib/searchScope';
import { foodPath } from '@/lib/foodSafety';
import { SITE } from '@/lib/site';

/**
 * 품종별 사료량 — 「말티즈 사료량」「포메 3개월 사료량」「말티즈 사료 몇 g」을 노린다.
 * 다 큰 뒤 숫자는 리포트와 같은 식(lib/energy: RER × 활동계수 ÷ 3.5~4.0kcal/g).
 * 성장기는 다 큰 몸무게 대비 비율로 계수를 서서히 낮춘 mypet 방식(lib/energy growthFactor)이라 화면에 그렇게 밝힌다.
 * 2026-11-30 설명·첫 문단에 「사료 양」 꼴을 더했다 — 네이버는 「사료량」과 「사료양」을 다른 낱말로 색인하는데(웹문서 수: 말티푸 사료량 753 /
 *   말티푸 사료양 7,569, 우리 순위 7위 / 37위), 사람은 「사료 양」으로 더 많이 친다(월 검색량 3개월강아지사료양 470 · 3개월강아지사료량 10,
 *   강아지사료양 620 · 강아지사료량 190). 제목은 지금 유입(말티푸 사료량 30일 176명)을 지키려고 그대로 뒀다.
 */

// 운영은 false — 목록(188종)에 없는 주소를 라우팅 단계에서 진짜 404로 막는다. true면 app/loading.tsx 스트리밍이 먼저 200을 보내
// notFound() 화면이 200으로 나가고 1년 캐시까지 된다(소프트 404, 2026-11-19 운영 빌드로 확인).
// 개발(next dev)만 true — Next 14 dev는 한글 주소를 인코딩된 채로 목록과 비교해 false면 모든 품종이 404가 된다.
export const dynamicParams = process.env.NODE_ENV === 'development';

export function generateStaticParams() {
  return featuredBreeds().map((b) => ({ slug: breedSlugOf(b.breed_ko) }));
}

const find = (slug: string) => featuredBreeds().find((b) => slugMatches(slug, b.breed_ko));
/** 아래 「먹어도 되는 음식」 링크 — 네이버 월 검색량이 큰 음식(2026-11-30). 그 종 페이지가 있는 음식만(lib/foodSafety foodsFor) */
const DOG_FOODS: [string, string][] = [['banana', '바나나'], ['apple', '사과'], ['sweet-potato', '고구마'], ['strawberry', '딸기'], ['egg', '계란']];
const CAT_FOODS: [string, string][] = [['milk', '우유'], ['tuna', '참치'], ['banana', '바나나'], ['egg', '계란']];
const kcal = (n: number) => `${Math.round(n / 10) * 10}kcal`;

function copy(b: BreedRow) {
  const f = growthFacts(b)!;
  const name = baseName(b);
  const puppy = puppyFeedingRows(b);
  const adult = adultFeedingRows(b);
  const mid = adult[1];
  const p3 = puppy.find((r) => r.months === 3) ?? puppy[0];
  const aw = adultWord(b);
  // 2026-11-30 「사료 양」 추가 — 사람은 「사료양·사료 양」으로 3~40배 더 친다(네이버 검색광고 API), 네이버는 「사료량」과 다른 낱말로 색인. 유입을 받는 「사료량」은 맨 앞 그대로 둔다.
  const title = `${titleName(b)} 사료량, 하루 사료 양 몇 g? 개월·체중별 급여량`;
  const description = `${nameWithAlias(b)} 하루 사료 양은 다 큰 ${fmtKg(mid.weight)}kg(중성화) 기준 건사료 ${gramText(mid.neutered)}, ${kcal(mid.neutered.kcal)} 안팎이에요. 2개월부터 ${aw}까지 개월별·체중별 사료량 표와 계산기.`;
  // 종이컵(180ml) 어림 — 알갱이 크기별 g(lib/care CUP_GRAM, 어림이라 「약」). 개는 아침저녁 두 번이 기본이라 한 번 양으로, 고양이는 하루 양으로
  const kib = careOf(b.breed_ko)?.kibble ?? 'medium';
  const cups = (mid.neutered.gramLo + mid.neutered.gramHi) / 2 / CUP_GRAM[kib];
  const cupLine = b.species === 'cat' ? ` 종이컵으로는 하루 약 ${cupText(cups)}이에요.` : ` 종이컵으로는 아침저녁 한 번에 약 ${cupText(cups / 2)}씩이에요.`;
  const answer = `다 큰 ${josa(`${name}(중성화, ${fmtKg(mid.weight)}kg)`, '은/는')} 하루 약 ${kcal(mid.neutered.kcal)}, 건사료로 ${gramText(mid.neutered)} 안팎이 시작점이에요.${cupLine} 3개월 무렵에는 ${gramText(p3)} 안팎을 하루 3~4번에 나눠 줘요.`;
  const faq: Faq[] = [
    { q: `${name} 하루 사료량은 얼마인가요?`, a: `중성화한 ${aw} ${fmtKg(mid.weight)}kg 기준 하루 약 ${kcal(mid.neutered.kcal)}, 건사료 ${gramText(mid.neutered)}이에요. 중성화하지 않았다면 ${gramText(mid.intact)}으로 조금 더 필요해요.` },
    { q: `${name} 3개월 사료량은요?`, a: `3개월 예상 몸무게 ${fmtKg(p3.weight)}kg 기준 하루 ${gramText(p3)} 안팎이에요. 성장기에는 몸무게가 빨리 늘어서 한두 주마다 다시 계산해 주세요.` },
    {
      q: '하루 몇 번에 나눠 줘야 하나요?',
      a:
        b.species === 'cat'
          ? '6개월까지는 하루 3~4번, 그 뒤로는 하루 2번 이상이에요. 자율급식을 한다면 하루 총량을 정해 두고 그만큼만 채워 주세요.'
          : `6개월까지는 하루 3~4번, 1살까지는 3번, 다 큰 뒤에는 하루 2번이 무난해요.${isBigDog(f.cls) ? ' 큰 개는 한 번에 몰아 먹이지 말고, 먹은 뒤 1~2시간은 격하게 뛰지 않게 해 주세요(위확장·염전 예방).' : ''}`,
    },
    { q: '간식은 얼마나 줘도 되나요?', a: `하루 열량의 10%까지예요. ${fmtKg(mid.weight)}kg ${josa(name, '이라면/라면')} 하루 ${kcal(mid.neutered.kcal / 10)} 정도이고, 간식을 준 만큼 사료를 덜어 주세요.` },
    { q: '사료를 바꿀 때는 어떻게 하나요?', a: '일주일쯤에 걸쳐 새 사료 비율을 조금씩 늘려요. 한 번에 바꾸면 설사나 구토를 할 수 있어요.' },
  ];
  return { f, name, puppy, adult, title, description, answer, faq };
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const b = find(params.slug);
  if (!b) return {};
  const { title, description } = copy(b);
  const url = `${SITE.url}${breedPath(b.breed_ko, 'food')}`;
  return {
    title: `${title} | 마이펫`,
    description,
    alternates: { canonical: url },
    robots: NAVER_BING_ONLY,
    ...socialMeta(title, description, url),
  };
}

export default function BreedFoodPage({ params }: { params: { slug: string } }) {
  const b = find(params.slug);
  if (!b) notFound();
  const { f, name, puppy, adult, title, description, answer, faq } = copy(b);
  const mid = adult[1];
  const url = `${SITE.url}${breedPath(b.breed_ko, 'food')}`;
  const cat = b.species === 'cat';
  const notes = breedNotes(b);
  // 쿠팡 카드(2026-11-22 사장님 「모든 품종 모든 페이지 다」) — 사료량을 찾는 사람에게 그 품종 사료 3장, 간식 문답 앞에 간식 3장
  const care = careOf(b.breed_ko);
  const foodPicks = care ? picksFor(care, 'food', 3) : [];
  const treatPicks = care ? picksFor(care, 'treat', 3) : [];
  const live = hasLive(foodPicks) || hasLive(treatPicks);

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
            datePublished: FEATURED_BREEDS.includes(b.breed_ko) ? PUBLISHED : UPDATED,
            dateModified: UPDATED,
            mainEntityOfPage: url,
            image: `${SITE.url}/opengraph-image`,
            about: { '@type': 'Thing', name: `${b.breed_ko} (${b.breed_en})` },
            author: ORG_REF,
            publisher: ORG_REF,
            citation: [{ '@type': 'CreativeWork', name: SOURCES.nutrition.title, url: SOURCES.nutrition.url }],
          },
          faqJsonLd([{ q: `${name} 하루 사료량은 얼마인가요?`, a: answer }, ...faq.slice(1)]),
          breadcrumbJsonLd([
            { name: '홈', url: SITE.url },
            { name: '품종 안내판', url: `${SITE.url}/breed` },
            { name: b.breed_ko, url: `${SITE.url}${breedPath(b.breed_ko)}` },
            { name: '사료량', url },
          ]),
        ]}
      />

      <nav className="gcrumb">
        <Link href="/breed">품종 안내판</Link> <span>›</span> <Link href={breedPath(b.breed_ko)}>{b.breed_ko}</Link> <span>›</span> 사료량
      </nav>

      <h1 className="gtitle">{titleName(b)} 사료량</h1>
      <p className="gquestion">{nameWithAlias(b)} 하루 사료 양, 몇 g을 줘야 할까요? 개월별, 체중별 급여량을 표로 정리했어요.</p>
      {/* ⚠️ 쿠팡 링크가 있는 페이지는 첫 부분에 대가성 문구(components/board/ShopCards) */}
      {live ? <Disclosure /> : null}

      <nav className="bsub" aria-label={`${name} 정보`}>
        <Link href={breedPath(b.breed_ko)}>성격·질환</Link>
        <Link href={breedPath(b.breed_ko, 'growth')}>개월별 몸무게</Link>
        <Link href={breedPath(b.breed_ko, 'food')} aria-current="page">사료량</Link>
      </nav>

      <div className="ganswer">
        <div className="ganswer-head">{name} 하루 사료량은 얼마인가요?</div>
        <p>{answer}</p>
      </div>

      <section className="bsec">
        <h2>다 큰 {name} 체중별 하루 사료량</h2>
        <div className="gtable-wrap">
          <table className="gtable gtable--fit gtable--num">
            <thead>
              <tr>
                <th>몸무게</th>
                <th className="num">중성화</th>
                <th className="num">안 함</th>
                <th className="num">노령기</th>
              </tr>
            </thead>
            <tbody>
              {adult.map((r) => (
                <tr key={r.weight}>
                  <td>
                    <b>{fmtKg(r.weight)}kg</b>
                  </td>
                  <td className="num">{gramText(r.neutered)}</td>
                  <td className="num">{gramText(r.intact)}</td>
                  <td className="num">{gramText(r.senior)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="gnote">
          <Icon name="info" size={14} />
          건사료 1g이 3.5~4.0kcal라고 보고 계산한 하루 양이에요. 사료마다 열량이 달라서, 아래 계산기에 포장지 열량을 넣으면 그 사료 기준 g으로 바뀌어요.
          {cat ? ' 노령묘는 살이 빠지기 시작하면 병원에서 먼저 확인해 보세요.' : ''}
        </p>
      </section>

      {care && foodPicks.length > 0 && (
        <section className="bsec">
          <ShopCards level={2} picks={foodPicks} label={`${josa(name, '이/가')} 먹기 좋은 사료`} intro={shopIntro('food', b.breed_ko, care)} />
        </section>
      )}

      <section className="bsec">
        <h2>
          {name} 개월별 사료량({cat ? '아기 고양이' : '아기 강아지'})
        </h2>
        <div className="gtable-wrap">
          <table className="gtable gtable--fit gtable--num">
            <thead>
              <tr>
                <th>나이</th>
                <th className="num">예상 몸무게</th>
                <th className="num">하루 열량</th>
                <th className="num">건사료</th>
              </tr>
            </thead>
            <tbody>
              {puppy.map((r) => (
                <tr key={r.months}>
                  <td>
                    <b>{r.months}개월</b>
                  </td>
                  <td className="num">{fmtKg(r.weight)}kg</td>
                  <td className="num">{kcal(r.kcal)}</td>
                  <td className="num">{gramText(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="gnote">
          <Icon name="info" size={14} />그 달 예상 몸무게의 가운데 값으로 계산했어요. 실제 몸무게는 <Link href={breedPath(b.breed_ko, 'growth')}>{name} 개월별 몸무게 표</Link>와 비교해 보고,
          계산기에 지금 몸무게를 넣으면 더 정확해요. 성장은 {f.end.label} 거의 끝나요.
        </p>
      </section>

      <section className="bsec">
        <h2>우리 {name} 사료량 계산하기</h2>
        <FoodCalc species={b.species as 'dog' | 'cat'} size={b.size} breedName={name} adultKg={(f.adult.min + f.adult.max) / 2} cls={f.cls} />
      </section>

      {notes.length > 0 && (
        <section className="bsec">
          <h2>{name} 급여에서 특히 챙길 것</h2>
          <ul className="glist">
            {notes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="bsec">
        <h2>이렇게 계산했어요</h2>
        <p>
          쉬는 동안 쓰는 열량(70 × 몸무게의 0.75제곱)에 활동계수를 곱해 하루 필요 열량을 구했어요. 이 방식과 계수는 AAHA(2021) 영양 가이드라인 등
          수의영양학에서 널리 쓰는 값이에요.{' '}
          {cat
            ? '다 큰 뒤에는 중성화 1.2배, 중성화 안 함 1.4배, 노령묘 1.2배예요. 아기 고양이는 2.5배에서 시작해 다 자라 갈수록 1.4배까지 서서히 낮췄어요.'
            : '다 큰 뒤에는 중성화 1.6배, 중성화 안 함 1.8배, 노령기 1.4배예요. 성장기에는 다 큰 몸무게의 40%까지 3배로 잡고 다 자라 갈수록 1.8배까지 서서히 낮췄어요.'}{' '}
          성장기 계수를 몸무게 비율에 맞춰 낮춘 것은 마이펫이 정한 방식이에요.
        </p>
      </section>

      {care && treatPicks.length > 0 && (
        <section className="bsec">
          <ShopCards level={2} picks={treatPicks} label={`${name}에게 주기 좋은 간식`} intro={`간식은 하루 열량의 10%까지예요. ${shopIntro('treat', b.breed_ko, care)}`} />
        </section>
      )}

      <FaqList items={faq} />

      <section className="grelated">
        <h2>다른 {kindOf(b)} 사료량</h2>
        <div className="blinks">
          {neighbors(b).map((o) => (
            <Link key={o.breed_ko} href={breedPath(o.breed_ko, 'food')}>
              {baseName(o)} 사료량
            </Link>
          ))}
          {KGS[b.species as 'dog' | 'cat'].includes(Math.round(mid.weight)) && (
            <Link href={`/weight/${b.species}/${Math.round(mid.weight)}`}>
              {Math.round(mid.weight)}kg {kindOf(b)} 하루 사료 양
            </Link>
          )}
          {pairsOf(b.breed_ko).map(([x, y]) => (
            <Link key={comparePath(x, y)} href={comparePath(x, y)}>
              {baseName(x)} vs {baseName(y)}
            </Link>
          ))}
          {[3, 6].map((m) => (
            <Link key={m} href={`/month/${b.species}/${m}`}>
              {m}개월 {kindOf(b)} 사료 양 (다른 품종과 비교)
            </Link>
          ))}
          <Link href="/tools/food">강아지·고양이 사료량 계산기</Link>
        </div>
      </section>

      {/* 간식으로 줘도 되는지(2026-11-30) — 사료량을 찾는 사람이 다음에 찾는 것. 월 검색량 강아지바나나 8,860·강아지사과 7,470·강아지고구마 3,920 */}
      <section className="grelated">
        <h2>{kindOf(b)}가 먹어도 되는 음식</h2>
        <div className="blinks">
          {(cat ? CAT_FOODS : DOG_FOODS).map(([slug, label]) => (
            <Link key={slug} href={foodPath(b.species as 'dog' | 'cat', slug)}>
              {kindOf(b)} {label} 먹어도 되나요?
            </Link>
          ))}
          <Link href="/can-eat">먹어도 되는 음식·안 되는 음식 전체</Link>
        </div>
      </section>

      <section className="gcta">
        <h2>{name} 키우기, 한 장에 다 모았어요</h2>
        <p>사료 말고도 간식·장난감·산책·미용·배변·집 환경까지 — {name}에게 맞는 숫자와 준비물을 안내판 한 장에서 보세요.</p>
        <div className="gcta-btns">
          <Link href={breedPath(b.breed_ko)} className="btn btn--primary btn--lg">
            {name} 키우기 안내판
          </Link>
          <Link href={breedPath(b.breed_ko, 'growth')} className="btn btn--secondary btn--lg">
            개월별 몸무게 표
          </Link>
        </div>
      </section>

      <section className="gsources">
        <h2>근거 자료</h2>
        <ul>
          <li>
            <span className="gsrc-org">{SOURCES.nutrition.org}</span>
            <a href={SOURCES.nutrition.url} target="_blank" rel="noopener noreferrer nofollow">
              {SOURCES.nutrition.title}
            </a>
          </li>
        </ul>
        <p className="gdisclaimer">
          <Icon name="info" size={14} /> 개체마다 활동량과 대사가 달라요. 표는 시작점이고, 체형을 보며 10%씩 조절하세요. <b>수의사의 진찰과 진료를 대신하지 않아요.</b>
        </p>
      </section>
    </main>
  );
}
