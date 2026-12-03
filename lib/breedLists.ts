/**
 * 품종 모아 보기 7장의 숫자와 문장 — 「고양이 수명」「털 안 빠지는 강아지」「소형견 종류」처럼 품종을 묶어서 찾는 검색어에 답한다.
 * 화면은 app/list/[topic], 무엇을 말할지는 여기서 정한다.
 *
 * 왜(2026-11-30 네이버 검색광고 월 검색량): 고양이수명 11,870 · 고양이평균수명 1,880 · 강아지평균수명 1,340 · 대형견수명 330 · 소형견수명 220 ·
 *   털안빠지는고양이 1,510 · 고양이털빠짐 820 · 털안빠지는강아지 550 · 강아지털빠짐 530 · 대형견(종류) 3,900 · 소형견종류 1,770 · 중형견 1,480.
 *   품종 안내판은 품종 하나씩만 답해서 이 검색어들에서 100위 안에 없었다.
 *
 * ⚠️ 숫자는 새로 만들지 않는다 — 수명·몸무게는 lib/breedKnowledge.json(품종 표준 단체 자료), 체구·털 빠짐·짖음·산책은 lib/data/care
 *    (품종 안내판과 같은 값), 평균·개수는 그 자료로 그 자리에서 계산한다. 그래서 품종 안내판과 숫자가 똑같다.
 * ⚠️ 「평균 수명」은 역학 통계가 아니라 품종 자료에 적힌 기대 수명(범위의 가운데)의 평균이라고 밝힌다. 혼합견은 공인 품종 표준이 없어 수명 통계에서 뺀다.
 * ⚠️ 품종 자료 중 PetMD·위키백과·나무위키를 출처로 둔 행(2026-11-30 기준 17종)은 수명·몸무게 숫자를 쓰는 목록(수명·체구)에서 뺀다 — 출처 규칙.
 *    털 빠짐 목록은 lib/data/care 값(출처 검사 scripts/check-care.mjs 통과)만 쓰므로 그대로 둔다. 그 행들을 원문으로 다시 잡으면 자동으로 들어온다.
 * ⚠️ 판정·효능 말투 금지, 「털이 전혀 안 빠진다」 같은 단정 금지(자료의 가장 낮은 눈금은 「아주 적어요」다). 고양이 페이지에 개 자료를 쓰지 않는다.
 * 검색 노출은 네이버·빙만(lib/searchScope NAVER_BING_ONLY) — 구글은 대량 생성 페이지 제재가 심하다(2026-09-27 사장님 지시).
 */
import ranking from './data/breed-ranking.json';
import { careOf, metersOf } from './care';
import { BRUSH_LABEL, COAT_LABEL, FLAG_SHORT, SIZE_LABEL, type CareProfile, type Coat, type Flag, type SizeClass } from './careProfile';
import { dailyFeeding } from './energy';
import { BREEDS, FEATURED_BREEDS, breedPath, fmtKg, isMixed, parseRange, type BreedRow } from './growth';
import { baseName } from './breedSeo';
import { humanAge } from './guidePersonal';
import { hasBatchim, josa } from './josa';
import { seniorStartMonths } from './petData';
import { AGE_SOURCES, comparePairs, comparePath, type Sp } from './seoPages';

/** 처음 연 날(구조화 데이터 날짜) */
export const LIST_UPDATED = '2026-11-30';

/** 2026-12-03 「강아지 종류」(월 39,820)·「고양이 종류」(29,910) 두 장을 맨 앞에 추가 — 처음 연 날은 BREEDS_LIST_UPDATED */
export const LISTS = ['dog-breeds', 'cat-breeds', 'dog-lifespan', 'cat-lifespan', 'low-shedding-dogs', 'low-shedding-cats', 'small-dogs', 'medium-dogs', 'large-dogs'] as const;
export const BREEDS_LIST_UPDATED = '2026-12-03';
export type ListSlug = (typeof LISTS)[number];
export const isList = (s: string): s is ListSlug => (LISTS as readonly string[]).includes(s);
export const listPath = (s: ListSlug) => `/list/${s}`;
/** 다른 페이지에서 이 목록으로 보낼 때 쓰는 링크 글자 */
export const LIST_LINK: Record<ListSlug, string> = {
  'dog-breeds': '강아지 종류 전체',
  'cat-breeds': '고양이 종류 전체',
  'dog-lifespan': '강아지 품종별 수명',
  'cat-lifespan': '고양이 품종별 수명',
  'low-shedding-dogs': '털 빠짐 적은 강아지 품종',
  'low-shedding-cats': '털 빠짐 적은 고양이 품종',
  'small-dogs': '소형견 종류',
  'medium-dogs': '중형견 종류',
  'large-dogs': '대형견 종류',
};

/** 품종 안내판 목록(/breed)의 같은 폭 칩 — [굵은 이름, 작은 설명]. 휴대폰 2칸에서 잘리지 않게 짧게 */
export const LIST_CHIP: Record<ListSlug, [string, string]> = {
  'dog-breeds': ['강아지 종류', '체구별 전체'],
  'cat-breeds': ['고양이 종류', '털 길이별 전체'],
  'dog-lifespan': ['강아지 수명', '품종별 수명표'],
  'cat-lifespan': ['고양이 수명', '품종별 수명표'],
  'low-shedding-dogs': ['털 적은 강아지', '털 빠짐 적은 품종'],
  'low-shedding-cats': ['털 적은 고양이', '털 빠짐 적은 품종'],
  'small-dogs': ['소형견 종류', '10kg 미만'],
  'medium-dogs': ['중형견 종류', '10~25kg'],
  'large-dogs': ['대형견 종류', '25kg 이상'],
};

/* ───────── 공통 ───────── */

type Range = { min: number; max: number };
type Row = { b: BreedRow; p: CareProfile; name: string; mixed: boolean; life: Range | null; kg: Range | null };

export type ListTable = { h2: string; cols: { label: string; num?: boolean }[]; rows: { name: string; href?: string; cells: string[] }[]; fit?: boolean; tall?: boolean };
export type ListCopy = {
  sp: Sp;
  title: string;
  description: string;
  question: string;
  answerHead: string;
  answer: string;
  tables: ListTable[];
  faq: { q: string; a: string }[];
  related: { href: string; label: string }[];
  sources: { org: string; title: string; url: string }[];
  /** 사진 칸(종류 목록만) — 많이 키우는 순서 후보. 화면이 사진 있는 품종만 앞에서 8개 쓴다(사진은 lib/breedImage, 서버에서만 읽음) */
  gallery?: { breed_ko: string; name: string; href: string; sub: string }[];
  /** 구조화 데이터 날짜 — 없으면 LIST_UPDATED */
  updated?: string;
};

/** 품종 순서 — 국내 인기 품종(손으로 고른 FEATURED_BREEDS 순서) → AKC 2025 인기 순위(/ranking과 같은 자료) → 가나다 */
const akcRank = new Map((ranking.akc.top as { rank: number; breed_ko: string | null }[]).flatMap((x) => (x.breed_ko ? [[x.breed_ko, x.rank] as const] : [])));
const pop = (n: string) => {
  const i = FEATURED_BREEDS.indexOf(n);
  return i >= 0 ? i : 1000 + (akcRank.get(n) ?? 1000);
};
const byPop = (a: Row, b: Row) => pop(a.b.breed_ko) - pop(b.b.breed_ko) || a.name.localeCompare(b.name, 'ko');
/** 수명·몸무게 숫자를 그대로 써도 되는 행 — 품종 자료의 출처가 PetMD·위키백과·나무위키가 아닌 것 */
const UNTRUSTED = /petmd|wikipedia|namu|나무위키/i;
const trusted = (r: Row) => !UNTRUSTED.test(`${r.b.source_org ?? ''} ${r.b.source_url ?? ''}`);

/** 종류별 품종(체구가 제각각인 「믹스견」 줄은 뺀다 — 체구별 표를 따로 가진 안내판이 맡는다) */
function rowsOf(sp: Sp): Row[] {
  return BREEDS.filter((b) => b.species === sp && !/믹스견|믹스\/혼혈/.test(b.breed_ko)).flatMap((b) => {
    const p = careOf(b.breed_ko);
    return p ? [{ b, p, name: baseName(b), mixed: isMixed(b), life: parseRange(b.life_years), kg: parseRange(b.weight_kg) }] : [];
  });
}

const midOf = (r: Range) => (r.min + r.max) / 2;
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (!n) return 0;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
const one = (n: number) => `${Math.round(n * 10) / 10}`;
const half = (n: number) => `${Math.round(n * 2) / 2}`;
const rangeText = (r: Range | null, unit: string, f: (n: number) => string = (n) => `${n}`) => (r ? (r.min === r.max ? `${f(r.min)}${unit}` : `${f(r.min)}~${f(r.max)}${unit}`) : '-');
const lifeText = (r: Row) => rangeText(r.life, '년');
const kgText = (r: Row) => rangeText(r.kg, 'kg', fmtKg);
const kgMid = (r: Row) => (r.kg ? midOf(r.kg) : 0);
const lifeMid = (r: Row) => (r.life ? midOf(r.life) : 0);
/** 「말티즈·토이푸들·비숑프리제」 */
const names = (rs: Row[], n = 6) => rs.slice(0, n).map((r) => r.name).join('·');
/** 문장 끝 조사 — 목록의 마지막 이름에 맞춘다 */
const listJosa = (rs: Row[], n: number, pair: Parameters<typeof josa>[1]) => josa(names(rs, n), pair);
const meter = (p: CareProfile, label: string) => metersOf(p).find((m) => m.label === label)?.words ?? '';
const shedWords = (p: CareProfile) => meter(p, '털 빠짐');
/** 표 칸 전용 짧은 말 — 휴대폰 4칸 표에서 두세 줄로 꺾이거나 잘리지 않게(문장에는 원래 말을 쓴다) */
const trimCell = (p: CareProfile) => (p.trimWeeks ? `${p.trimWeeks[0]}~${p.trimWeeks[1]}주` : '없음');
const SHED_CELL = ['아주 적음', '적은 편', '보통', '많은 편', '아주 많음'];
const shedCell = (p: CareProfile) => SHED_CELL[p.shedding - 1];
const coatCell = (c: Coat) => (c === 'silky' ? '비단털' : COAT_LABEL[c]);
const link = (r: Row) => breedPath(r.b.breed_ko);
const gram = (e: { gramLo: number; gramHi: number }) => (e.gramLo === e.gramHi ? `약 ${e.gramLo}g` : `${e.gramLo}~${e.gramHi}g`);
const dogSizeWord = (kg: number) => (kg < 10 ? '소형' : kg < 25 ? '중형' : '대형');
/** 「곱슬털」+이나 / 「장모」+나 */
const orJosa = (w: string) => w + (hasBatchim(w) ? '이나' : '나');
/** 「곱슬털」+이라 / 「단모」+라 */
const raJosa = (w: string) => w + (hasBatchim(w) ? '이라' : '라');

/** 품종 표준 단체 — 표에 실린 품종이 실제로 쓴 단체만(데이터 source_org 글자로 고른다). 품종마다의 원문 링크는 각 안내판에 있다 */
const ORGS: [RegExp, { org: string; title: string; url: string }][] = [
  [/AKC|American Kennel/, { org: 'AKC', title: 'American Kennel Club — Dog Breeds', url: 'https://www.akc.org/dog-breeds/' }],
  [/FCI/, { org: 'FCI', title: 'Fédération Cynologique Internationale — Nomenclature', url: 'https://www.fci.be/en/Nomenclature/' }],
  [/UKC|United Kennel/, { org: 'UKC', title: 'United Kennel Club — Breed Standards', url: 'https://www.ukcdogs.com/breed-standards' }],
  [/ICatCare|International Cat Care/, { org: 'International Cat Care', title: 'Cat breeds', url: 'https://icatcare.org/advice/cat-breeds' }],
  [/TICA|International Cat Association/, { org: 'TICA', title: 'The International Cat Association — Breeds', url: 'https://tica.org/breeds/browse-all-breeds/' }],
  [/CFA|Cat Fanciers/, { org: 'CFA', title: "Cat Fanciers' Association — Breeds", url: 'https://cfa.org/breeds/' }],
];
const orgsOf = (rs: Row[]) => ORGS.filter(([re]) => rs.some((r) => re.test(`${r.b.source_org ?? ''} ${r.p.sources.map((s) => s.org).join(' ')}`))).map(([, s]) => s);

/** 국내에서 많이 키우는 순서(KB경영연구소 2025 — /ranking과 같은 자료). 품종이 아닌 응답·크기 구분 없는 「푸들」은 건너뛴다 */
const KB = ranking.korea;
const KB_SOURCE = { org: 'KB경영연구소', title: KB.source.title, url: KB.source.url };
const kbRows = (sp: Sp, all: Row[]) =>
  (KB[sp] as { breed_ko: string | null }[]).flatMap((x) => {
    const r = x.breed_ko ? all.find((y) => y.b.breed_ko === x.breed_ko) : undefined;
    return r ? [r] : [];
  });

const DOG_GROUPS: { cls: SizeClass[]; label: string; range: string }[] = [
  { cls: ['toy'], label: '초소형견', range: '4kg 미만' },
  { cls: ['small'], label: '소형견', range: '4~10kg' },
  { cls: ['medium'], label: '중형견', range: '10~25kg' },
  { cls: ['large'], label: '대형견', range: '25~45kg' },
  { cls: ['giant'], label: '초대형견', range: '45kg 이상' },
];
/** 고양이 체구 이름은 품종 안내판(SIZE_LABEL)과 같게 */
const CAT_GROUPS: { cls: SizeClass[]; label: string; range: string }[] = [
  { cls: ['small'], label: '소형', range: '3.5kg 미만' },
  { cls: ['medium'], label: '중형', range: '3.5~6kg' },
  { cls: ['large'], label: '대형', range: '6kg 이상' },
];
const sizeOf = (r: Row) => (r.p.species === 'dog' ? `${SIZE_LABEL[r.p.sizeClass]}견` : SIZE_LABEL[r.p.sizeClass]);
/** 검색 결과 설명 — 150자 안에서 문장 끝(요.)으로 자른다 */
const cut = (t: string, n = 150) => (t.length <= n ? t : t.slice(0, t.lastIndexOf('.', n) + 1) || t.slice(0, n));

/* ───────── 수명 ───────── */

function lifespanCopy(sp: Sp): ListCopy {
  const all = rowsOf(sp).filter(trusted);
  const pure = all.filter((r) => !r.mixed && r.life);
  const sk = sp === 'dog' ? '강아지' : '고양이';
  const mean = avg(pure.map(lifeMid));
  const lo = median(pure.map((r) => r.life!.min));
  const hi = median(pure.map((r) => r.life!.max));
  const byLife = [...pure].sort((a, b) => lifeMid(b) - lifeMid(a) || b.life!.max - a.life!.max || byPop(a, b));
  const longest = byLife.slice(0, 5);
  const shortest = [...byLife].reverse().slice(0, 3);
  const groups = (sp === 'dog' ? DOG_GROUPS : CAT_GROUPS).map((g) => ({ ...g, rs: pure.filter((r) => g.cls.includes(r.p.sizeClass)) })).filter((g) => g.rs.length);
  const gAvg = (cls: SizeClass[]) => avg(pure.filter((r) => cls.includes(r.p.sizeClass)).map(lifeMid));
  const lifeOf = (rs: Row[]) => rs.map((r) => `${r.name} ${lifeText(r)}`).join(', ');
  const kb = kbRows(sp, pure);

  let answer: string;
  const faq: { q: string; a: string }[] = [];
  if (sp === 'dog') {
    const [s, m, l, g] = [gAvg(['toy', 'small']), gAvg(['medium']), gAvg(['large']), gAvg(['giant'])];
    const falls = s > m && m > l && l >= g;
    answer =
      `품종 자료에 적힌 기대 수명으로 보면 강아지는 보통 ${half(lo)}~${half(hi)}년 살아요. 혼합견을 뺀 ${pure.length}종의 평균은 약 ${one(mean)}년이고, ` +
      `${falls ? '체구가 작을수록 긴 편이라 ' : '체구별로는 '}소형견 ${one(s)}년, 중형견 ${one(m)}년, 대형견 ${one(l)}년, 초대형견 ${one(g)}년이에요.`;
    const mixed = all.filter((r) => r.mixed && r.life);
    const sen = (size: string) => seniorStartMonths('dog', size) / 12;
    faq.push(
      { q: '강아지 평균 수명은 몇 년이에요?', a: `품종 표준 자료에 적힌 기대 수명을 모으면 평균 약 ${one(mean)}년, 대부분 ${half(lo)}~${half(hi)}년이에요. 같은 품종이라도 개체마다 차이가 있어요.` },
      { q: '수명이 긴 강아지 품종은요?', a: `${lifeOf(longest)}처럼 기대 수명이 긴 편인 품종이 있어요.` },
      { q: '대형견 수명은 얼마나 돼요?', a: `대형견(25~45kg)은 평균 약 ${one(l)}년, 초대형견(45kg 이상)은 약 ${one(g)}년이에요. 가장 짧게 적힌 품종은 ${lifeOf(shortest)}이에요.` },
      ...(kb.length ? [{ q: '많이 키우는 강아지 품종 수명은요?', a: `우리나라에서 많이 키우는 순서(KB경영연구소 2025)로 ${lifeOf(kb)}이에요.` }] : []),
      { q: '노령견은 몇 살부터예요?', a: `소형견은 ${sen('소형')}살, 중형견은 ${sen('중형')}살, 대형견은 ${sen('대형')}살부터 노령기로 봐요. 노령기에는 건강검진을 6개월마다 받는 게 권장돼요.` },
      {
        q: '10살 강아지는 사람 나이로 몇 살이에요?',
        a: `소형견은 약 ${humanAge('dog', 120, '소형')}살, 중형견은 약 ${humanAge('dog', 120, '중형')}살, 대형견은 약 ${humanAge('dog', 120, '대형')}살이에요. 체구가 클수록 빨리 나이 들어요.`,
      },
      ...(mixed.length
        ? [{ q: '말티푸·폼피츠 같은 혼합견 수명은요?', a: `공인 품종 표준이 없어 위 평균과 표에서 뺐어요. 품종 안내판에는 부모 품종을 기준으로 보통 ${half(median(mixed.map((r) => r.life!.min)))}~${half(median(mixed.map((r) => r.life!.max)))}년으로 적었어요.` }]
        : []),
    );
  } else {
    const top = byLife.filter((r) => r.life!.max === byLife[0].life!.max);
    answer = `품종 자료에 적힌 기대 수명으로 보면 고양이는 보통 ${half(lo)}~${half(hi)}년 살아요. 품종 ${pure.length}종의 평균은 약 ${one(mean)}년이고, ${listJosa(top, 4, '과/와')} 같은 품종은 ${top[0].life!.max}년까지 적혀 있어요.`;
    faq.push(
      { q: '고양이 평균 수명은 몇 년이에요?', a: `품종 표준 자료에 적힌 기대 수명을 모으면 평균 약 ${one(mean)}년, 대부분 ${half(lo)}~${half(hi)}년이에요. 같은 품종이라도 개체마다 차이가 있어요.` },
      { q: '오래 사는 고양이 품종은요?', a: `${lifeOf(longest)}처럼 기대 수명이 긴 편인 품종이 있어요.` },
      ...(kb.length ? [{ q: '많이 키우는 고양이 품종 수명은요?', a: `우리나라에서 많이 키우는 순서(KB경영연구소 2025)로 ${lifeOf(kb)}이에요.` }] : []),
      { q: '고양이는 몇 살부터 노령묘예요?', a: 'AAHA·AAFP 생애 단계 기준으로 7~10살은 성숙한 성묘, 10살이 넘으면 노령묘예요. 노령기에는 건강검진을 6개월마다 받는 게 권장돼요.' },
      { q: '15살 고양이는 사람 나이로 몇 살이에요?', a: `약 ${humanAge('cat', 180)}살이에요. 20살이면 약 ${humanAge('cat', 240)}살이에요. 첫해를 사람 15살, 두 살을 24살로 보고 그 뒤로 해마다 약 4살씩 더해요.` },
    );
  }

  // 수명 표는 3칸 — 이름을 「·」로 이어 쓴 칸은 휴대폰에서 줄이 안 바뀌어 넘친다(수명이 긴 품종은 문답에, 몸무게는 체구 목록에)
  const groupTable: ListTable = {
    h2: `체구별 ${sk} 평균 수명`,
    cols: [{ label: '체구' }, { label: '품종 수', num: true }, { label: '평균 수명', num: true }],
    rows: groups.map((g) => ({ name: `${g.label}(${g.range})`, cells: [`${g.rs.length}종`, `약 ${one(avg(g.rs.map(lifeMid)))}년`] })),
    fit: true,
  };
  const allTable: ListTable = {
    h2: `품종별 ${sk} 수명표 (${pure.length}종)`,
    cols: [{ label: '품종' }, { label: '체구' }, { label: '수명', num: true }],
    rows: byLife.map((r) => ({ name: r.name, href: link(r), cells: [sizeOf(r), lifeText(r)] })),
    fit: true,
    tall: true,
  };

  return {
    sp,
    title: sp === 'dog' ? '강아지 수명, 평균 몇 년? 소형견·대형견 품종별 수명표' : '고양이 수명, 평균 몇 년? 품종별 수명표',
    description: cut(answer),
    question: `${sk} ${pure.length}종의 기대 수명을 품종 표준 자료로 모아 체구별 평균과 함께 정리했어요.`,
    answerHead: `${sk} 수명은 평균 몇 년이에요?`,
    answer,
    tables: [groupTable, allTable],
    faq,
    related: [
      ...(sp === 'dog'
        ? [
            { href: '/age/dog/10', label: '10살 강아지 사람 나이' },
            { href: listPath('small-dogs'), label: LIST_LINK['small-dogs'] },
            { href: listPath('large-dogs'), label: LIST_LINK['large-dogs'] },
            { href: listPath('cat-lifespan'), label: '고양이 수명' },
          ]
        : [
            { href: '/age/cat/15', label: '15살 고양이 사람 나이' },
            { href: breedPath('코리안숏헤어'), label: '코리안숏헤어 키우기' },
            { href: listPath('low-shedding-cats'), label: LIST_LINK['low-shedding-cats'] },
            { href: listPath('dog-lifespan'), label: '강아지 수명' },
          ]),
      { href: '/age', label: '나이별 사람 나이' },
      { href: '/guide/dog-breed-weight', label: '품종별 표준 체중·수명표' },
    ],
    sources: [...orgsOf(pure), AGE_SOURCES[sp], ...(kb.length ? [KB_SOURCE] : [])],
  };
}

/* ───────── 털 빠짐 ───────── */

function sheddingCopy(sp: Sp): ListCopy {
  const all = rowsOf(sp);
  const sk = sp === 'dog' ? '강아지' : '고양이';
  const l1 = all.filter((r) => r.p.shedding === 1).sort(byPop);
  const l2 = all.filter((r) => r.p.shedding === 2).sort(byPop);
  const many = all.filter((r) => r.p.shedding >= (sp === 'dog' ? 5 : 4)).sort(byPop);
  const coatRank = (rs: Row[]) =>
    [...rs.reduce((m, r) => m.set(r.p.coat, (m.get(r.p.coat) ?? 0) + 1), new Map<Coat, number>())].sort((a, b) => b[1] - a[1]).map(([c]) => COAT_LABEL[c]);
  const trimmed = l1.filter((r) => r.p.trimWeeks);
  const daily = l1.filter((r) => r.p.brushing === 'daily');
  const tLo = median(trimmed.map((r) => r.p.trimWeeks![0]));
  const tHi = median(trimmed.map((r) => r.p.trimWeeks![1]));
  const orgNames = sp === 'dog' ? 'AKC·FCI' : 'TICA·CFA·International Cat Care';

  // 표는 4칸까지 — 휴대폰(375px)에서 옆으로 넘치지 않게(gtable--fit). 개는 미용 주기가 품종마다 달라 그 칸을, 고양이는 거의 미용이 없어 빗질 칸을 둔다
  const table = (h2: string, rs: Row[]): ListTable => ({
    h2,
    cols: [{ label: '품종' }, { label: '체구' }, { label: '털' }, { label: sp === 'dog' ? '미용 주기' : '빗질' }],
    rows: rs.map((r) => ({ name: r.name, href: link(r), cells: [sizeOf(r), coatCell(r.p.coat), sp === 'dog' ? trimCell(r.p) : BRUSH_LABEL[r.p.brushing]] })),
    fit: true,
  });
  const popular = FEATURED_BREEDS.map((n) => all.find((r) => r.b.breed_ko === n)).filter((r): r is Row => !!r);
  const popTable: ListTable = {
    h2: `인기 ${sk} 품종 털 빠짐`,
    cols: [{ label: '품종' }, { label: '털 빠짐' }, { label: '털' }, { label: '빗질' }],
    rows: popular.map((r) => ({ name: r.name, href: link(r), cells: [shedCell(r.p), coatCell(r.p.coat), BRUSH_LABEL[r.p.brushing]] })),
    fit: true,
  };

  let answer: string;
  const faq: { q: string; a: string }[] = [];
  if (sp === 'dog') {
    const coats = coatRank(l1).slice(0, 2);
    const small1 = l1.filter((r) => r.p.sizeClass === 'toy' || r.p.sizeClass === 'small');
    const doubleMany = many.filter((r) => r.p.coat === 'double').length > many.length / 2;
    answer =
      `털 빠짐이 「아주 적은」 강아지는 ${l1.length}종이에요. ${names(l1, 5)}처럼 ${coats.length > 1 ? `${orJosa(coats[0])} ${josa(coats[1], '을/를')}` : josa(coats[0], '을/를')} 가진 품종이 많고, 「적은 편」까지 넓히면 ${l1.length + l2.length}종이에요.` +
      (trimmed.length ? ` 대신 털이 아주 적게 빠지는 ${l1.length}종 가운데 ${trimmed.length}종은 보통 ${half(tLo)}~${half(tHi)}주마다 전문 미용이 필요해요.` : '');
    faq.push(
      ...(small1.length ? [{ q: '털 안 빠지는 소형견은요?', a: `${names(small1, 8)}처럼 다 커도 10kg이 안 되면서 털 빠짐이 아주 적은 품종이 ${small1.length}종이에요.` }] : []),
      {
        q: '털이 덜 빠지면 관리가 편한가요?',
        a: `털 빠짐이 아주 적은 ${l1.length}종 가운데 ${daily.length}종은 매일 빗질이${trimmed.length ? `, ${trimmed.length}종은 ${half(tLo)}~${half(tHi)}주마다 전문 미용이` : ''} 필요해요. 빠지는 털이 적은 대신 빗질·미용 시간이 드는 편이에요.`,
      },
      ...(many.length ? [{ q: '털이 많이 빠지는 강아지는요?', a: `털 빠짐이 「아주 많은」 품종은 ${names(many, 8)} 등 ${many.length}종이에요.${doubleMany ? ' 대부분 속털이 있는 이중모라 털갈이 철에 한꺼번에 빠져요.' : ''}` }] : []),
    );
  } else {
    const hairless = l1.filter((r) => r.p.coat === 'hairless');
    const curly = l1.filter((r) => r.p.coat === 'curly');
    const kinds = [hairless.length ? `${names(hairless, 3)}처럼 털이 없는 품종` : '', curly.length ? `${names(curly, 3)}처럼 곱슬털 품종` : ''].filter(Boolean);
    const kb = kbRows('cat', all);
    const korean = all.find((r) => r.b.breed_ko === '코리안숏헤어');
    const kbOthers = kb.filter((r) => r !== korean);
    answer =
      `털 빠짐이 가장 적은 고양이는 ${kinds.join('과 ')}, 모두 ${l1.length}종이에요.${hairless.length ? ' 털이 없는 품종은 빗질 대신 피부를 자주 닦아 줘야 해요.' : ''}` +
      ` 「적은 편」인 품종은 ${l2.length}종으로 ${names(l2, 4)} 등이 있어요.`;
    faq.push(
      ...(korean ? [{ q: '코리안숏헤어(코숏)는 털이 많이 빠지나요?', a: `품종 안내판 기준 털 빠짐이 「${shedWords(korean.p)}」이에요. ${raJosa(COAT_LABEL[korean.p.coat])} 빗질은 ${josa(BRUSH_LABEL[korean.p.brushing], '이/가')} 알맞아요.` }] : []),
      ...(kbOthers.length ? [{ q: '많이 키우는 고양이 품종의 털 빠짐은요?', a: `우리나라에서 많이 키우는 순서(KB경영연구소 2025)로 ${kbOthers.map((r) => `${r.name} 「${shedWords(r.p)}」`).join(', ')}이에요.` }] : []),
      ...(many.length ? [{ q: '털이 많이 빠지는 고양이는요?', a: `털 빠짐이 「많은 편」 이상인 품종은 ${names(many, 8)} 등 ${many.length}종이에요.` }] : []),
    );
  }
  faq.push({ q: '털 빠짐 눈금은 어떻게 정했나요?', a: `${orgNames} 같은 품종 표준 단체의 품종 정보와 털 종류를 바탕으로 마이펫이 1(아주 적어요)부터 5(아주 많아요)까지 나눈 값이에요. 품종 안내판의 「털 빠짐」 눈금과 같아요.` });

  const lowSet = new Set([...l1, ...l2].map((r) => r.b.breed_ko));
  const pairs = comparePairs()
    .filter(([a, b]) => a.species === sp && lowSet.has(a.breed_ko) && lowSet.has(b.breed_ko))
    .slice(0, 3);

  return {
    sp,
    title: `털 안 빠지는 ${sk} 있을까? 털 빠짐 적은 품종 ${l1.length + l2.length}종`,
    description: cut(answer),
    question: `털 빠짐 눈금이 가장 낮은 품종부터 체구·털 종류·${sp === 'dog' ? '미용 주기' : '빗질'}를 함께 정리했어요.`,
    answerHead: `털 안 빠지는 ${sk}, 어떤 품종이에요?`,
    answer,
    tables: [table(`털 빠짐 아주 적은 ${sk} (${l1.length}종)`, l1), table(`털 빠짐 적은 편인 ${sk} (${l2.length}종)`, l2), popTable],
    faq,
    related: [
      ...pairs.map(([a, b]) => ({ href: comparePath(a, b), label: `${baseName(a)} vs ${baseName(b)}` })),
      ...(sp === 'dog'
        ? [
            { href: listPath('low-shedding-cats'), label: LIST_LINK['low-shedding-cats'] },
            { href: listPath('small-dogs'), label: LIST_LINK['small-dogs'] },
            { href: listPath('dog-lifespan'), label: '강아지 수명' },
          ]
        : [
            { href: listPath('low-shedding-dogs'), label: LIST_LINK['low-shedding-dogs'] },
            { href: listPath('cat-lifespan'), label: '고양이 수명' },
          ]),
      { href: '/breed', label: '품종 안내판 — 체구·털 빠짐으로 거르기' },
    ],
    sources: [...orgsOf([...l1, ...l2, ...popular]), ...(sp === 'cat' ? [KB_SOURCE] : [])],
  };
}

/* ───────── 체구(강아지) ───────── */

type SizeSlug = 'small-dogs' | 'medium-dogs' | 'large-dogs';
/** sub = 답 문단에서 따로 세는 작은 묶음(초소형견·초대형견). kgs = 사료 양 문답과 체중별 페이지 링크에 쓰는 몸무게 */
const SIZE_PAGES: Record<SizeSlug, { label: string; what: string; short: string; groups: typeof DOG_GROUPS; sub?: { cls: SizeClass; text: string }; kgs: number[] }> = {
  'small-dogs': { label: '소형견', what: '다 커도 몸무게가 10kg이 안 되는', short: '다 커도 10kg 안 되는', groups: DOG_GROUPS.slice(0, 2), sub: { cls: 'toy', text: '4kg도 안 되는 초소형견' }, kgs: [3, 5, 8] },
  'medium-dogs': { label: '중형견', what: '다 크면 몸무게가 10~25kg인', short: '다 크면 10~25kg인', groups: DOG_GROUPS.slice(2, 3), kgs: [12, 15, 20] },
  'large-dogs': { label: '대형견', what: '다 크면 몸무게가 25kg이 넘는', short: '다 크면 25kg 넘는', groups: DOG_GROUPS.slice(3), sub: { cls: 'giant', text: '45kg이 넘는 초대형견' }, kgs: [30, 35, 40] },
};
const HEALTH_FLAGS = (Object.keys(FLAG_SHORT) as Flag[]).filter((f) => FLAG_SHORT[f].group === 'health');

function sizeCopy(slug: SizeSlug): ListCopy {
  const c = SIZE_PAGES[slug];
  const cls = c.groups.flatMap((g) => g.cls);
  const rs = rowsOf('dog').filter((r) => trusted(r) && cls.includes(r.p.sizeClass));
  const byKg = [...rs].sort((a, b) => kgMid(a) - kgMid(b) || byPop(a, b));
  const popular = [...rs].sort(byPop);
  const L = c.label;
  const exLo = median(rs.map((r) => r.p.exerciseMin[0]));
  const exHi = median(rs.map((r) => r.p.exerciseMin[1]));
  const pure = rs.filter((r) => !r.mixed && r.life);
  const lifeAvg = avg(pure.map(lifeMid));
  const sub = c.groups.length > 1 ? c.groups.map((g) => ({ ...g, rs: byKg.filter((r) => g.cls.includes(r.p.sizeClass)) })) : [];
  const subN = c.sub ? rs.filter((r) => r.p.sizeClass === c.sub!.cls).length : 0;
  const answer =
    `${josa(L, '은/는')} ${c.what} 개예요. 마이펫 품종 안내판에는 ${rs.length}종이 있${c.sub && subN ? `고, 그중 ${josa(c.sub.text, '이/가')} ${subN}종이에요` : '어요'}. ` +
    `${listJosa(popular, 6, '과/와')} 같은 품종이 여기에 들어요. 하루 산책·운동 시간은 품종 중간값으로 ${half(exLo)}~${half(exHi)}분이에요.`;

  const low = popular.filter((r) => r.p.shedding <= 1);
  const lowShed = low.length ? low : popular.filter((r) => r.p.shedding <= 2);
  const quiet = popular.filter((r) => r.p.voice <= 2);
  const flagCount = HEALTH_FLAGS.map((f) => [f, rs.filter((r) => r.p.flags.includes(f)).length] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);
  const danger = popular.filter((r) => r.p.flags.includes('dangerous'));
  const feed = (kg: number) => gram(dailyFeeding('dog', kg, 36, true, dogSizeWord(kg)));

  const faq: { q: string; a: string }[] = [
    ...(lowShed.length
      ? [{ q: `털이 덜 빠지는 ${josa(L, '은/는')}요?`, a: `${names(lowShed, 8)} 등 ${lowShed.length}종은 털 빠짐이 ${low.length ? '「아주 적어요」인 품종이에요' : '「적은 편」 이하인 품종이에요'}.` }]
      : []),
    ...(quiet.length ? [{ q: `덜 짖는 ${josa(L, '은/는')}요?`, a: `품종 안내판의 짖음 눈금이 「적은 편」 이하인 품종은 ${names(quiet, 8)} 등 ${quiet.length}종이에요. 같은 품종이라도 훈련과 환경에 따라 달라요.` }] : []),
    { q: `${L} 하루 사료 양은 얼마예요?`, a: `중성화한 성견 기준으로 ${c.kgs.map((kg) => `${kg}kg이면 ${feed(kg)}`).join(', ')} 안팎이에요. 지금 몸무게로 보려면 체중별 사료 양 표를 보세요.` },
    ...(flagCount.length
      ? [{ q: `${L}에게 자주 보고되는 질환은요?`, a: `${L} ${rs.length}종 가운데 ${flagCount.map(([f, n]) => `${josa(FLAG_SHORT[f].label, '이/가')} 보고되는 품종이 ${n}종`).join(', ')}이에요. 품종마다 안내판의 건강 칸에 정리했어요.` }]
      : []),
    ...(pure.length ? [{ q: `${L} 수명은요?`, a: `혼합견을 뺀 ${pure.length}종의 기대 수명 평균은 약 ${one(lifeAvg)}년이에요. 품종마다의 수명은 위 표에 있어요.` }] : []),
    ...(danger.length ? [{ q: `${L} 중 맹견은요?`, a: `${listJosa(danger, 6, '은/는')} 동물보호법상 맹견이라 사육허가·책임보험 같은 의무가 있어요.` }] : []),
  ];

  // 4칸까지(휴대폰 폭) — 하루 산책은 답 문단의 중간값과 각 품종 안내판에
  const table = (h2: string, list: Row[]): ListTable => ({
    h2,
    cols: [{ label: '품종' }, { label: '다 큰 몸무게', num: true }, { label: '수명', num: true }, { label: '털 빠짐' }],
    rows: list.map((r) => ({ name: r.name, href: link(r), cells: [kgText(r), lifeText(r), shedCell(r.p)] })),
    fit: true,
    tall: list.length > 25,
  });
  const tables = sub.length ? sub.map((g) => table(`${g.label}(${g.range}) ${g.rs.length}종`, g.rs)) : [table(`${L} ${rs.length}종 한눈에`, byKg)];

  const others = (Object.keys(SIZE_PAGES) as SizeSlug[]).filter((s) => s !== slug);
  return {
    sp: 'dog',
    title: `${L} 종류 — ${c.short} 강아지 ${rs.length}종`,
    description: cut(answer),
    question: `${L} ${rs.length}종의 다 큰 몸무게·수명·털 빠짐을 몸무게 순서로 정리했어요.`,
    answerHead: `${josa(L, '은/는')} 어떤 품종이에요?`,
    answer,
    tables,
    faq,
    related: [
      ...others.map((s) => ({ href: listPath(s), label: LIST_LINK[s] })),
      ...c.kgs.map((kg) => ({ href: `/weight/dog/${kg}`, label: `${kg}kg 강아지 하루 사료 양` })),
      { href: listPath('dog-lifespan'), label: '강아지 수명' },
      ...(danger.length ? [{ href: '/guide/dangerous-dogs', label: '맹견 5종과 사육허가제·책임보험' }] : []),
    ],
    sources: orgsOf(rs),
  };
}

/* ───────── 종류(전체) — 2026-12-03 ─────────
 * 「강아지 종류」「고양이 종류」는 품종을 하나씩 찾는 검색어가 아니라 「어떤 종류가 있나」를 훑어보는 검색어다 → 사진 8장 + 체구(개)·털 길이(고양이)별 전체 표.
 * 표에는 숫자를 두지 않는다(체구·털·털 빠짐·짖음/빗질 = lib/data/care 값) — 몸무게·수명 숫자는 출처 규칙(UNTRUSTED)이 걸려 체구·수명 목록이 맡는다.
 */

type SrcRef = { org: string; title: string; url: string };
/** 원문으로 확인한 문답(2026-12-03 조사 — 공식 단체·수의 기관 원문). 근거는 sources에 함께 싣는다 */
const BREEDS_FAQ: { teacup: { q: string; a: string; sources: SrcRef[] } | null; shortLeg: { q: string; a: string; sources: SrcRef[] } | null } = {
  teacup: null,
  shortLeg: null,
};

const CAT_COATS: { label: string; coats: Coat[] }[] = [
  { label: '짧은 털(단모) 고양이', coats: ['short', 'double', 'wire'] },
  { label: '긴 털(장모) 고양이', coats: ['long', 'silky'] },
  { label: '곱슬털 고양이', coats: ['curly'] },
  { label: '털 없는 고양이', coats: ['hairless'] },
];

/** KB 2025 표의 이름 그대로(품종이 아닌 응답은 뺀다) — 「말티즈·푸들·믹스견…」 */
const kbNames = (sp: Sp) =>
  (KB[sp] as { name: string; breed_ko: string | null; is_breed?: boolean }[])
    .filter((x) => x.is_breed !== false)
    .map((x) => (x.breed_ko && !/믹스견/.test(x.breed_ko) ? baseName({ breed_ko: x.breed_ko } as BreedRow) : x.name));

/** 종류 목록은 안내판 전체 수와 맞춘다(맨 위 「준비물 1순위」 카드가 「품종 130종 중」이라고 센다) — 다른 목록이 빼는 「믹스견(잡종)」·「믹스/혼혈 고양이」 줄도 넣는다 */
function allRowsOf(sp: Sp): Row[] {
  return BREEDS.filter((b) => b.species === sp).flatMap((b) => {
    const p = careOf(b.breed_ko);
    return p ? [{ b, p, name: baseName(b), mixed: isMixed(b), life: parseRange(b.life_years), kg: parseRange(b.weight_kg) }] : [];
  });
}

function breedsCopy(sp: Sp): ListCopy {
  const all = allRowsOf(sp);
  const sk = sp === 'dog' ? '강아지' : '고양이';
  const popular = [...all].sort(byPop);
  const kb = kbNames(sp);
  const mixed = popular.filter((r) => r.mixed);
  const gallery = popular.slice(0, 16).map((r) => ({ breed_ko: r.b.breed_ko, name: r.name, href: link(r), sub: sp === 'dog' ? sizeOf(r) : `${SIZE_LABEL[r.p.sizeClass]} · ${coatCell(r.p.coat)}` }));

  const faq: { q: string; a: string }[] = [];
  let answer: string;
  let tables: ListTable[];
  let related: { href: string; label: string }[];
  let title: string;
  let question: string;

  if (sp === 'dog') {
    const groups = DOG_GROUPS.map((g) => ({ ...g, rs: popular.filter((r) => !r.mixed && g.cls.includes(r.p.sizeClass)) })).filter((g) => g.rs.length);
    const pure = all.length - mixed.length;
    answer =
      `마이펫 품종 안내판에 있는 강아지는 ${all.length}종이에요. 공인 품종 ${pure}종을 체구로 나누면 ${groups.map((g) => `${g.label} ${g.rs.length}종`).join(', ')}이고, ` +
      `${mixed.length ? `${listJosa(mixed, 3, '과/와')} 같은 혼합견이 ${mixed.length}종 더 있어요. ` : ''}` +
      `우리나라에서 많이 키우는 강아지는 ${kb.slice(0, 5).join('·')} 순이에요(KB경영연구소 2025).`;
    const table = (h2: string, rs: Row[]): ListTable => ({
      h2,
      cols: [{ label: '품종' }, { label: '털' }, { label: '털 빠짐' }, { label: '짖음' }],
      rows: rs.map((r) => ({ name: r.name, href: link(r), cells: [coatCell(r.p.coat), shedCell(r.p), SHED_CELL[r.p.voice - 1]] })),
      fit: true,
      tall: rs.length > 25,
    });
    tables = [...groups.map((g) => table(`${g.label}(${g.range}) ${g.rs.length}종`, g.rs)), ...(mixed.length ? [table(`혼합견 ${mixed.length}종`, mixed)] : [])];
    const quiet = popular.filter((r) => r.p.voice <= 1 && !r.mixed);
    const low = popular.filter((r) => r.p.shedding <= 1);
    const danger = popular.filter((r) => r.p.flags.includes('dangerous'));
    faq.push(
      { q: '강아지 품종은 모두 몇 가지예요?', a: `세계 단체마다 인정하는 품종 수가 달라요. 마이펫 안내판에는 국내에서 키우거나 찾는 품종 위주로 ${all.length}종을 정리했고, 품종마다 사료 양·산책·미용·준비물을 따로 볼 수 있어요.` },
      { q: '많이 키우는 강아지 품종은요?', a: `KB경영연구소 「2025 한국 반려동물 보고서」에서 많이 키운다고 답한 순서는 ${josa(kb.join('·'), '이에요/예요')}.` },
      ...(low.length ? [{ q: '털이 덜 빠지는 강아지는요?', a: `털 빠짐 눈금이 「아주 적은」 품종은 ${names(low, 6)} 등 ${low.length}종이에요. 대신 빗질·미용이 자주 필요한 품종이 많아요.` }] : []),
      ...(quiet.length ? [{ q: '덜 짖는 강아지는요?', a: `품종 안내판의 짖음 눈금이 가장 낮은 품종은 ${names(quiet, 6)} 등 ${quiet.length}종이에요. 같은 품종이라도 훈련과 환경에 따라 달라요.` }] : []),
      ...(mixed.length ? [{ q: `${josa(names(mixed, 2), '은/는')} 품종인가요?`, a: `두 품종을 섞은 혼합견이라 공인 품종 표준이 없어요. 그래서 다 큰 몸무게·수명도 부모 품종을 기준으로 넓게 잡아요.` }] : []),
      ...(BREEDS_FAQ.teacup ? [{ q: BREEDS_FAQ.teacup.q, a: BREEDS_FAQ.teacup.a }] : []),
      ...(danger.length ? [{ q: '맹견으로 정해진 품종은요?', a: `${listJosa(danger, 6, '은/는')} 동물보호법상 맹견이라 사육허가·책임보험 같은 의무가 있어요.` }] : []),
    );
    title = `강아지 종류 ${all.length}종 — 소형견·중형견·대형견 품종 이름과 특징`;
    question = `강아지 ${all.length}종을 체구별로 나눠 털·털 빠짐·짖음을 한 표에 정리했어요. 많이 키우는 품종은 사진으로 먼저 보여 드려요.`;
    related = [
      { href: listPath('small-dogs'), label: LIST_LINK['small-dogs'] },
      { href: listPath('medium-dogs'), label: LIST_LINK['medium-dogs'] },
      { href: listPath('large-dogs'), label: LIST_LINK['large-dogs'] },
      { href: listPath('low-shedding-dogs'), label: LIST_LINK['low-shedding-dogs'] },
      { href: listPath('dog-lifespan'), label: '강아지 수명' },
      { href: listPath('cat-breeds'), label: '고양이 종류' },
      ...(danger.length ? [{ href: '/guide/dangerous-dogs', label: '맹견 5종과 사육허가제·책임보험' }] : []),
    ];
  } else {
    const groups = CAT_COATS.map((g) => ({ ...g, rs: popular.filter((r) => g.coats.includes(r.p.coat)) })).filter((g) => g.rs.length);
    const big = popular.filter((r) => r.p.sizeClass === 'large');
    answer =
      `마이펫 품종 안내판에 있는 고양이는 ${all.length}종이에요. 털 길이로 나누면 ${groups.map((g) => `${g.label.replace(/ 고양이$/, '')} ${g.rs.length}종`).join(', ')}이에요. ` +
      `우리나라에서 많이 키우는 고양이는 ${kb.slice(0, 5).join('·')} 순이에요(KB경영연구소 2025).`;
    const table = (h2: string, rs: Row[]): ListTable => ({
      h2,
      cols: [{ label: '품종' }, { label: '체구' }, { label: '털 빠짐' }, { label: '빗질' }],
      rows: rs.map((r) => ({ name: r.name, href: link(r), cells: [SIZE_LABEL[r.p.sizeClass], shedCell(r.p), BRUSH_LABEL[r.p.brushing]] })),
      fit: true,
      tall: rs.length > 25,
    });
    tables = groups.map((g) => table(`${g.label} ${g.rs.length}종`, g.rs));
    const hairless = popular.filter((r) => r.p.coat === 'hairless');
    faq.push(
      { q: '고양이 품종은 모두 몇 가지예요?', a: `등록 단체마다 인정하는 품종 수가 달라요. 마이펫 안내판에는 ${all.length}종을 정리했고, 품종마다 사료 양·빗질·화장실·준비물을 따로 볼 수 있어요.` },
      { q: '많이 키우는 고양이 품종은요?', a: `KB경영연구소 「2025 한국 반려동물 보고서」에서 많이 키운다고 답한 순서는 ${josa(kb.join('·'), '이에요/예요')}.` },
      ...(big.length ? [{ q: '덩치가 큰 고양이 품종은요?', a: `품종 안내판에서 대형으로 분류한 고양이는 ${names(big, 6)} 등 ${big.length}종이에요.` }] : []),
      ...(hairless.length ? [{ q: '털 없는 고양이는요?', a: `${listJosa(hairless, 3, '이/가')} 있어요. 털이 없는 대신 피부를 자주 닦아 주고 추위를 막아 줘야 해요.` }] : []),
      ...(BREEDS_FAQ.shortLeg ? [{ q: BREEDS_FAQ.shortLeg.q, a: BREEDS_FAQ.shortLeg.a }] : []),
    );
    title = `고양이 종류 ${all.length}종 — 단모·장모·털 없는 고양이 품종 이름과 특징`;
    question = `고양이 ${all.length}종을 털 길이별로 나눠 체구·털 빠짐·빗질을 한 표에 정리했어요. 많이 키우는 품종은 사진으로 먼저 보여 드려요.`;
    related = [
      { href: listPath('low-shedding-cats'), label: LIST_LINK['low-shedding-cats'] },
      { href: listPath('cat-lifespan'), label: '고양이 수명' },
      { href: breedPath('코리안숏헤어'), label: '코리안숏헤어 키우기' },
      { href: listPath('dog-breeds'), label: '강아지 종류' },
    ];
  }

  return {
    sp,
    title,
    description: cut(answer),
    question,
    answerHead: `${sk} 종류는 몇 가지예요?`,
    answer,
    tables,
    faq,
    related: [...related, { href: '/breed', label: '품종 안내판 — 체구·털 빠짐으로 거르기' }, { href: '/ranking', label: '인기 품종 순위' }],
    sources: [
      ...orgsOf(all),
      KB_SOURCE,
      ...((sp === 'dog' ? BREEDS_FAQ.teacup : BREEDS_FAQ.shortLeg)?.sources ?? []),
    ],
    gallery,
    updated: BREEDS_LIST_UPDATED,
  };
}

export function listCopy(slug: ListSlug): ListCopy {
  switch (slug) {
    case 'dog-breeds':
      return breedsCopy('dog');
    case 'cat-breeds':
      return breedsCopy('cat');
    case 'dog-lifespan':
      return lifespanCopy('dog');
    case 'cat-lifespan':
      return lifespanCopy('cat');
    case 'low-shedding-dogs':
      return sheddingCopy('dog');
    case 'low-shedding-cats':
      return sheddingCopy('cat');
    default:
      return sizeCopy(slug);
  }
}

/** 품종 페이지(안내판·개월별 몸무게) 아래에 붙일 모아 보기 링크 — 그 품종이 들어 있는 목록만 */
export function listsForBreed(p: CareProfile | null, species: string): { href: string; label: string }[] {
  if (!p) return [];
  const dog = species === 'dog';
  const out: { href: string; label: string }[] = [];
  if (dog) {
    const s: SizeSlug = p.sizeClass === 'toy' || p.sizeClass === 'small' ? 'small-dogs' : p.sizeClass === 'medium' ? 'medium-dogs' : 'large-dogs';
    out.push({ href: listPath(s), label: `다른 ${LIST_LINK[s]}` });
  }
  out.push({ href: listPath(dog ? 'dog-lifespan' : 'cat-lifespan'), label: LIST_LINK[dog ? 'dog-lifespan' : 'cat-lifespan'] });
  if (p.shedding <= 2) out.push({ href: listPath(dog ? 'low-shedding-dogs' : 'low-shedding-cats'), label: LIST_LINK[dog ? 'low-shedding-dogs' : 'low-shedding-cats'] });
  out.push({ href: listPath(dog ? 'dog-breeds' : 'cat-breeds'), label: LIST_LINK[dog ? 'dog-breeds' : 'cat-breeds'] });
  return out;
}
