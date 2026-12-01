/**
 * 맨 위 「준비물 1순위」 카드 두 장(components/TopCards)의 데이터 — 빌드 때 품종 데이터로 정한다(손으로 고르지 않는다). 서버 전용(품종 데이터 전체를 싣는다).
 *
 * 고르는 법(2026-12-01):
 *   품종 1순위   = 그 품종에 맞는 모든 칸(사료~집) 카드 중 점수 1위(lib/shop topPick — 같은 점수면 SLOTS 순서)
 *   매일 쓰는 것 = 사료·간식·배변 칸 중 위 카드를 뺀 점수 1위
 *   종 1순위     = 그 종 품종마다 1순위를 뽑았을 때 가장 많은 품종에서 1순위였던 카드(근거 「강아지 품종 130종 중 75종에서 1순위」)
 * 근거 한 줄 = 품종 사실 꼬리표(lib/shop whyOf — 「무릎(슬개골) 주의 품종」)가 있으면 그것, 없으면 GENERIC.
 * ⚠️ 「가성비」 금지(가격 근거 없음), 효능·「최고」·「최저가」 금지 — lib/shop.ts 머리말.
 *
 * 클라이언트로 넘기는 크기를 줄이려고 카드·근거는 목록에 한 번씩만 싣고 품종은 묶음 번호만 가리킨다
 * (모든 페이지 HTML에 실린다 — 같은 결과의 품종은 같은 묶음을 쓴다).
 */
import { ART } from '@/components/board/ShopCards';
import type { TopCard, TopCardData, TopSet } from '@/components/TopCards';
import { baseName } from './breedSeo';
import { breedSlugOf } from './breedSlug';
import { careOf, careProfiles } from './care';
import { BREEDS } from './growth';
import { GUIDES } from './guides';
import { LISTS } from './breedLists';
import { ALL_CATS, DAILY_CATS, SLOTS, topPick, type Pick } from './shop';

const GENERIC = '체구·털·생활 특징으로 매긴 순서';
const SP_KO = { dog: '강아지', cat: '고양이' } as const;
type Sp = keyof typeof SP_KO;

/** 법·제도 가이드 중 개에게만 해당하는 글(목줄·인식표·배설물·맹견) — 가이드에 species가 없다 */
const DOG_GUIDES = new Set(['leash-rules', 'id-tag', 'poop-cleanup', 'dangerous-dogs']);

function build(): TopCardData {
  const cards: TopCard[] = [];
  const notes: string[] = [];
  const sets: TopSet[] = [];
  const cardIdx = new Map<string, number>();
  const noteIdx = new Map<string, number>();
  const setIdx = new Map<string, number>();

  const card = (p: Pick | null) => {
    if (!p) return -1;
    let i = cardIdx.get(p.id);
    if (i == null) {
      i = cards.push([p.id, p.title, ART.has(p.icon) ? p.icon : null, p.url]) - 1;
      cardIdx.set(p.id, i);
    }
    return i;
  };
  const note = (t: string) => {
    let i = noteIdx.get(t);
    if (i == null) {
      i = notes.push(t) - 1;
      noteIdx.set(t, i);
    }
    return i;
  };
  const set = (a: Pick | null, an: string, b: Pick | null, bn: string) => {
    const s: TopSet = [card(a), a ? note(an) : -1, card(b), b ? note(bn) : -1];
    const k = s.join(',');
    let i = setIdx.get(k);
    if (i == null) {
      i = sets.push(s) - 1;
      setIdx.set(k, i);
    }
    return i;
  };

  // ① 품종마다
  const breeds: Record<string, number> = {};
  const names: Record<string, string> = {};
  for (const b of BREEDS) {
    const p = careOf(b.breed_ko);
    if (!p) continue;
    const first = topPick(p);
    const daily = topPick(p, DAILY_CATS, first?.id);
    const slug = breedSlugOf(b.breed_ko);
    breeds[slug] = set(first, first?.why ?? GENERIC, daily, daily?.why ?? GENERIC);
    const shown = baseName(b);
    if (shown !== slug) names[slug] = shown;
  }

  // ② 종마다 — 품종별 1순위에 가장 많이 오른 카드
  const top = (sp: Sp, cats = ALL_CATS, skip?: string) => {
    const ps = [...careProfiles().values()].filter((p) => p.species === sp);
    const count = new Map<string, number>();
    const byId = new Map<string, Pick>();
    for (const p of ps) {
      const t = topPick(p, cats, skip);
      if (!t) continue;
      count.set(t.id, (count.get(t.id) ?? 0) + 1);
      byId.set(t.id, t);
    }
    // 같은 수면 SLOTS 순서
    const best = [...count.entries()].sort((a, b) => b[1] - a[1] || SLOTS.findIndex((s) => s.id === a[0]) - SLOTS.findIndex((s) => s.id === b[0]))[0];
    if (!best) return { pick: null, note: '' };
    // why는 품종마다 달라 종 카드에는 싣지 않는다
    return { pick: { ...byId.get(best[0])!, why: undefined }, note: `${SP_KO[sp]} 품종 ${ps.length}종 중 ${best[1]}종에서 1순위` };
  };
  const dog = top('dog');
  const cat = top('cat');
  const dogDaily = top('dog', DAILY_CATS, dog.pick?.id);
  const catDaily = top('cat', DAILY_CATS, cat.pick?.id);

  // ③ 강아지·고양이만 다루는 페이지(주소 앞부분 — 그 아래 전부)
  const species: [string, Sp][] = [];
  for (const sp of ['dog', 'cat'] as Sp[]) {
    for (const r of ['start', 'month', 'weight', 'age', 'can-eat']) species.push([`/${r}/${sp}`, sp]);
  }
  for (const g of GUIDES) {
    const sp = g.species ?? (g.slug.startsWith('dog-') || DOG_GUIDES.has(g.slug) ? 'dog' : g.slug.startsWith('cat-') ? 'cat' : null);
    if (sp) species.push([`/guide/${g.slug}`, sp]);
  }
  for (const l of LISTS) species.push([`/list/${l}`, /cat/.test(l) ? 'cat' : 'dog']);
  species.push(['/tools/adult-weight', 'dog']); // 「강아지 다 크면 몇 kg?」

  return {
    cards,
    notes,
    sets,
    breeds,
    names,
    dog: set(dog.pick, dog.note, dogDaily.pick, dogDaily.note),
    cat: set(cat.pick, cat.note, catDaily.pick, catDaily.note),
    both: set(dog.pick, dog.note, cat.pick, cat.note),
    species,
  };
}

/** 빌드 때 한 번 */
export const TOP_CARDS: TopCardData = build();
