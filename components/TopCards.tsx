'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * 모든 페이지 맨 위(머리 띠 바로 아래) 「준비물 1순위」 카드 두 장 — 2026-12-01 사장님 「픽 사이트 상단 카드(종합·가성비 추천 1위)처럼 마이펫에도」.
 * 목적은 첫 화면에서 쿠팡으로 가는 길을 하나 더 두는 것. 꼴은 픽 사이트 components/TopPicks를 옮기고 색만 마이펫(먹색·라임·연두)으로.
 *
 * - 무엇을 고르는지는 lib/topCards.ts가 빌드 때 품종 데이터로 정한다(손으로 고르지 않는다). 여기선 주소로 고른 묶음을 그리기만.
 *   품종 페이지(/breed/말티즈…)  = 「말티즈 준비물 1순위」 + 「매일 쓰는 것 1순위」(사료·간식·배변)
 *   품종 비교(/compare/A-vs-B)    = 「A 준비물 1순위」 + 「B 준비물 1순위」(같은 카드면 B는 「매일 쓰는 것 1순위」)
 *   강아지·고양이만 다루는 페이지   = 「강아지 준비물 1순위」 + 「매일 쓰는 것 1순위」(그 종)
 *   그 밖(첫 화면·가이드 등)        = 「강아지 준비물 1순위」 + 「고양이 준비물 1순위」
 * - ⚠️ 「가성비」는 쓰지 않는다 — 가격 근거가 없다(표시광고법: 객관적 근거 없는 「가성비 1위」). 효능·「최고」·「최저가」·「쿠팡」도 카드 글에 넣지 않는다(lib/shop.ts 머리말).
 *   「1순위」의 근거는 카드 아래 작은 글로 밝힌다(품종 사실 꼬리표 또는 「강아지 품종 130종 중 75종에서 1순위」).
 * - ⚠️ 대가성 문구는 카드 바로 위에(공정위 추천·보증 심사지침 「첫 부분」, 쿠팡 파트너스 약관). 이 문구가 사이트의 유일한 대가성 문구 자리라
 *   페이지 안에 따로 두지 않는다(같은 페이지에 두 번 나오지 않게). 문장·모양은 서버가 넘겨준다(components/board/ShopCards Disclosure).
 * - 클릭은 기존 카드와 같은 data-track 「쿠팡:카드 id」 — 관리자 「쿠팡 링크」 탭이 같은 id로 센다.
 * - 정적 생성을 깨지 않으려고 주소는 usePathname으로만 읽는다(headers()·middleware 금지). 넘겨받는 데이터는 작게(품종 → 묶음 번호, 쓰이는 카드만).
 */

/** [카드 id, 이름, 3D 그림 이름(public/shop/…webp, 없으면 null), 쿠팡 파트너스 링크(개발 화면에선 null일 수 있음)] */
export type TopCard = [id: string, title: string, art: string | null, url: string | null];
/** [첫 카드, 첫 근거, 둘째 카드, 둘째 근거] — cards·notes 번호. 카드가 없으면 -1 */
export type TopSet = [number, number, number, number];
export type TopCardData = {
  cards: TopCard[];
  notes: string[];
  sets: TopSet[];
  /** 품종 주소 조각(breedSlugOf) → sets 번호 */
  breeds: Record<string, number>;
  /** 이름표에 쓸 이름이 주소 조각과 다른 품종(괄호 뗀 이름·「믹스/혼혈 고양이」) */
  names: Record<string, string>;
  /** sets 번호 — 강아지만·고양이만 다루는 페이지, 품종을 모르는 페이지 */
  dog: number;
  cat: number;
  both: number;
  /** 주소 앞부분 → 그 아래 전부 그 종 페이지 */
  species: [string, 'dog' | 'cat'][];
};

type Label = { name?: string; rest: string };
type Shown = { c: TopCard; note: string; label: Label };

const SP_KO = { dog: '강아지', cat: '고양이' } as const;
/** 관리자 화면에는 그리지 않는다 */
const SKIP = ['/admin'];
const under = (path: string, p: string) => path === p || path.startsWith(p + '/');

function pick(d: TopCardData, raw: string): Shown[] {
  let path = raw;
  try {
    path = decodeURIComponent(raw); // 한글 품종 주소는 인코딩된 채로 올 수 있다
  } catch {}
  path = path.replace(/\/+$/, '') || '/';
  if (SKIP.some((p) => under(path, p))) return [];

  const name = (slug: string) => d.names[slug] ?? slug;
  const of = (si: number, labels: [Label, Label]): Shown[] => {
    const s = d.sets[si];
    if (!s) return [];
    const out: Shown[] = [];
    if (s[0] >= 0) out.push({ c: d.cards[s[0]], note: d.notes[s[1]], label: labels[0] });
    if (s[2] >= 0) out.push({ c: d.cards[s[2]], note: d.notes[s[3]], label: labels[1] });
    return out;
  };
  const daily: Label = { rest: '매일 쓰는 것 1순위' };

  const breed = path.match(/^\/breed\/([^/]+)/);
  if (breed && d.breeds[breed[1]] != null) {
    return of(d.breeds[breed[1]], [{ name: name(breed[1]), rest: '준비물 1순위' }, daily]);
  }
  const pair = path.match(/^\/compare\/(.+)-vs-(.+)$/);
  if (pair && d.breeds[pair[1]] != null && d.breeds[pair[2]] != null) {
    const A = d.sets[d.breeds[pair[1]]];
    const B = d.sets[d.breeds[pair[2]]];
    const out: Shown[] = [];
    if (A[0] >= 0) out.push({ c: d.cards[A[0]], note: d.notes[A[1]], label: { name: name(pair[1]), rest: '준비물 1순위' } });
    // B의 1순위가 A와 같은 카드면 같은 카드를 두 번 보이지 않게 B의 「매일 쓰는 것 1순위」(B의 1순위를 뺀 사료·간식·배변 1위)로
    if (B[0] >= 0 && B[0] !== A[0]) out.push({ c: d.cards[B[0]], note: d.notes[B[1]], label: { name: name(pair[2]), rest: '준비물 1순위' } });
    else if (B[2] >= 0 && B[2] !== A[0]) out.push({ c: d.cards[B[2]], note: d.notes[B[3]], label: { name: name(pair[2]), rest: '매일 쓰는 것 1순위' } });
    return out;
  }
  const sp = d.species.find(([p]) => under(path, p))?.[1];
  if (sp) return of(d[sp], [{ rest: `${SP_KO[sp]} 준비물 1순위` }, daily]);
  return of(d.both, [{ rest: '강아지 준비물 1순위' }, { rest: '고양이 준비물 1순위' }]);
}

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** 카드 글 = 이름표·이름·근거 한 줄 + 맨 아래 행동 알약, 오른쪽 3D 그림 타일. 첫 장은 어두운 판(overall.webp), 둘째 장은 밝은 판(value.webp) */
function Card({ kind, s }: { kind: 'dark' | 'light'; s: Shown }) {
  const [id, title, art, url] = s.c;
  const body = (
    <>
      {/* 배경 = 픽 사이트 공용 그림 2장(어두운 금빛 받침대·밝은 받침대 — 상품과 무관, OpenAI gpt-image-2) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tpk-bg" src={kind === 'dark' ? '/picks/overall.webp' : '/picks/value.webp'} alt="" aria-hidden="true" decoding="async" />
      <span className="tpk-txt">
        <span className="tpk-chip">
          {/* 이름과 나머지 사이 빈칸 — 화면에선 flex gap이 띄우고(빈칸만 있는 글은 flex에서 그려지지 않는다), 읽어 주기·복사에선 이 빈칸이 띄운다 */}
          {s.label.name ? <><span className="tpk-chip-n">{s.label.name}</span> </> : null}
          <span>{s.label.rest}</span>
        </span>
        <b>{title}</b>
        <span className="tpk-basis">{s.note}</span>
        <span className="tpk-cta">
          {url ? '실시간 가격 보기' : '링크 준비 중'}
          <Arrow />
        </span>
      </span>
      {art ? (
        <span className="tpk-art" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/shop/${art}.webp`} alt="" width={72} height={72} decoding="async" />
        </span>
      ) : null}
    </>
  );
  return url ? (
    <a className={`tpk-card tpk--${kind}`} href={url} target="_blank" rel="sponsored nofollow noopener" data-track={`쿠팡:${id}`}>
      {body}
    </a>
  ) : (
    <div className={`tpk-card tpk--${kind} tpk-card--empty`}>{body}</div>
  );
}

export function TopCards({ data, disclosure }: { data: TopCardData; disclosure: ReactNode }) {
  const shown = pick(data, usePathname() || '/');
  if (!shown.length) return null;
  return (
    <aside className="tpk-top" aria-label="준비물 1순위">
      {/* 링크가 하나라도 걸린 카드가 있을 때만 대가성 문구 — 개발 화면의 「링크 준비 중」 카드만 있으면 거짓 문구가 된다 */}
      {shown.some((s) => s.c[3]) ? disclosure : null}
      <div className={shown.length === 1 ? 'tpk tpk--one' : 'tpk'}>
        {shown.map((s, i) => (
          <Card key={s.c[0]} kind={i === 0 ? 'dark' : 'light'} s={s} />
        ))}
      </div>
    </aside>
  );
}
