import type { Species } from './types';
import { dailyFeeding } from './energy';
import { KITTEN_SOURCES } from './kittenWeight';

/**
 * 정보 가이드 — 검색·AI 답변엔진에 노출되는 공개 페이지의 원본.
 *
 * ── 왜 이렇게 만드는가 ──────────────────────────────────────────
 * 이 페이지들의 독자는 둘이다. **사람**과 **AI 답변엔진**(ChatGPT·Perplexity·구글 AI 개요).
 * 뒤쪽이 인용하는 글에는 공통점이 있다:
 *   ① 질문에 대한 **결론이 맨 위 한 문단**에 있다 (`answer`)
 *   ② 근거가 **표·목록으로 구조화**되어 있다 (본문은 우리 데이터에서 직접 만든다)
 *   ③ **출처를 밝힌다** (`sources` — AKC/WSAVA/AAHA 등)
 *   ④ 되묻는 질문에 답이 있다 (`faq` → FAQPage 스키마)
 *
 * ⚠️ **본문을 여기에 글로 쓰지 않는다.** 표 내용은 전부 lib/petData·breedKnowledge·symptomData에서
 *    끌어온다. 가이드용으로 사실을 따로 적어두면 원본과 갈라져서, 어느 쪽이 맞는지 알 수 없게 된다.
 *    이 파일이 갖는 것은 '질문·결론·FAQ·출처'뿐이다.
 *
 * ⚠️ **키워드는 가이드끼리 겹치지 않게 한다.** 같은 검색어를 두 페이지가 노리면 둘 다 순위가 내려간다
 *    (kostock에서 같은 문제를 겪고 정리했다). 이 레포에는 테스트 러너가 없으니, 가이드를 추가할 때
 *    `node scripts/check-guides.mjs`로 직접 확인할 것 — 겹친 키워드와 끊긴 related 링크를 잡아준다.
 */

export type GuideBody =
  | 'toxic-foods'      // 독성 식품 표 (species)
  | 'vaccine'          // 접종·예방 주기 표 (species)
  | 'human-age'        // 나이 환산표
  | 'walk-time'        // 체급별 산책 시간
  | 'breed-weight'     // 품종별 표준 체중 188종
  | 'symptom-vet'      // 증상별 병원 판단 기준
  | 'rescue'           // 길에서 데려왔다면 — 법 조문·수의 지침(lib/data/care-rules.json topic rescue)
  | 'neuter-food'      // 중성화 전후 체중별 하루 열량·건사료(lib/energy)
  | 'cup-grams'        // 사료 g ↔ 종이컵(lib/care CUP_GRAM — 어림값)
  | 'kitten-weight'    // 아기 고양이 주령별 몸무게(lib/kittenWeight)
  | 'law'             // 법·제도(2026-11-22) — points·penalties·effective를 그대로 그린다(국가법령정보센터 원문 대조)
  | 'feeding';        // 사료·간식 고르기(2026-12-03) — points + 체중별 표(feedTable, 숫자는 lib/energy·lib/data/feeding-guides.json)

export interface Guide {
  slug: string;
  /** 검색 의도 그대로의 질문 — h1 아래 그대로 노출하고 FAQ 스키마의 첫 질문이 된다. */
  question: string;
  /** 페이지 제목(h1). 질문형보다 명사형이 클릭률이 높다. */
  title: string;
  /** 목록에 제목과 함께 보이는 한 줄. 질문을 다시 적지 말고 **무엇이 들어 있는지**를 적는다. */
  lead: string;
  /** ⚠️ 결론 한 문단. AI 답변엔진이 인용하는 건 대개 여기다. 3~4문장 안에서 끝낼 것. */
  answer: string;
  /** meta description. 155자 안쪽. */
  description: string;
  /** 이 가이드가 노리는 검색어. **다른 가이드와 겹치면 안 된다.** */
  keywords: string[];
  body: GuideBody;
  species?: Species;
  faq: { q: string; a: string }[];
  sources: { org: string; title: string; url: string }[];
  /** 관련 가이드 slug — 내부 링크. 서로 물리게 해서 고아 페이지를 만들지 않는다. */
  related: string[];
  /** body 'law' — 핵심 사실 한 줄씩 */
  points?: string[];
  /** body 'law' — 위반하면(과태료·처벌) */
  penalties?: { what: string; amount: string }[];
  /** body 'law' — 시행일(있으면) */
  effective?: string;
  /** body 'feeding' — 본문 아래 체중별 표(lib/energy 하루 열량 × lib/data/feeding-guides.json 열량 밀도) */
  feedTable?: 'fresh' | 'treat' | 'wet-dry';
}

const AKC = { org: 'AKC', title: 'American Kennel Club — Dog Breeds', url: 'https://www.akc.org/dog-breeds/' };
const ASPCA = { org: 'ASPCA', title: 'People Foods to Avoid Feeding Your Pets', url: 'https://www.aspca.org/pet-care/animal-poison-control/people-foods-avoid-feeding-your-pets' };
const WSAVA = { org: 'WSAVA', title: 'Vaccination Guidelines for Dogs and Cats', url: 'https://wsava.org/global-guidelines/vaccination-guidelines/' };
const AAHA = { org: 'AAHA', title: 'Canine Vaccination Guidelines', url: 'https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/' };
const CAPC = { org: 'CAPC', title: 'Heartworm Guidelines', url: 'https://capcvet.org/guidelines/heartworm/' };
// 2026-11-19 새 가이드 4편의 근거(모두 원문 대조 — 법은 국가법령정보센터 본문, 수의 지침은 기관 원문)
const LAW_ANIMAL = { org: '국가법령정보센터', title: '동물보호법 제34·39·40·43·45조', url: 'https://www.law.go.kr/법령/동물보호법' };
const LAW_CRIMINAL = { org: '국가법령정보센터', title: '형법 제360조(점유이탈물횡령)', url: 'https://www.law.go.kr/법령/형법/제360조' };
const LAW_TNR = { org: '국가법령정보센터', title: '고양이 중성화사업 실시 요령 제6조 제8항(농림축산식품부 고시)', url: 'https://www.law.go.kr/행정규칙/고양이%20중성화사업%20실시%20요령' };
const AAFP_RETRO = { org: 'AAFP', title: '2020 Feline Retrovirus Testing and Management Guidelines', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11135720/' };
const WSAVA_VACC = { org: 'WSAVA', title: '2024 Guidelines for the Vaccination of Dogs and Cats', url: 'https://wsava.org/wp-content/uploads/2024/04/WSAVA-Vaccination-guidelines-2024.pdf' };
const AHS = { org: 'American Heartworm Society', title: 'Heartworm in Dogs', url: 'https://www.heartwormsociety.org/heartworms-in-dogs' };
const ICC_STRAY = { org: 'International Cat Care', title: "I've found a stray cat, what do I do?", url: 'https://icatcare.org/articles/ive-found-a-stray-cat-what-do-i-do' };
const AAHA_NUTRITION = { org: 'AAHA', title: '2021 AAHA Nutrition and Weight Management Guidelines', url: 'https://www.aaha.org/resources/2021-aaha-nutrition-and-weight-management-guidelines/' };
const WSAVA_TREATS = { org: 'WSAVA', title: 'Guide to Treats (2025)', url: 'https://wsava.org/wp-content/uploads/2025/11/WSAVA_GuidetoTreats_Cats_251107.pdf' };
const MYPET_CUP = { org: '마이펫', title: '정보 기준 — 종이컵 어림값', url: 'https://mypet.taif.kr/sources#cup' };

// 중성화 전후 예시 숫자 — 가이드 결론 문단에 그대로 쓴다(lib/energy 같은 식)
const kc = (sp: 'dog' | 'cat', kg: number, neut: boolean) => Math.round(dailyFeeding(sp, kg, 36, neut).kcal / 10) * 10;
const DOG5 = { before: kc('dog', 5, false), after: kc('dog', 5, true) };
const CAT4 = { before: kc('cat', 4, false), after: kc('cat', 4, true) };

export const GUIDES: Guide[] = [
  {
    slug: 'dog-toxic-foods',
    question: '강아지가 먹으면 안 되는 음식은 무엇인가요?',
    title: '강아지가 먹으면 안 되는 음식 10가지',
    lead: '초콜릿, 포도, 양파, 자일리톨 등 10가지와 먹었을 때 할 일',
    answer:
      '초콜릿, 포도·건포도, 양파·마늘 등 파속 채소, 자일리톨, 마카다미아, 알코올, 카페인은 강아지에게 소량으로도 중독을 일으킬 수 있어 절대 주면 안 됩니다. 익힌 뼈·아보카도·짠 가공육은 즉시 위험하진 않아도 소화관 손상이나 췌장염 위험이 있어 피하는 것이 좋습니다. 이미 먹었다면 양과 시각을 확인해 바로 동물병원에 연락하고, 수의사 지시 없이 억지로 토하게 하지 마세요.',
    description:
      '강아지에게 위험한 음식 10가지를 위험도와 이유까지 정리했습니다. 초콜릿·포도·양파·자일리톨이 왜 위험한지, 먹었을 때 어떻게 해야 하는지 확인하세요.',
    keywords: ['강아지 먹으면 안되는 음식', '강아지 금지 음식', '강아지 초콜릿', '강아지 포도', '강아지 양파', '강아지 자일리톨'],
    body: 'toxic-foods',
    species: 'dog',
    faq: [
      { q: '강아지가 초콜릿을 조금 먹었는데 괜찮을까요?', a: '체중과 초콜릿 종류에 따라 다릅니다. 카카오 함량이 높은 다크초콜릿·베이킹 초콜릿일수록 테오브로민이 많아 소량도 위험합니다. 먹은 시각과 추정량, 포장지를 챙겨 동물병원에 먼저 전화하세요.' },
      { q: '먹은 것을 억지로 토하게 해도 되나요?', a: '수의사 지시 없이는 하지 마세요. 부식성 물질이거나 이미 시간이 지난 경우 구토를 유도하면 식도 손상·흡인성 폐렴으로 더 위험해질 수 있습니다.' },
      { q: '포도는 얼마나 먹어야 위험한가요?', a: '안전한 양이 알려져 있지 않습니다. 같은 양을 먹어도 개체에 따라 급성 신부전이 오기도 해서, 양과 상관없이 섭취 자체를 응급으로 봅니다.' },
      { q: '사람 음식은 전부 주면 안 되나요?', a: '아닙니다. 무염으로 익힌 닭가슴살, 삶은 당근·호박·고구마, 사과(씨 제거) 같은 것은 소량이면 괜찮습니다. 다만 간을 하지 않는 것과, 하루 열량의 10%를 넘기지 않는 것이 기준입니다.' },
    ],
    sources: [ASPCA],
    related: ['cat-toxic-foods', 'pet-symptom-vet-signs', 'dog-vaccine-schedule'],
  },

  {
    slug: 'cat-toxic-foods',
    question: '고양이가 먹으면 안 되는 음식은 무엇인가요?',
    title: '고양이가 먹으면 안 되는 음식과 식물',
    lead: '양파, 초콜릿, 백합 등 9가지와 먹었을 때 할 일',
    answer:
      '고양이는 파속 채소(양파·마늘·파)에 개보다 더 민감하고, 초콜릿·카페인·포도·알코올·자일리톨도 중독을 일으킵니다. 음식은 아니지만 백합은 꽃가루만 핥아도 치명적 신부전을 부를 수 있어 집에 두지 않는 것이 안전합니다. 우유·날생선·개 사료는 급성 중독은 아니어도 설사, 티아민 결핍, 타우린 부족으로 이어질 수 있어 상시 급여는 피하세요.',
    description:
      '고양이에게 위험한 음식과 식물을 이유까지 정리했습니다. 백합이 왜 치명적인지, 우유·참치·개 사료가 왜 문제인지 확인하세요.',
    keywords: ['고양이 먹으면 안되는 음식', '고양이 백합', '고양이 우유', '고양이 참치', '고양이 금지 음식'],
    body: 'toxic-foods',
    species: 'cat',
    faq: [
      { q: '고양이에게 우유를 주면 안 되나요?', a: '대부분의 성묘는 유당분해효소가 부족해 설사를 합니다. 수분 보충이 목적이라면 습식사료나 깨끗한 물이 낫습니다.' },
      { q: '참치캔은 가끔이면 괜찮나요?', a: '가끔 소량은 괜찮지만 주식으로는 안 됩니다. 사람용 참치만 계속 먹으면 티아민(B1) 결핍과 수은 축적 위험이 있고, 고양이에게 필요한 타우린도 부족합니다.' },
      { q: '백합은 왜 그렇게 위험한가요?', a: '꽃가루·잎·꽃병 물까지 전부 독성이 있고, 소량으로도 급성 신부전을 일으킵니다. 접촉이 의심되면 증상이 없어도 즉시 병원에 가야 합니다.' },
      { q: '개 사료를 먹여도 되나요?', a: '안 됩니다. 고양이는 타우린을 체내에서 충분히 만들지 못해 사료로 반드시 섭취해야 하는데, 개 사료에는 그 기준이 없습니다. 장기간 급여하면 심근증·망막 변성으로 이어질 수 있습니다.' },
    ],
    sources: [ASPCA],
    related: ['dog-toxic-foods', 'cat-vaccine-schedule', 'pet-symptom-vet-signs'],
  },

  {
    slug: 'dog-vaccine-schedule',
    question: '강아지 예방접종은 언제, 몇 번 맞나요?',
    title: '강아지 예방접종 시기와 주기',
    lead: '종합백신, 광견병, 켄넬코프의 시작 시기와 추가접종 주기',
    answer:
      '자견은 생후 6~8주에 종합백신(DHPPL)을 시작해 2~4주 간격으로 3~4회 접종하고, 마지막 접종은 반드시 생후 16주 이후에 맞춥니다. 광견병은 생후 12주 이후 1회 접종하며, 이후 종합백신·광견병 모두 마지막 접종일로부터 12개월 뒤 추가접종이 국내 통상 기준입니다. 심장사상충 예방약은 접종과 별개로 매월 투여하고, 건강검진은 연 1회(7세 이상은 6개월마다) 권장합니다.',
    description:
      '강아지 예방접종 시기, 접종 간격, 추가접종 주기를 표로 정리했습니다. 종합백신·광견병·켄넬코프·심장사상충 일정을 확인하세요.',
    keywords: ['강아지 예방접종', '강아지 접종 시기', '강아지 종합백신', '강아지 광견병 주사', '심장사상충 예방'],
    body: 'vaccine',
    species: 'dog',
    faq: [
      { q: '접종을 한 번 걸렀는데 처음부터 다시 맞아야 하나요?', a: '대부분은 처음부터 다시 하지 않고 남은 회차를 이어서 맞습니다. 다만 간격이 크게 벌어졌다면 항체 형성이 충분하지 않을 수 있어, 접종 이력을 가지고 병원에서 판단받는 것이 정확합니다.' },
      { q: '접종이 다 끝나기 전에 산책해도 되나요?', a: '마지막 접종 후 1~2주가 지나야 면역이 자리 잡습니다. 그 전에는 다른 개와 접촉하거나 배설물이 있는 곳을 피하고, 품에 안고 다니는 정도의 외출로 사회화를 시작하는 방법이 흔히 권장됩니다.' },
      { q: '성견도 매년 맞아야 하나요?', a: '국내에서는 연 1회 추가접종이 통상적입니다. 다만 WSAVA 국제 지침은 성견 코어 백신의 경우 3년 간격을 제시하고, 항체가 검사로 필요 여부를 확인하기도 합니다. 병원과 상의해 정하세요.' },
      { q: '심장사상충 약은 겨울에도 먹여야 하나요?', a: 'CAPC는 연중 매월 투여를 권장합니다. 국내에서도 실내 난방 환경과 기후 변화로 모기 활동 기간이 길어져 연중 예방을 택하는 병원이 늘고 있습니다.' },
    ],
    sources: [WSAVA, AAHA, CAPC],
    related: ['cat-vaccine-schedule', 'dog-toxic-foods', 'dog-age-in-human-years'],
  },

  {
    slug: 'cat-vaccine-schedule',
    question: '고양이 예방접종은 언제, 몇 번 맞나요?',
    title: '고양이 예방접종 시기와 주기',
    lead: '종합백신, 광견병, 백혈병의 시작 시기와 추가접종 주기',
    answer:
      '자묘는 생후 6~8주에 종합백신(FVRCP)을 시작해 2~4주 간격으로 3회 접종하고, 마지막 접종은 생후 16주 이후에 맞춥니다. 광견병은 생후 12주 이후 접종하며, 이후 추가접종은 마지막 접종일로부터 12개월 뒤가 국내 통상 기준입니다. 완전 실내묘도 종합백신은 필요하며, 심장사상충 예방과 구충은 매월 실시하는 것이 권장됩니다.',
    description:
      '고양이 예방접종 시기와 간격을 표로 정리했습니다. FVRCP 종합백신·광견병·백혈병 백신과 실내묘 접종 여부를 확인하세요.',
    keywords: ['고양이 예방접종', '고양이 접종 시기', 'FVRCP', '고양이 종합백신', '실내묘 예방접종'],
    body: 'vaccine',
    species: 'cat',
    faq: [
      { q: '완전 실내묘도 접종이 필요한가요?', a: '필요합니다. 종합백신(FVRCP)이 막는 범백혈구감소증 바이러스는 환경에서 오래 살아남아 사람의 신발·옷에 묻어 들어올 수 있습니다.' },
      { q: '고양이 백혈병(FeLV) 백신은 꼭 맞아야 하나요?', a: '생활 환경에 따라 다릅니다. 외출하거나 다른 고양이와 접촉하는 경우 권장되고, 접촉이 전혀 없는 단독 실내묘는 병원과 상의해 결정합니다. 접종 전 FeLV 검사를 먼저 하는 것이 일반적입니다.' },
      { q: '고양이도 광견병 접종이 의무인가요?', a: '국내에서는 개와 달리 고양이 광견병 접종이 법적 의무는 아니지만, 외출묘이거나 야생동물 접촉 가능성이 있으면 권장됩니다. 지자체별 지원 사업이 있는 경우도 있습니다.' },
      { q: '접종 후에 기운이 없어 보이는데 정상인가요?', a: '접종 당일~다음 날 잠이 늘거나 식욕이 조금 주는 것은 흔합니다. 다만 얼굴이 붓거나 구토·호흡곤란이 나타나면 알레르기 반응일 수 있어 즉시 병원에 가야 합니다.' },
    ],
    sources: [WSAVA],
    related: ['dog-vaccine-schedule', 'cat-toxic-foods', 'pet-symptom-vet-signs'],
  },

  {
    slug: 'dog-age-in-human-years',
    question: '강아지 나이를 사람 나이로 바꾸면 몇 살인가요?',
    title: '강아지·고양이 나이 사람 나이 환산표',
    lead: '소형·중형·대형견과 고양이, 1살부터 15살까지',
    answer:
      '"개 나이 × 7"은 정확하지 않습니다. 첫 1년이 사람의 약 15세, 두 살이 약 24세에 해당하고, 그 이후로 체급에 따라 1년에 4~6세씩 더해지는 방식이 실제에 가깝습니다. 같은 나이라도 대형견이 더 빨리 나이 들기 때문에, 소형견은 10~12세부터, 대형견은 7~8세부터 노령기 관리로 넘어가는 것이 일반적입니다.',
    description:
      '강아지·고양이 나이를 사람 나이로 환산한 표입니다. 체급별로 노화 속도가 다른 이유와 노령기 시작 시점을 확인하세요.',
    keywords: ['강아지 나이 계산', '개 나이 사람 나이', '고양이 나이 환산', '강아지 노령기', '대형견 수명'],
    body: 'human-age',
    faq: [
      { q: '개 나이 곱하기 7이 왜 틀린가요?', a: '개의 노화 속도가 일정하지 않기 때문입니다. 생후 1년 사이에 사람으로 치면 15년치가 지나가고, 그 뒤로는 속도가 크게 느려집니다. 곱하기 7로 계산하면 어린 시기를 실제보다 어리게, 노년기를 실제보다 젊게 보게 됩니다.' },
      { q: '대형견이 더 빨리 늙는 이유는 무엇인가요?', a: '아직 완전히 밝혀지지 않았지만, 성장 속도가 빠른 만큼 세포 노화와 종양 발생이 이른 시기에 나타난다는 설명이 유력합니다. 실제로 초대형견의 평균 수명은 소형견보다 짧습니다.' },
      { q: '노령기에 접어들면 무엇이 달라지나요?', a: '건강검진 주기를 연 1회에서 6개월로 줄이고, 체중·음수량·배변 변화를 기록해 두는 것이 좋습니다. 관절과 치아, 신장 수치가 특히 먼저 나타나는 부분입니다.' },
    ],
    sources: [AKC],
    related: ['dog-walk-time', 'dog-breed-weight', 'dog-vaccine-schedule'],
  },

  {
    slug: 'dog-walk-time',
    question: '강아지는 하루에 얼마나 산책해야 하나요?',
    title: '강아지 체급별 하루 산책 시간',
    lead: '초소형견부터 대형견까지 체급별 하루 산책 시간',
    answer:
      '초소형견은 하루 20~30분, 소형견 30~40분, 중형견 40~60분, 대형·초대형견은 60~90분이 일반적인 기준입니다. 한 번에 몰아서 하기보다 두 번으로 나누는 편이 관절과 체온 관리에 유리합니다. 고양이는 산책 대신 사냥 놀이 10~15분을 하루 2~3회 해 주는 것이 같은 역할을 합니다.',
    description:
      '강아지 체급별 하루 권장 산책 시간을 정리했습니다. 초소형견부터 초대형견까지, 그리고 고양이 실내 놀이 기준까지 확인하세요.',
    keywords: ['강아지 산책 시간', '강아지 하루 운동량', '소형견 산책', '대형견 운동량', '고양이 놀이 시간'],
    body: 'walk-time',
    faq: [
      { q: '산책을 못 시킨 날은 어떻게 하나요?', a: '실내에서 노즈워크나 짧은 훈련으로 대체할 수 있습니다. 개에게 산책은 운동량만이 아니라 냄새를 맡는 정보 활동이라, 실내 대체 활동도 코를 쓰는 놀이가 효과가 좋습니다.' },
      { q: '자견도 성견만큼 산책해도 되나요?', a: '성장판이 닫히기 전에는 과한 운동이 관절에 부담이 됩니다. 짧게 자주가 원칙이고, 계단 오르내리기나 딱딱한 바닥에서의 장거리 달리기는 피하는 것이 좋습니다.' },
      { q: '여름에는 산책 시간을 줄여야 하나요?', a: '시간보다 시간대가 중요합니다. 아스팔트는 기온보다 훨씬 뜨거워 발바닥 화상을 입을 수 있으므로, 손등을 5초간 바닥에 대 보고 뜨거우면 피하세요. 단두종은 특히 열사병에 취약합니다.' },
    ],
    sources: [AKC],
    related: ['dog-breed-weight', 'dog-age-in-human-years', 'dog-toxic-foods'],
  },

  {
    slug: 'dog-breed-weight',
    question: '우리 품종의 표준 체중은 몇 kg인가요?',
    title: '품종별 표준 체중·수명표 (188종)',
    lead: '188개 품종의 표준 체중과 기대 수명',
    answer:
      '품종마다 표준 체중 범위가 정해져 있고, 이 범위를 이 범위를 넘으면 체형을 함께 확인해 보는 것이 좋습니다. 아래 표는 개 130종·고양이 58종의 표준 체중과 평균 수명을 AKC·FCI 등 공인 품종 표준에 근거해 정리한 것입니다. 다만 체중 숫자보다 갈비뼈가 손끝으로 만져지는지, 위에서 봤을 때 허리선이 있는지를 함께 보는 것이 더 정확합니다.',
    description:
      '개 130종·고양이 58종의 표준 체중과 평균 수명을 한 표에 정리했습니다. 우리 아이 체중이 적정 범위인지 확인하세요.',
    keywords: ['강아지 품종별 체중', '견종 표준 체중', '고양이 품종 체중', '강아지 평균 수명', '품종별 수명'],
    body: 'breed-weight',
    faq: [
      { q: '표준 체중을 넘으면 바로 비만인가요?', a: '아닙니다. 근육량이 많거나 골격이 큰 개체는 범위를 조금 넘어도 정상일 수 있습니다. 갈비뼈가 살짝 힘을 줘서 만져지고 위에서 볼 때 허리가 잘록하면 체형은 양호한 편입니다.' },
      { q: '믹스견은 어떻게 판단하나요?', a: '가장 비슷한 체급을 기준으로 보되, 체중 숫자보다 체형 평가(BCS)를 우선하세요. 성견이 된 후의 체중을 기준선으로 기록해 두고 변화폭을 보는 방법이 실용적입니다.' },
      { q: '체중이 갑자기 줄었는데 괜찮을까요?', a: '식사량을 줄이지 않았는데 한 달 사이 체중의 5% 이상이 빠졌다면 진료가 필요합니다. 신장·갑상선·당뇨·종양 등이 원인일 수 있습니다.' },
    ],
    sources: [AKC],
    related: ['dog-age-in-human-years', 'dog-walk-time', 'kitten-weight-by-week'],
  },

  {
    slug: 'pet-symptom-vet-signs',
    question: '어떤 증상이면 바로 병원에 가야 하나요?',
    title: '증상별 병원에 가야 하는 기준',
    lead: '기침, 구토, 설사 등 증상별 원인과 바로 병원에 가야 하는 신호',
    answer:
      '호흡이 가쁘거나 잇몸이 창백·푸른 경우, 발작, 반복되는 구토, 혈변, 소변을 보지 못하는 경우, 배가 팽팽하게 부푼 경우는 시간을 지체하면 위험한 응급 신호입니다. 그 외 기침·설사·가려움 같은 증상은 지속 시간과 동반 증상으로 판단하는데, 24시간 이상 이어지거나 기력 저하가 함께 오면 진료 대상입니다. 아래 표에 흔한 증상별로 원인과 병원에 가야 하는 기준을 정리했습니다.',
    description:
      '강아지·고양이의 흔한 증상별로 가능한 원인과 병원에 가야 하는 기준을 정리했습니다. 응급 신호와 지켜봐도 되는 경우를 구분하세요.',
    keywords: ['강아지 응급 증상', '강아지 구토 원인', '강아지 설사', '고양이 호흡곤란', '반려동물 병원 가야 하는 증상'],
    body: 'symptom-vet',
    faq: [
      { q: '토를 한 번 했는데 병원에 가야 하나요?', a: '한 번 토하고 이후 잘 먹고 활발하다면 대개 지켜볼 수 있습니다. 다만 반복해서 토하거나, 피가 섞이거나, 24시간 이상 지속되거나, 이물을 삼킨 정황이 있으면 바로 진료가 필요합니다.' },
      { q: '잇몸 색은 어떻게 확인하나요?', a: '윗입술을 들어 잇몸을 손가락으로 2초간 눌렀다 뗍니다. 하얗게 변한 자리가 2초 안에 분홍색으로 돌아오면 정상입니다. 창백하거나 푸르스름하거나 회복이 느리면 응급입니다.' },
      { q: '밤중에 증상이 생기면 어떻게 하나요?', a: '24시간 동물병원의 위치와 번호를 미리 저장해 두세요. 응급 신호에 해당하면 아침까지 기다리지 말고, 이동 중에는 조용하고 어두운 환경을 유지하는 것이 좋습니다.' },
      { q: '증상을 어떻게 기록해야 진료에 도움이 되나요?', a: '언제부터, 하루 몇 번, 얼마나 지속되는지 세 가지를 적어 가면 진료가 빨라집니다. 구토물·배변 상태는 사진으로 남겨두면 설명보다 정확합니다.' },
    ],
    sources: [AKC],
    related: ['found-stray-pet', 'dog-toxic-foods', 'cat-toxic-foods', 'vet-fee-posting', 'dog-tear-stain'],
  },

  {
    slug: 'found-stray-pet',
    question: '길에서 강아지나 고양이를 데려오면 뭐부터 해야 하나요?',
    title: '길고양이·유기견을 데려왔다면 — 신고·검진·입양 순서',
    lead: '주인 확인과 신고, 공고 10일 뒤 입양, 첫 검진, 왼쪽 귀 끝 표시의 뜻까지',
    answer:
      '주인을 잃었거나 버려진 동물은 시·군·구나 동물보호센터에 신고할 수 있고, 지자체가 공고한 날부터 10일이 지나도 주인을 알 수 없으면 소유권이 시·군·구로 넘어가 입양(분양)될 수 있어요. 건강하게 스스로 사는 길고양이는 지자체 구조 대상이 아니고, 왼쪽 귀 끝이 약 1cm 잘려 있으면 이미 중성화를 마친 길고양이예요. 데려왔다면 동물병원 검진부터 받아요 — 고양이는 FeLV·FIV 검사, 7개월 넘은 개는 심장사상충 검사를 먼저 하고, 접종 기록이 없으면 다시 맞혀요.',
    description:
      '길에서 데려온 강아지·고양이, 신고와 공고 10일 뒤 입양 순서, 첫 검진(FeLV·FIV·심장사상충), 왼쪽 귀 끝 표시의 뜻까지 동물보호법과 수의 지침으로 정리했어요.',
    keywords: ['유기견 데려오면', '길고양이 데려오면', '유기견 신고', '길고양이 입양', '길고양이 귀 잘림'],
    body: 'rescue',
    faq: [
      { q: '주운 강아지를 그냥 키워도 되나요?', a: '주인이 있는 동물을 신고하지 않고 데려다 키우면 민사·형사 문제에 휘말릴 수 있고, 형법의 점유이탈물횡령죄(1년 이하 징역, 300만 원 이하 벌금 또는 과료)가 적용될 수 있어요. 시·군·구나 동물보호센터에 신고하고, 공고한 날부터 10일이 지난 뒤 입양 절차를 밟는 게 안전해요.' },
      { q: '새끼 고양이만 있으면 바로 데려와야 하나요?', a: '멀리서 지켜보며 어미가 돌아오는지 먼저 봐요. 3시간이 지나도 어미가 오지 않으면 동물병원이나 동물보호센터·보호단체에 연락해요.' },
      { q: '길고양이 귀 끝이 잘려 있는 건 왜인가요?', a: '지자체 길고양이 중성화 사업에서 수술한 고양이의 왼쪽 귀 끝을 약 1cm 잘라 표시해요. 이미 중성화를 마치고 잡은 곳에 다시 풀어 준 고양이라는 뜻이에요.' },
      { q: '데려온 고양이도 동물등록을 해야 하나요?', a: '법으로 등록해야 하는 동물은 개뿐이라 고양이는 등록하지 않아도 과태료가 없어요. 개는 2개월령 이상이면 데려온 날부터 30일 안에 시·군·구에 등록해야 해요.' },
    ],
    sources: [LAW_ANIMAL, LAW_CRIMINAL, LAW_TNR, AAFP_RETRO, WSAVA_VACC, AHS, ICC_STRAY],
    related: ['dog-vaccine-schedule', 'cat-vaccine-schedule', 'pet-symptom-vet-signs'],
  },

  {
    slug: 'neutered-food-amount',
    question: '중성화하면 사료를 얼마나 줄여야 하나요?',
    title: '중성화 후 사료량 — 체중별 하루 급여량 표',
    lead: '중성화 전후 하루 열량과 건사료 g을 체중별로 나란히 비교',
    answer: `수의영양학에서 널리 쓰는 계산(쉬는 동안 쓰는 열량 × 활동계수)으로 보면, 다 큰 개는 중성화 뒤 하루 필요 열량이 약 11%(계수 1.8 → 1.6), 고양이는 약 14%(1.4 → 1.2) 줄어요. 예를 들어 5kg 개는 하루 약 ${DOG5.before}kcal에서 ${DOG5.after}kcal로, 4kg 고양이는 약 ${CAT4.before}kcal에서 ${CAT4.after}kcal로 줄어요. 먹는 양이 그대로면 살이 붙기 쉬워서, 수술 뒤 한두 달은 몸무게를 자주 재 보며 양을 맞춰 주세요.`,
    description: '중성화한 강아지·고양이는 하루 열량이 개 약 11%, 고양이 약 14% 줄어요. 체중별 중성화 전후 하루 열량과 건사료 g을 표로 비교했어요.',
    keywords: ['중성화 후 사료량', '중성화 사료 줄이기', '중성화 후 살', '중성화 칼로리'],
    body: 'neuter-food',
    faq: [
      { q: '중성화하면 왜 살이 찌기 쉬운가요?', a: '필요한 열량이 줄었는데 먹는 양이 그대로면 남는 열량이 살로 가요. 그래서 수술 뒤에는 하루 양을 다시 계산해 주는 게 좋아요.' },
      { q: '아직 자라는 중인데 중성화했어요. 바로 줄이나요?', a: '성장기에는 자라느라 열량이 더 필요해요. 다 자라기 전에는 사료량 계산기에 지금 나이·몸무게를 넣어 확인해 주세요.' },
      { q: '간식은 얼마나 줘도 되나요?', a: '간식은 하루 열량의 10% 안이에요. 간식을 준 날은 그만큼 사료를 덜어 주세요.' },
    ],
    sources: [AAHA_NUTRITION, WSAVA_TREATS],
    related: ['kibble-cup-grams', 'dog-walk-time', 'dog-breed-weight'],
  },

  {
    slug: 'kibble-cup-grams',
    question: '건사료 종이컵 한 컵은 몇 g인가요?',
    title: '사료 종이컵 한 컵은 몇 g? — g ↔ 종이컵 환산표',
    lead: '알갱이 크기별 종이컵 한 컵 무게와 자주 쓰는 g이 몇 컵인지',
    answer:
      '종이컵(약 180ml)에 깎아 담은 건사료는 알갱이에 따라 약 70~90g이에요. 마이펫은 작은 알갱이 약 90g, 보통 알갱이 약 80g, 큰 알갱이 약 70g으로 어림해요. 사료마다 밀도가 달라서 처음 한 번은 주방 저울로 한 컵을 재 보고, 그 무게로 계산하는 게 가장 정확해요.',
    description: '종이컵 한 컵 건사료는 알갱이에 따라 약 70~90g이에요. 알갱이 크기별 한 컵 무게와 50g·100g·200g이 몇 컵인지 환산표로 정리했어요.',
    keywords: ['사료 종이컵 그램', '사료 한 컵 몇 g', '종이컵 사료 계량', '사료 계량컵'],
    body: 'cup-grams',
    faq: [
      { q: '사료 포장지의 「1컵」과 종이컵은 같은가요?', a: '아니에요. 포장지의 1컵은 대개 미국식 계량컵(약 240ml)이라 종이컵(약 180ml)보다 커요. 포장지 급여표를 볼 때는 g 숫자를 기준으로 삼으세요.' },
      { q: '왜 사료마다 한 컵 무게가 다른가요?', a: '알갱이 크기와 모양, 기름 함량에 따라 한 컵에 들어가는 무게가 달라져요. 같은 종이컵이어도 사료를 바꾸면 한 번 다시 재 보세요.' },
      { q: '저울이 없으면 어떻게 재나요?', a: '한 번만 저울이 있는 곳에서 한 컵 무게를 재 두고, 그 높이에 종이컵 안쪽으로 표시해 두면 매번 같은 양을 담을 수 있어요.' },
    ],
    sources: [MYPET_CUP],
    related: ['neutered-food-amount', 'dog-breed-weight', 'dog-walk-time'],
  },

  {
    slug: 'kitten-weight-by-week',
    question: '아기 고양이는 몇 주에 몇 g이어야 하나요?',
    title: '아기 고양이 주령별 몸무게 — 1~8주 표',
    lead: '갓 태어나서 8주까지 주마다 정상 몸무게 범위와 하루 증가량',
    answer:
      '갓 태어난 아기 고양이는 보통 80~120g(평균 약 100g)이고, 첫 2주 안에 태어날 때 몸무게의 두 배가 돼요. 그 뒤로 주에 50~100g씩 늘어서 4주 무렵 약 415~505g, 8주 무렵 약 835~925g이에요. 하루가 지나도 몸무게가 늘지 않으면 걱정할 신호라, 동물병원에 연락해 보세요.',
    description: '아기 고양이 출생 체중(평균 약 100g)부터 1~8주 주령별 정상 몸무게 범위, 주당 증가량, 병원에 가야 하는 신호를 수의 자료로 정리했어요.',
    keywords: ['아기 고양이 몸무게', '새끼 고양이 주령별 몸무게', '아기 고양이 체중', '고양이 8주 몸무게'],
    body: 'kitten-weight',
    species: 'cat',
    faq: [
      { q: '8주가 지나면 얼마나 늘어요?', a: '생후 3~4개월까지는 주에 50~100g씩 빠르게 늘어요. 12주 무렵 약 1.4kg(3파운드)이 흔한 기준이에요.' },
      { q: '몸무게는 얼마나 자주 재야 하나요?', a: '어미 없이 키우는 아기 고양이는 매일 같은 시간에 주방 저울로 재서 기록해요. 하루가 지나도 늘지 않으면 동물병원에 연락하세요.' },
      { q: '메인쿤 같은 큰 품종도 이 표를 보면 되나요?', a: '표는 보통 체구 고양이 기준이라 큰 품종은 범위를 넘을 수 있어요. 다 큰 뒤의 품종별 몸무게는 품종 안내판에서 확인하세요.' },
    ],
    sources: [KITTEN_SOURCES.aspca, KITTEN_SOURCES.merck, KITTEN_SOURCES.vca, KITTEN_SOURCES.icc, KITTEN_SOURCES.uwucd],
    related: ['cat-vaccine-schedule', 'cat-toxic-foods', 'dog-breed-weight'],
  },
  // ───── 사료·간식 고르기(2026-12-03) — 원문 대조(조사 원본 %TEMP%/claude/mypet-1203/research-a.json·research-b.json), 표 숫자는 lib/data/feeding-guides.json ─────
  {
    slug: 'dog-fresh-food',
    question: '강아지 화식은 사료와 무엇이 다르고, 집에서 어떻게 만들어야 하나요?',
    title: '강아지 화식 — 사료와 다른 점, 집에서 만들 때 확인할 것',
    lead: '열량으로 양 정하기, 집밥 레시피 200개 연구, 7일 바꾸기 표, 포장 표시 읽는 법, 생식 주의',
    answer: '화식은 익혀서 신선·냉동 상태로 먹이는 음식이에요. 건사료보다 수분이 많아 같은 무게일 때 열량이 낮으니, 양은 그릇이나 컵이 아니라 하루 열량에 맞춰 정해요. 집에서 만든 레시피는 영양소가 빠지기 쉬워, UC 데이비스 수의대가 살핀 강아지 레시피 200개 중 미국사료관리협회(AAFCO) 기준을 채운 것은 9개뿐이었어요. 오래 먹이려면 수의영양 전문의가 짠 레시피를 그대로 따르거나, 생애 단계에 맞는 「완전균형」 표시 제품을 고르세요.',
    description: '강아지 화식과 사료의 차이를 원문 근거로 정리했어요. 집에서 만든 레시피의 영양 결손 연구, 열량으로 양 정하는 법, 7일 전환표, 포장에서 볼 완전균형 표시, 생식의 위험까지 확인하세요.',
    keywords: ['강아지 화식', '강아지 화식 만들기', '강아지 생식', '강아지 집밥', '강아지 화식 급여량', '화식 사료 차이'],
    body: 'feeding',
    feedTable: 'fresh',
    points: [
      '집에서 만드는 강아지 레시피 200개(34곳 출처)를 살핀 결과, 95%가 필수 영양소를 하나 이상 충분히 담지 못했고 83% 넘게는 여러 영양소가 부족했어요. (UC 데이비스 수의대, 2013)',
      '같은 연구에서 AAFCO 영양 기준을 채운 레시피는 200개 중 9개였어요. 수의영양 전문의가 쓴 레시피 4개는 모두 기준을 채웠어요. (UC 데이비스 수의대)',
      '레시피의 92%는 재료·만드는 법 설명이 모호하거나 빠져 있었고, 85%는 열량 정보가 없었어요. (UC 데이비스 수의대)',
      '부족하면 문제가 클 수 있는 영양소로 콜린·비타민 D·아연·비타민 E를 들었어요. (UC 데이비스 수의대)',
      '집밥을 오래 먹이려면 수의영양 전문의가 짠 레시피를 받아 그대로 따르라고 권해요. 재료를 바꾸면(같은 재료의 브랜드만 바꿔도) 영양 구성이 크게 달라질 수 있어요. (Tufts 수의대)',
      '균형 잡힌 레시피를 받은 보호자 중 약 1년 뒤에도 원래 레시피대로 먹이던 사람은 13%였어요. (Tufts 수의대, 2015년 연구 인용)',
      '자라는 강아지(대부분 12개월 미만, 초대형견은 18개월 미만)와 임신·수유 중인 개에게는 집밥을 권하지 않아요. (Tufts 수의대)',
      '양은 부피가 아니라 열량으로 따져요. 예시로 든 건사료는 1kg에 3,606kcal, 캔은 1,198kcal라 같은 열량을 먹이려면 캔이 약 3배 무게가 필요해요. (Tufts 수의대 예시로 계산)',
      '삶은 닭가슴살은 100g 중 70.4g이 수분이고 열량은 127kcal예요. (농촌진흥청 국가표준식품성분표)',
      '새 음식으로는 7일에 걸쳐 바꿔요. 처음엔 기존 음식의 25%를 새 음식으로 바꾸고, 먹는 모습을 보며 비율을 늘려요. (AAHA)',
      '포장에서는 「완전」(필요한 영양소가 다 들어 있음)·「균형」(비율이 맞음) 표시와 생애 단계(성장·유지·전 생애)를 확인해요. 「간헐적·보충 급여용」 표시는 주식이 아니에요. (AAFCO)',
      '국내에서는 개·고양이 사료를 「반려동물완전사료」와 「반려동물기타사료」로 나눠 표시하는 기준이 2028년 9월부터 시행될 예정이에요. (농림축산식품부)',
    ],
    faq: [
      { q: '화식만 먹여도 되나요?', a: '포장에 생애 단계에 맞는 「완전균형」 표시가 있으면 주식으로 먹이도록 만든 제품이에요. 「간헐적·보충 급여용」 표시 제품은 식단의 10% 이하로만 주라고 WSAVA는 안내해요. 집에서 만든 화식은 수의영양 전문의가 짠 레시피일 때만 주식으로 생각하세요.' },
      { q: '화식은 하루에 몇 g 먹여야 하나요?', a: 'g이 아니라 하루 열량에서 출발해요. 체중·나이·중성화 여부로 하루 열량을 구한 뒤, 포장의 열량(kcal/kg)이나 레시피 열량으로 나누면 g이 나와요. 화식은 건사료보다 수분이 많아 같은 열량이어도 그릇에 담기는 양이 훨씬 많아요. 체중이 늘거나 줄면 양을 다시 맞추세요.' },
      { q: '사료에서 화식으로 바로 바꿔도 되나요?', a: '7일에 걸쳐 섞어 바꾸는 것이 일반적이에요. AAHA는 처음에 기존 음식의 25%를 새 음식으로 바꾸고 먹는 모습을 보며 늘리라고 하고, Tufts 수의대는 첫날 10%에서 시작해 7일째 100%가 되는 표를 써요. 구토나 물 같은 설사가 이어지거나 기운이 없으면 동물병원에 연락하세요.' },
      { q: '생식(날고기)을 먹여도 되나요?', a: '미국 CDC는 개·고양이에게 날것 사료나 간식을 권하지 않아요. 날 동물성 단백질에는 살모넬라·리스테리아 같은 균이 있을 수 있고, 동결건조·건조·냉동은 균을 줄일 뿐 모두 없애지 못한다고 해요. 미국 FDA 조사에서도 날것 사료 196개 중 15개에서 살모넬라, 32개에서 리스테리아가 나왔어요. 이 균은 부엌과 집 안으로 퍼져 사람도 아프게 할 수 있어요.' },
      { q: '집에서 만들 때 레시피를 조금 바꿔도 되나요?', a: '바꾸기 전에 레시피를 짠 수의영양 전문의와 상의하라고 Tufts 수의대는 강조해요. 재료나 조리법을 바꾸거나 영양제를 빼면 영양 구성이 크게 달라질 수 있어요. 열량을 줄일 때도 고기·채소만 줄이지 말고 기름과 영양제까지 같은 비율로 줄여야 해요.' },
      { q: '화식에 넣으면 안 되는 재료가 있나요?', a: '있어요. WSAVA는 초콜릿, 마카다미아, 양파·마늘 같은 파속 채소, 포도·건포도, 자일리톨, 알코올·생이스트 반죽, 커피·차 같은 카페인 음료를 독성 재료로 꼽아요. 사람 음식처럼 간을 하지 않는 것도 기본이에요.' },
    ],
    sources: [
      { org: 'UC Davis 수의대', title: 'Homemade dog food recipes can be risky business, study finds (2013-07-15)', url: 'https://www.ucdavis.edu/news/homemade-dog-food-recipes-can-be-risky-business-study-finds' },
      { org: 'Tufts 수의대 Petfoodology', title: 'Cooking Up Trouble: Common Home Cooking Mistakes (2019-01-29)', url: 'https://sites.tufts.edu/petfoodology/2019/01/29/cooking-up-trouble-common-home-cooking-mistakes/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'Think Twice: Reasons to Avoid a Home-cooked Diet (2019-10-16)', url: 'https://sites.tufts.edu/petfoodology/2019/10/16/reasons-to-avoid-a-home-cooked-diet/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'Should you make your own pet food at home? (2016-07-14)', url: 'https://sites.tufts.edu/petfoodology/2016/07/14/should-you-make-your-own-pet-food-at-home/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'What Nutritionists Wish You Knew: 5 Homecooked Diet Mistakes & Misconceptions (2023-03-31)', url: 'https://sites.tufts.edu/petfoodology/2023/03/31/5-homecooked-diet-mistakes-misconceptions/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'What are these numbers? Nutrition Math 101 (2016-11-11)', url: 'https://sites.tufts.edu/petfoodology/2016/11/11/what-are-these-numbers-nutrition-math-101/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'Should I feed canned or dry food? (2016-03-22)', url: 'https://sites.tufts.edu/petfoodology/2016/03/22/should-i-feed-canned-or-dry-food/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'How do I switch my pet’s food? (2019-11-24)', url: 'https://sites.tufts.edu/petfoodology/2019/11/24/how-do-i-switch-my-pets-food/' },
      { org: 'Tufts 수의대 Petfoodology', title: 'Expensive eats? Comparing the costs of different types of dog food (2022-03-21)', url: 'https://sites.tufts.edu/petfoodology/2022/03/21/pet-food-costs-by-type/' },
      { org: 'AAHA', title: 'Tips and Timelines for Transitioning Your Pet to a New Food (2021)', url: 'https://www.aaha.org/wp-content/uploads/globalassets/05-pet-health-resources/nutritionalresources/petparent/aaha-tips-and-timelines.pdf' },
      { org: 'AAFCO', title: 'Selecting the Right Pet Food', url: 'https://www.aafco.org/consumers/understanding-pet-food/selecting-the-right-pet-food/' },
      { org: 'WSAVA', title: 'Global Nutrition Committee: Guidelines on Selecting Pet Foods (2021-03-10)', url: 'https://wsava.org/wp-content/uploads/2021/04/Selecting-a-pet-food-for-your-pet-updated-2021_WSAVA-Global-Nutrition-Toolkit.pdf' },
      { org: 'WSAVA', title: 'Feeding treats to your dog (2025) — 독성 재료 목록', url: 'https://wsava.org/wp-content/uploads/2025/11/WSAVA_GuidetoTreats_Dogs_251107.pdf' },
      { org: 'FDA', title: 'Get the Facts! Raw Pet Food Diets can be Dangerous to You and Your Pet', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/get-facts-raw-pet-food-diets-can-be-dangerous-you-and-your-pet' },
      { org: 'CDC', title: 'About Pet Food Safety', url: 'https://www.cdc.gov/healthy-pets/about/pet-food-safety.html' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '닭고기, 가슴, 삶은것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R109-008000446-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '국가법령정보센터', title: '사료 등의 기준 및 규격 [별표 15의2] 반려동물사료의 기타 표시사항(신설 2025.09.04.)', url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=156118241&flNm=%5B%EB%B3%84%ED%91%9C+15%EC%9D%982%5D+%EB%B0%98%EB%A0%A4%EB%8F%99%EB%AC%BC%EC%82%AC%EB%A3%8C%EC%9D%98+%EA%B8%B0%ED%83%80+%ED%91%9C%EC%8B%9C%EC%82%AC%ED%95%AD%28%EC%A0%9C10%EC%A1%B0%EC%A0%9C1%ED%95%AD+%EA%B4%80%EB%A0%A8%29&bylClsCd=200201' },
      { org: '농림축산식품부(대한민국 정책브리핑)', title: '반려동물 사료 유통관리를 더욱 강화해 나가겠습니다 (2026-08-20)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148970385' },
    ],
    related: ['dog-homemade-treats', 'pet-food-grade', 'neutered-food-amount'],
  },
  {
    slug: 'dog-homemade-treats',
    question: '강아지 수제간식, 하루에 얼마나 주고 무엇으로 만들어야 하나요?',
    title: '강아지 수제간식 — 하루 간식 열량 한도와 재료별 열량표',
    lead: '체중별 하루 간식 열량(WSAVA), 고구마·닭가슴살·단호박·당근·사과 100g 열량, 넣으면 안 되는 재료',
    answer: '간식은 하루 열량의 10%를 넘지 않게 주는 것이 세계소동물수의사회(WSAVA)의 기준이에요. 체중 10kg 성견이면 하루 47kcal로, 찐 고구마 약 29g이나 삶은 닭가슴살 약 37g에 해당해요. 집에서 만들 때는 소금·양념·기름 없이 한 가지 재료를 익혀 쓰고, 양파·마늘·포도·초콜릿·자일리톨·마카다미아는 넣지 마세요. 뼈는 익힌 것이든 날것이든 큰 손상을 일으킬 수 있다고 WSAVA는 경고해요.',
    description: '강아지 수제간식은 하루 열량의 10% 안이 기준이에요. 체중별 간식 열량 한도(WSAVA)와 고구마·닭가슴살·단호박·당근·사과 100g 열량(국가표준식품성분표), 넣으면 안 되는 재료와 뼈 간식 주의점을 정리했어요.',
    keywords: ['강아지 수제간식', '강아지 수제간식 만들기', '강아지 간식 칼로리', '강아지 간식 하루 양', '강아지 고구마 간식', '강아지 닭가슴살 간식'],
    body: 'feeding',
    feedTable: 'treat',
    points: [
      '간식은 완전균형 식단 외에 주는 모든 음식이에요. 과자·씹는 간식·영양제, 약을 먹일 때 쓰는 음식도 들어가요. (WSAVA)',
      '간식은 하루 열량의 10% 미만이어야 해요. (WSAVA)',
      '간식은 끼니를 대신하지 못해요. 모든 개에게는 완전균형 식단이 필요해요. (WSAVA)',
      '목에 걸리지 않게 크기와 모양을 맞추고, 씹는 간식을 줄 때는 곁에서 지켜봐요. (WSAVA)',
      '뼈는 익힌 것·날것 모두 씹거나 삼키면 큰 손상을 일으킬 수 있어요. 뿔·발굽처럼 지나치게 딱딱하거나 모서리가 날카로운 간식도 피해요. (WSAVA)',
      '가공하지 않은 날 동물성 간식은 균이 옮을 위험이 있어요. (WSAVA)',
      '넣으면 안 되는 재료: 초콜릿, 마카다미아, 양파·리크·샬롯·마늘·차이브, 포도·건포도·커런트·설타나, 자일리톨, 알코올·생이스트 반죽, 커피·차·에너지음료 같은 카페인 음료. (WSAVA)',
      '소금을 많이 먹으면 갈증과 잦은 소변이 생기고, 심하면 구토·설사·떨림·발작으로 이어질 수 있어요. (ASPCA)',
      '견과류처럼 기름과 지방이 많은 음식은 구토·설사를 일으킬 수 있고 췌장염 위험도 있어요. (ASPCA)',
      '사과는 씨·줄기·잎에 시안화물이 들어 있어요. (ASPCA)',
      '100g당 열량은 찐 고구마 163kcal, 삶은 닭가슴살 127kcal, 찐 단호박 66kcal, 생 당근 33kcal, 생 사과 52kcal예요. (농촌진흥청 국가표준식품성분표)',
      '사람 음식 한 번이 하루 간식 한도를 넘기기도 해요. 체다치즈 28g은 120kcal, 땅콩버터 1큰술은 81kcal, 말린 돼지 귀 56g은 242kcal예요. (WSAVA)',
    ],
    faq: [
      { q: '우리 개는 하루에 간식을 몇 kcal까지 줄 수 있나요?', a: 'WSAVA 표 기준으로 체중 2kg은 14kcal, 4kg 24kcal, 6kg 32kcal, 8kg 40kcal, 10kg 47kcal, 15kg 64kcal, 20kg 79kcal, 30kg 108kcal, 40kg 134kcal예요. 이상적인 체형의 건강한 평균 성견 기준이라, 우리 개의 하루 필요 열량은 동물병원에서 확인하는 것이 정확해요.' },
      { q: '고구마나 단호박은 얼마나 줘도 되나요?', a: '간식 한도를 g으로 바꿔 보면 쉬워요. 체중 4kg(하루 24kcal)이면 찐 고구마 약 15g이나 찐 단호박 약 36g, 10kg(47kcal)이면 찐 고구마 약 29g이나 찐 단호박 약 71g이에요. 다른 간식을 함께 줬다면 그만큼 줄여야 해요.' },
      { q: '수제간식에 소금이나 양념을 조금 넣어도 되나요?', a: '넣지 않는 것이 기본이에요. 소금을 많이 먹으면 갈증·잦은 소변부터 구토·떨림까지 생길 수 있고(ASPCA), 양념에 흔한 양파·마늘은 WSAVA가 꼽은 독성 재료예요. 단맛을 내는 자일리톨은 소량으로도 저혈당과 간 손상을 일으킬 수 있어요(ASPCA).' },
      { q: '닭가슴살을 날것 그대로 말려서 줘도 되나요?', a: '날고기를 건조·동결건조하면 균이 줄어들 뿐 모두 없어지지 않는다고 미국 CDC는 설명해요. WSAVA도 가공하지 않은 날 동물성 간식은 균이 옮을 위험이 있다고 해요. 그래서 고기는 익혀서 쓰는 것이 기본이에요.' },
      { q: '뼈 간식이나 단단한 껌은 괜찮나요?', a: 'WSAVA는 익힌 뼈와 날뼈 모두 씹거나 삼키면 큰 손상을 일으킬 수 있다고 경고해요. 뿔·발굽처럼 지나치게 딱딱하거나 모서리가 날카로운 것도 피하라고 해요. 열량도 커서 생가죽 뼈 190g 하나가 700kcal예요.' },
    ],
    sources: [
      { org: 'WSAVA', title: 'Feeding treats to your dog (2025)', url: 'https://wsava.org/wp-content/uploads/2025/11/WSAVA_GuidetoTreats_Dogs_251107.pdf' },
      { org: 'WSAVA', title: 'Feeding treats to your dog (2024 v2) — 체중별 간식 열량표', url: 'https://wsava.org/wp-content/uploads/2024/06/Feeding-treats-to-your-dog-v2.pdf' },
      { org: 'ASPCA', title: 'People Foods to Avoid Feeding Your Pets', url: 'https://www.aspca.org/pet-care/animal-poison-control/people-foods-avoid-feeding-your-pets' },
      { org: 'ASPCA', title: 'Apple (Toxic and Non-Toxic Plants)', url: 'https://www.aspca.org/pet-care/animal-poison-control/toxic-and-non-toxic-plants/apple' },
      { org: 'CDC', title: 'About Pet Food Safety', url: 'https://www.cdc.gov/healthy-pets/about/pet-food-safety.html' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '고구마, 찐것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R102-006000049-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '닭고기, 가슴, 삶은것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R109-008000446-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '호박, 단호박, 찐것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R106-198040049-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '당근, 뿌리, 생것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R106-041007601-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '농촌진흥청(국가표준식품성분표 10.4) · 식품의약품안전처 식품영양성분 DB', title: '사과, 생것', url: 'https://various.foodsafetykorea.go.kr/nutrient/general/food/detail.do?searchFoodCd=R108-050000001-0000&searchRegionCd=ZZ&searchMonthCd=AVG' },
      { org: '식품의약품안전처', title: '식품영양성분 DB — 구축에 사용된 자료원(국가표준식품성분표 10.4, 2026)', url: 'https://various.foodsafetykorea.go.kr/nutrient/intro/data/dataInfo.do' },
    ],
    related: ['dog-fresh-food', 'dog-toxic-foods', 'pet-food-grade'],
  },
  {
    slug: 'cat-wet-dry-food',
    question: '고양이 습식사료와 건식사료는 뭐가 다르고, 섞어 줄 땐 양을 어떻게 맞추나요?',
    title: '고양이 습식사료 vs 건식사료 — 수분·열량 차이와 섞어 주는 법',
    lead: '습식·건식의 수분과 1g당 열량 차이, 섞어 줄 때 하루 열량 나누는 계산, 개봉한 습식 보관과 사료 바꾸는 순서',
    answer: '건식사료는 물이 6~10%이고, 캔 습식사료는 75% 이상이 물이에요(Cornell Feline Health Center). 물이 많은 만큼 1g당 열량은 건식이 3~4kcal를 넘고 습식은 0.8~1.5kcal예요(International Cat Care). 둘을 섞어 줄 때는 하루에 줄 열량 한 덩어리를 나눠 담는 계산이라, 절반씩이면 습식과 건식으로 각각 하루 열량의 반만 줘요. 사료를 바꿀 때는 적어도 3일에 걸쳐 비율을 천천히 옮기세요(WSAVA).',
    description: '고양이 건식사료는 물이 6~10%, 캔 습식은 75% 이상이에요. 1g당 열량 차이, 습식·건식을 섞을 때 하루 열량을 나누는 계산, 개봉한 습식 보관, 사료 바꾸는 순서를 수의 기관 자료로 정리했어요.',
    keywords: ['고양이 습식사료', '습식사료', '습식사료 건식사료 차이', '고양이 습식 건식 섞어 주기', '습식사료 보관', '고양이 사료 바꾸는 법'],
    body: 'feeding',
    species: 'cat',
    feedTable: 'wet-dry',
    points: [
      '건식사료는 물이 6~10%, 캔 습식사료는 수분이 75% 이상이에요 (Cornell Feline Health Center 「Feeding Your Cat」).',
      'International Cat Care는 습식사료의 70~80%가 물이라고 설명해요. Merck 수의 매뉴얼은 캔 사료 수분을 60%에서 87% 넘게까지, 건식을 3~11%로 적어요 (International Cat Care 보호자 안내서 · Merck Veterinary Manual).',
      '물에는 열량이 없어서 습식은 늘 건식보다 열량이 낮아요. 건식은 1g에 3~4kcal를 넘고, 습식은 1g에 0.8~1.5kcal예요 (International Cat Care).',
      '고양이 조상은 사막에 살며 먹잇감에서 물을 얻었어요. 그래서 지금 고양이도 개보다 물을 덜 마시는 편이고, 아주 진한 소변을 만드는 능력이 남아 있어요 (International Cat Care 보호자 안내서).',
      '고양이는 수분이 적은 음식을 먹으면 물을 더 마시기보다 소변을 진하게 만드는 쪽으로 맞춰요 (International Cat Care). Tufts 수의영양팀도 건식만 먹는 고양이는 수분 차이만큼 물을 더 마시지 않는 경향이 있다고 써요 (Tufts Petfoodology).',
      '주로 캔 사료를 먹는 개·고양이는 건식 위주로 먹는 경우보다 물을 덜 마셔요. 음식으로 물을 먹기 때문이에요 (Merck Veterinary Manual).',
      '포장 급여량은 「평균」 고양이의 하루 열량을 기준으로 잡은 출발점이에요. 고양이마다 50%까지 많거나 적을 수 있어서, 처음엔 2주마다 몸무게와 체형을 보며 양을 조정해요 (WSAVA FAQ).',
      '하루 필요 열량을 사료의 열량 밀도(1g·1캔·1컵당 kcal)로 나누면 급여량이 나와요 (WSAVA FAQ). 체중 4kg 성묘의 하루 필요 열량은 225~250kcal예요 (WSAVA 표).',
      '사료를 바꿀 땐 적어도 3일에 걸쳐요. 1일째 원래 사료 75%·새 사료 25% → 2일째 50:50 → 3일째 25:75 → 4일째 새 사료 100%예요. 고양이는 섞인 사료를 거부하는 경우가 많아서 새 사료는 다른 그릇에 따로 주라고 해요 (WSAVA FAQ).',
      '개봉한 캔 사료는 냉장 보관하고 48~72시간 안에 먹여요. 캔에 적힌 보관 안내도 확인해요 (WSAVA FAQ). 남은 캔·파우치는 바로 냉장하거나 버리고, 단단히 덮어 냉장고 40°F(약 4°C) 이하에 둬요 (미국 FDA).',
      '국내 고시도 수분이 14%를 넘는 배합사료에는 「개봉 후 냉장보관하거나 빨리 사용하시기 바랍니다」 같은 문구를 적게 해요 (「사료 등의 기준 및 규격」 별표 15 5. 다목).',
      '캔과 건식은 영양 기준이 기본적으로 같아요. Tufts 수의영양팀은 신장·요로 질환이 있는 경우를 빼면, 식사 형태가 전반적인 건강에 차이를 만든다는 좋은 근거는 없다고 써요 (Tufts Petfoodology).',
    ],
    faq: [
      { q: '습식사료만 줘야 하나요?', a: '꼭 그렇지는 않아요. Tufts 수의영양팀은 건강 문제가 없다면 건식, 습식, 둘을 섞는 것 모두 괜찮고 고양이와 집 사정에 맞게 고르면 된다고 써요. WSAVA도 주로 건식을 먹으며 오래 사는 고양이가 많다고 적어요. 질환이 있다면 수의사와 먼저 정하세요.' },
      { q: '습식과 건식을 섞어 줄 때 양은 어떻게 정하나요?', a: '하루에 줄 열량을 먼저 정하고 그걸 둘로 나눠요. 예를 들어 하루 240kcal를 절반씩 준다면 습식 120kcal, 건식 120kcal예요. 습식이 1g에 1.0kcal라면 약 120g, 건식이 1g에 3.5kcal라면 약 34g이에요. 실제로는 포장에 적힌 kcal 숫자로 계산하세요. 두 포장의 급여량을 둘 다 그대로 주면 하루 열량을 두 번 채우는 계산이 돼요.' },
      { q: '개봉한 습식 캔은 얼마나 보관할 수 있나요?', a: 'WSAVA는 개봉한 캔은 냉장 보관하고 48~72시간 안에 먹이라고 해요. 제품마다 다를 수 있으니 캔에 적힌 보관 안내를 함께 보세요. 미국 FDA는 남은 캔·파우치를 바로 냉장하거나 버리고, 냉장할 땐 단단히 덮으라고 안내해요.' },
      { q: '사료를 하루 만에 바꿔도 되나요?', a: 'WSAVA는 갑자기 바꾸면 구토나 설사가 생길 수 있어 피하라고 해요. 건강한 고양이도 적어도 3일에 걸쳐 새 사료 비율을 25% → 50% → 75% → 100%로 올려요. 고양이는 섞인 사료를 안 먹는 경우가 많아서, 새 사료는 다른 그릇에 따로 놓아 주세요.' },
      { q: '습식을 먹이니 물을 덜 마셔요. 괜찮은가요?', a: '주로 캔 사료를 먹으면 음식으로 물을 먹기 때문에 물그릇의 물은 덜 마시게 돼요(Merck). International Cat Care는 마시는 습관에 전체적인 변화가 없고 고양이가 잘 지내면 걱정할 일은 아니라고 해요. 평소보다 물을 훨씬 많이 마신다면 동물병원에 물어보세요.' },
      { q: '어릴 때부터 습식을 먹여 보는 게 좋나요?', a: 'Tufts 수의영양팀은 개와 달리 많은 고양이가 아기 때 먹어 보지 않은 음식을 다 커서 잘 안 먹는다고 써요. 그래서 아기 고양이 때 질감이 다른 캔 사료도 조금씩 접하게 해 두라고 권해요.' },
    ],
    sources: [
      { org: 'Cornell Feline Health Center', title: 'Feeding Your Cat', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/feeding-your-cat' },
      { org: 'International Cat Care', title: 'Should I feed my cat wet or dry food?', url: 'https://icatcare.org/articles/should-i-feed-my-cat-wet-or-dry-food' },
      { org: 'International Cat Care', title: 'Encouraging your cat to drink: a guide for caregivers (2024)', url: 'https://icatcare.org/resources/cat-carer-guide-encouraging-your-cat-to-drink.pdf' },
      { org: 'Tufts Petfoodology', title: 'Should I feed canned or dry food?', url: 'https://sites.tufts.edu/petfoodology/2016/03/22/should-i-feed-canned-or-dry-food/' },
      { org: 'Tufts Petfoodology', title: 'What Is Guaranteed about the Guaranteed Analysis?', url: 'https://sites.tufts.edu/petfoodology/2020/12/28/what-is-guaranteed-about-the-guaranteed-analysis/' },
      { org: 'Merck Veterinary Manual', title: 'Nutritional Requirements of Small Animals', url: 'https://www.merckvetmanual.com/management-and-nutrition/nutrition-small-animals/nutritional-requirements-of-small-animals' },
      { org: 'Merck Veterinary Manual', title: 'Proper Nutrition for Cats (Pet Owner Version)', url: 'https://www.merckvetmanual.com/cat-owners/selecting-and-providing-a-home-for-a-cat/proper-nutrition-for-cats' },
      { org: 'WSAVA', title: 'Frequently Asked Questions & Myths (Global Nutrition Committee)', url: 'https://wsava.org/wp-content/uploads/2020/01/Frequently-Asked-Questions-and-Myths.pdf' },
      { org: 'WSAVA', title: 'Calorie Needs for an Average Healthy Adult Cat in Ideal Body Condition', url: 'https://wsava.org/wp-content/uploads/2020/07/Calorie-Needs-for-Healthy-Adult-Cats-updated-July-2020.pdf' },
      { org: '미국 FDA', title: 'Tips for Safe Handling of Pet Food and Treats', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/tips-safe-handling-pet-food-and-treats' },
      { org: '국가법령정보센터', title: '사료 등의 기준 및 규격 별표 15 사료의 기타 표시사항(농림축산식품부고시 제2024-27호)', url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=139417587&bylClsCd=200201' },
    ],
    related: ['pet-food-grade', 'neutered-food-amount', 'kitten-weight-by-week'],
  },
  {
    slug: 'pet-food-grade',
    question: '강아지 사료 등급(오가닉·홀리스틱·슈퍼프리미엄)은 공식 등급인가요?',
    title: '사료 등급 — 오가닉·홀리스틱·프리미엄은 공식 등급일까? 포장에서 볼 것',
    lead: '사료관리법·고시·AAFCO·WSAVA 원문으로 본 「사료 등급」의 정체와, 등급 이름 대신 포장에서 확인할 표시사항',
    answer: '「홀리스틱·슈퍼프리미엄·프리미엄」 같은 사료 등급은 사료관리법과 「사료 등의 기준 및 규격」 고시 원문에 나오지 않고, WSAVA도 「홀리스틱」「프리미엄」을 규제되지 않은 말이라고 설명해요. 다만 「유기(오가닉)」는 친환경농어업법 인증을 받은 제품만 쓸 수 있는 표시예요. 등급 이름보다 포장의 사료의 용도(나이)·등록성분량·원료 순서·유통기한·제조(수입)업자 연락처를 보세요. 고시상 2028년 9월부터는 국가 영양표준을 충족한 개·고양이 사료에 「반려동물완전사료」라고 표시해요.',
    description: '홀리스틱·슈퍼프리미엄 같은 사료 등급은 법령·고시에 없는 말이에요. 「유기」 표시의 인증 조건, 포장 필수 표시사항, 2028년 시작되는 「반려동물완전사료」 표시를 원문으로 정리했어요.',
    keywords: ['강아지 사료 등급', '사료 등급', '홀리스틱 사료', '오가닉 사료', '슈퍼프리미엄 사료', '반려동물 완전사료', '사료 포장 표시 보는 법'],
    body: 'feeding',
    points: [
      '사료를 파는 제조·수입·판매업자는 포장에 성분등록 사항, 유통기한, 사용상 주의사항 등을 표시해야 하고, 이를 거짓으로 또는 과장해 표시하면 안 돼요 (사료관리법 제13조 제1·2항, 법률 제19752호, 2024. 4. 25. 시행).',
      '배합사료 포장 필수 표시는 성분등록번호, 사료의 명칭·형태, 등록성분량, 사용한 원료의 명칭, 동물용의약품 첨가 내용, 주의사항, 사료의 용도, 실제 중량, 제조(수입) 연월일과 유통기한, 제조(수입)업자 상호·주소·전화번호, 재포장 내용 등이에요 (사료관리법 시행규칙 제14조·별표 4 제1호).',
      '등록성분량은 %로 적고, 최저량엔 「이상」, 최대량엔 「이하」를 붙여요. 원료는 배합 비율이 큰 순서대로 적어요 (사료관리법 시행규칙 별표 4 제1호 나목 3)·4)).',
      '사료의 용도는 정확하고 알기 쉽게 적어야 하고, 사료의 명칭에 비해 상품명을 과대표시하면 안 돼요 (사료관리법 시행규칙 별표 4 제1호 나목 7)).',
      'WSAVA는 사료 포장에 판매를 위한 마케팅 문구가 섞여 있고, 「홀리스틱」「프리미엄」 같은 규제되지 않은 말은 영양을 판단하는 데 실제로 쓸모가 적다고 설명해요 (WSAVA 「Guidelines on Selecting Pet Foods」, 2021).',
      'Tufts 수의영양팀은 「프리미엄」이라는 이름엔 지켜야 할 기준이 없고 마케팅 부서 마음대로 붙인다고 써요. 모든 영양 완전 사료는 같은 기준을 따라야 한다고도 적어요 (Tufts Petfoodology).',
      '인증을 받지 않은 제품이나 그 진열대에 「유기」 표시나 이와 비슷한 표시(외국어·외래어 포함)를 하면 안 돼요 (친환경농어업법 제30조 제1항 제2호). 반려동물 사료에 「유기」라고 쓰려면 물·소금을 뺀 중량의 95% 이상, 「유기 70%」는 70% 이상이 유기 원료여야 해요 (친환경농어업법 시행규칙 별표 4 제5호 나목).',
      '수입 사료에 붙은 외국 인증마크 중 국내 법령이 허용하지 않는 것(HACCP 사료공장, 유기농, 친환경 등)은 표시할 수 없어요 (「사료 등의 기준 및 규격」 별표 15 2. 차목 6)).',
      '사료에 질병을 막거나 치료한다는 효능을 표시·광고하면 허위·과장 표시로 봐요 (「사료 등의 기준 및 규격」 별표 15 4. 라목).',
      '2025년 9월 개정 고시는 개·고양이 사료를 국립축산과학원장이 정한 「영양표준」에 맞는 「반려동물완전사료」와 그 밖의 「반려동물기타사료」로 나눠 표시하게 했어요. 부칙상 공포일로부터 3년 뒤 시행이에요 (농림축산식품부고시 제2025-93호, 별표 15의2 제6호·부칙 제1조).',
      '같은 개정 고시에서 「유기」「Organic」 표시는 친환경농어업법 제23조 등을 따르고, 「사람이 먹을 수 있는 식품」 같은 표현은 식품 관련법 기준 충족을 입증할 수 있을 때만 쓸 수 있어요 (별표 15의2 제10호 가목·제14호 아목 8)).',
      'AAFCO 기준에서 「complete」는 필요한 영양소가 다 들어 있다는 뜻, 「balanced」는 그 비율이 맞다는 뜻이에요. 생애 단계는 임신·수유, 성장, 유지(성견·성묘), 전 생애로 나뉘고, 간식·보충용은 「for intermittent or supplemental feeding only」 같은 문구를 달아요 (AAFCO).',
    ],
    faq: [
      { q: '홀리스틱 사료가 더 높은 등급인가요?', a: '확인한 국내 법령과 고시엔 「홀리스틱」 등급이 없어요. WSAVA는 「홀리스틱」「프리미엄」을 규제되지 않은 말이라 영양을 판단하는 데 쓸모가 적다고 설명해요. 이름보다 포장의 사료의 용도, 등록성분량, 원료 순서를 보세요.' },
      { q: '오가닉(유기농) 사료는 누가 인정하나요?', a: '「유기」 표시는 친환경농어업법에 따라 인증을 받은 제품만 할 수 있어요. 반려동물 사료는 물·소금을 뺀 중량의 95% 이상이 유기 원료여야 「유기」, 70% 이상이면 「유기 70%」로 표시해요. 인증 없이 비슷한 외국어 표시를 하는 것도 금지예요.' },
      { q: '「반려동물완전사료」 표시는 언제부터 보이나요?', a: '농림축산식품부가 2025년 9월 고시를 개정했고, 부칙상 공포일로부터 3년 뒤인 2028년 9월부터 시행돼요. 그때부터 개·고양이 사료는 국립축산과학원 영양표준에 맞으면 「반려동물완전사료」, 아니면 「반려동물기타사료」로 표시해요. 국립축산과학원은 완전사료 표시가 있는 제품은 그것만 먹여도 필요한 영양을 채울 수 있다고 설명해요.' },
      { q: '「휴먼그레이드」, 「사람이 먹을 수 있는 원료」라는 말은 믿어도 되나요?', a: '2028년 9월 시행 고시는 「사람이 먹을 수 있는 식품」「사람이 먹을 수 있는 원료를 사용한」 같은 표현을, 식품위생법 등 식품 관련법 기준을 충족했다고 입증할 수 있을 때만 허용해요. 지금 포장에 그런 말이 있다면 판매처에 근거를 물어볼 수 있어요.' },
      { q: '등록성분량 숫자는 사료끼리 그대로 비교해도 되나요?', a: '조심해야 해요. 등록성분량은 최소·최대 기준이고 물을 포함한 수치라서 수분이 다른 건식과 습식을 그대로 비교하기 어려워요. Tufts 수의영양팀은 사료끼리 영양을 비교할 땐 열량 기준으로 비교하는 게 가장 낫다고 써요.' },
      { q: '포장에서 열량(kcal)이 안 보여요.', a: 'WSAVA는 사료 열량 표시가 의무인 곳은 미국뿐이라고 설명해요. 포장에 없으면 제조사에 묻거나 라벨 성분으로 계산할 수 있다고 해요. WSAVA는 제조사 연락처가 바로 보이는지, 누가 만드는지도 확인하라고 권해요.' },
    ],
    sources: [
      { org: '국가법령정보센터', title: '사료관리법 제13조(사료의 표시사항)', url: 'https://www.law.go.kr/법령/사료관리법' },
      { org: '국가법령정보센터', title: '사료관리법 시행규칙 제14조', url: 'https://www.law.go.kr/법령/사료관리법시행규칙' },
      { org: '국가법령정보센터', title: '사료관리법 시행규칙 별표 4 용기 및 포장에의 표시사항 및 표시방법', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=146046703&bylClsCd=110201' },
      { org: '국가법령정보센터', title: '사료 등의 기준 및 규격(농림축산식품부고시 제2024-27호)', url: 'https://www.law.go.kr/행정규칙/사료등의기준및규격' },
      { org: '국가법령정보센터', title: '사료 등의 기준 및 규격 별표 15 사료의 기타 표시사항', url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=139417587&bylClsCd=200201' },
      { org: '농림축산식품부', title: '「사료 등의 기준 및 규격」 일부개정 알림(2025.09.04, 고시 제2025-93호 전문 첨부)', url: 'https://www.mafra.go.kr/bbs/home/791/575001/artclView.do' },
      { org: '국가법령정보센터', title: '사료 등의 기준 및 규격 별표 15의2 반려동물사료의 기타 표시사항(신설 2025.09.04.)', url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=156118241&bylClsCd=200201' },
      { org: '국가법령정보센터', title: '친환경농어업 육성 및 유기식품 등의 관리ㆍ지원에 관한 법률 제2조·제23조·제30조', url: 'https://www.law.go.kr/법령/친환경농어업%20육성%20및%20유기식품%20등의%20관리ㆍ지원에%20관한%20법률' },
      { org: '국가법령정보센터', title: '친환경농어업법 시행규칙 별표 4 유기식품등의 생산, 제조ㆍ가공 또는 취급에 필요한 인증기준', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=166330543&bylClsCd=110201' },
      { org: '농촌진흥청 국립축산과학원', title: '반려동물 사료도 「국가 기준」으로 관리한다(보도자료, 2026.4.8.)', url: 'https://nias.go.kr/front/soboarddown.do?cmCode=M090814150850297&boardSeqNum=4427&fileSeqNum=4284' },
      { org: 'WSAVA', title: 'Guidelines on Selecting Pet Foods (2021)', url: 'https://wsava.org/wp-content/uploads/2021/04/Selecting-a-pet-food-for-your-pet-updated-2021_WSAVA-Global-Nutrition-Toolkit.pdf' },
      { org: 'WSAVA', title: 'Frequently Asked Questions & Myths', url: 'https://wsava.org/wp-content/uploads/2020/01/Frequently-Asked-Questions-and-Myths.pdf' },
      { org: 'Tufts Petfoodology', title: 'Premium pet foods – are they worth the premium price?', url: 'https://sites.tufts.edu/petfoodology/2016/10/03/should-you-buy-premium-pet-food/' },
      { org: 'Tufts Petfoodology', title: 'What Is Guaranteed about the Guaranteed Analysis?', url: 'https://sites.tufts.edu/petfoodology/2020/12/28/what-is-guaranteed-about-the-guaranteed-analysis/' },
      { org: 'AAFCO', title: 'Selecting the Right Pet Food', url: 'https://www.aafco.org/consumers/understanding-pet-food/selecting-the-right-pet-food/' },
      { org: 'AAFCO', title: 'Reading Labels', url: 'https://www.aafco.org/consumers/understanding-pet-food/reading-labels/' },
      { org: '미국 FDA', title: '"Complete and Balanced" Pet Food', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/complete-and-balanced-pet-food' },
    ],
    related: ['dog-fresh-food', 'cat-wet-dry-food', 'dog-tear-stain'],
  },
  {
    slug: 'dog-tear-stain',
    question: '강아지 눈물 자국은 왜 생기고, 사료와 관계가 있나요?',
    title: '강아지 눈물 자국 — 원인, 병원 가야 할 신호, 매일 관리',
    lead: '눈물 자국이 붉은 갈색인 이유, 눈물이 넘치는 두 가지 원인과 얼굴 생김새, 바로 병원에 갈 신호와 집에서 할 관리',
    answer: '강아지 눈 밑 털이 붉은 갈색으로 물드는 건 눈물 속 색소인 포르피린이나, 젖은 피부에 생긴 효모 감염 때문이에요(Veterinary Partner). 눈물이 넘치는 원인은 크게 눈이 자극받아 눈물이 많아지는 경우와, 눈물이 코로 잘 빠지지 못하는 경우 두 가지예요. 눈을 찡그리거나 앞발로 비비거나 눈물이 갑자기 늘었다면 통증 신호라 바로 동물병원에 가세요. 확인한 수의 기관 자료(VCA·Veterinary Partner·Merck)는 사료 교체를 눈물 자국 관리법으로 다루지 않고, 눈가를 깨끗하고 마르게 두고 털을 짧게 다듬으라고 안내해요.',
    description: '강아지 눈 밑 붉은 갈색 눈물 자국은 눈물 색소(포르피린) 때문이에요. 눈물이 넘치는 두 가지 원인, 얼굴 생김새, 바로 병원에 갈 신호, 집에서 할 관리와 사료 이야기를 수의 기관 자료로 정리했어요.',
    keywords: ['강아지 눈물 자국', '강아지 눈물 사료', '강아지 눈물 자국 원인', '강아지 눈물 많이 흘림', '강아지 눈물 자국 닦기', '푸들 비숑 눈물 자국'],
    body: 'feeding',
    species: 'dog',
    points: [
      '털이 붉은 갈색으로 물드는 건 눈물 색소인 포르피린 때문이거나, 피부에 2차로 생긴 효모 감염 때문이에요. 흰 털에서 특히 눈에 잘 띄고, 병이 있다는 신호일 수도 있어요 (Veterinary Partner).',
      '눈물이 계속 얼굴로 흐르면 오래 젖은 피부에 자극·감염·냄새가 생길 수 있어요 (Veterinary Partner). 눈 밑 털이 젖어 있고 붉은 갈색으로 물드는 게 흔한 모습이에요 (VCA).',
      '눈물이 넘치는 원인은 두 가지예요. 눈이 자극받아 눈물이 많아지는 경우와, 눈물이 제대로 빠지지 못하는 경우예요 (Veterinary Partner).',
      '눈물을 늘리는 자극에는 결막염, 알레르기, 눈 다침, 속눈썹·눈꺼풀 이상 등이 있어요. 속눈썹이 비뚤게 나거나 눈꺼풀이 안쪽·바깥쪽으로 말려도 그래요 (VCA · Veterinary Partner).',
      '푸들, 비숑 프리제, 얼굴이 납작한 견종(단두종)은 눈구멍이 얕은 경우가 많아요. 그러면 눈물이 눈 안쪽 구석에서 넘쳐 코 옆으로 흘러요. 이건 고칠 수 있는 병이 아니라 얼굴 생김새예요 (Veterinary Partner).',
      '얼굴이 납작한 견종은 눈물막이 잘 빠지지 않는 얼굴 구조예요. 눈 주변 털이 눈물이 빠지는 구멍 입구를 막기도 해요 (VCA).',
      '눈 안쪽 구석의 분홍 살(눈물언덕)에 난 긴 털은 심지처럼 눈물을 피부로 끌어내요. 이 털은 짧게 다듬어 둘 수 있어요 (Veterinary Partner).',
      '눈물이 많고, 눈을 찡그리거나, 앞발로 눈을 비비거나, 눈물이 갑자기 시작됐다면 통증 신호예요. 바로 동물병원에 가세요. 앞을 잘 못 보는 것 같으면 응급이에요 (Veterinary Partner).',
      '병원에선 형광 색소(플루오레세인)를 눈에 넣고, 몇 분 뒤 콧구멍에 색소가 보이는지로 눈물길이 통하는지 확인하기도 해요 (Veterinary Partner · VCA).',
      '집에서는 눈가를 최대한 깨끗하고 마르게 두고, 쌓인 분비물을 닦고, 눈 주변 털을 짧게 다듬어요 (VCA).',
      'VCA는 눈물 자국에 권해지는 시판 제품 여럿이 연구에서 효과가 입증되지 않았다고 써요. 수의사와 상의 없이 제품을 쓰지 말고, 과산화수소가 든 제품은 눈 근처에 쓰지 말라고 해요 (VCA).',
      '눈물 자국 때문에 항생제를 적은 양으로 오래 먹이는 방법은 내성균 위험 때문에 더는 권하지 않아요 (VCA · Veterinary Partner).',
    ],
    faq: [
      { q: '사료를 바꾸면 눈물 자국이 없어지나요?', a: '확인한 수의 기관 자료(VCA·Veterinary Partner·Merck)는 사료 교체를 눈물 자국 관리법으로 다루지 않아요. 이 자료들이 먼저 보라는 건 눈물이 왜 넘치는지예요. 눈이 자극받는지, 눈물이 잘 빠지는지를 동물병원에서 확인하고, 집에선 눈가를 깨끗하고 마르게 관리하세요.' },
      { q: '눈물 자국이 있으면 다 병인가요?', a: '꼭 그렇지는 않아요. 푸들·비숑 프리제·단두종처럼 눈구멍이 얕은 얼굴은 눈물이 넘치기 쉬운 생김새예요. 다만 Veterinary Partner는 눈물 자국이 병의 신호일 수도 있다고 하니, 처음 생겼거나 갑자기 심해졌다면 원인을 확인해 보세요.' },
      { q: '집에서는 어떻게 관리하나요?', a: 'VCA는 눈가를 최대한 깨끗하고 마르게 두고, 쌓인 분비물을 닦고, 눈 주변 털을 짧게 다듬으라고 해요. 시판 제품은 수의사와 상의한 뒤에 쓰고, 과산화수소가 든 제품은 눈 근처에 쓰지 마세요.' },
      { q: '바로 병원에 가야 하는 건 언제예요?', a: '눈물이 많으면서 눈을 찡그리거나, 앞발로 눈을 비비거나, 눈물이 갑자기 시작됐다면 통증 신호라 바로 동물병원에 가세요. 앞을 잘 못 보는 것 같으면 응급이에요(Veterinary Partner).' },
      { q: '흰 강아지에게 유독 잘 생기나요?', a: 'Veterinary Partner는 눈물 자국이 특히 흰 털에서 눈에 잘 띈다고 써요. 털 색과 별개로, 눈물이 넘치는 원인(자극·배출 문제·얼굴 생김새)을 확인하는 게 먼저예요.' },
    ],
    sources: [
      { org: 'Veterinary Partner(VIN)', title: 'Runny Eyes (Epiphora) in Dogs — Wendy Brooks, DVM, DABVP (Revised July 28, 2025)', url: 'https://veterinarypartner.vin.com/default.aspx?pid=19239&id=4951527' },
      { org: 'VCA Animal Hospitals', title: 'Eye Discharge (Epiphora) in Dogs', url: 'https://vcahospitals.com/know-your-pet/epiphora-in-dogs' },
      { org: 'Merck Veterinary Manual', title: 'Disorders of the Nasal Cavity and Tear Ducts in Dogs (Dog Owners)', url: 'https://www.merckvetmanual.com/dog-owners/eye-disorders-of-dogs/disorders-of-the-nasal-cavity-and-tear-ducts-in-dogs' },
      { org: 'Merck Veterinary Manual', title: 'Nasolacrimal and Lacrimal Apparatus in Animals', url: 'https://www.merckvetmanual.com/eye-diseases-and-disorders/ophthalmology/nasolacrimal-and-lacrimal-apparatus-in-animals' },
    ],
    related: ['pet-symptom-vet-signs', 'pet-food-grade', 'dog-breed-weight'],
  },
  // ───── 법·제도(2026-11-22) — 국가법령정보센터 현행 조문·과태료 별표·정책브리핑 원문 대조(조사 원본 lib/data/law-guides.json) ─────
  {
    slug: 'dog-registration',
    question: '강아지 동물등록 안 하면 과태료 얼마예요?',
    title: '강아지 동물등록 — 대상·기한·과태료',
    lead: '생후 2개월 이상 개 등록 의무, 30일 기한, 변경·분실 신고와 과태료 금액',
    answer: '집에서 기르거나 반려 목적으로 기르는 생후 2개월 이상 강아지는 시·군·구에 꼭 등록해야 해요. 데려온 날(또는 2개월이 된 날)부터 30일 안에 해야 하고, 안 하면 1차 20만원, 2차 40만원, 3차 이상 60만원 과태료가 나와요. 고양이 등록은 아직 의무가 아니고, 원하는 보호자만 하는 시범사업이에요.',
    description: '집에서 기르거나 반려 목적으로 기르는 생후 2개월 이상 강아지는 시·군·구에 꼭 등록해야 해요. 데려온 날(또는 2개월이 된 날)부터 30일 안에 해야 하고, 안 하면 1차 20만원, 2차 40만원, 3차 이상 60만원 과태료가 나와요.',
    keywords: ['강아지 동물등록', '동물등록 과태료', '동물등록 기한', '고양이 동물등록', '내장형 칩'],
    body: 'law',
    points: [
      '등록 대상은 주택·준주택에서 기르는 개, 그 밖의 곳에서 반려 목적으로 기르는 개 중 월령 2개월 이상인 개예요(동물보호법 시행령 제4조).',
      '소유권을 얻은 날 또는 2개월이 된 날부터 30일 안에 등록 신청을 해야 해요(시행령 제10조 제1항). 2개월이 안 됐어도 미리 등록할 수 있어요(같은 조 제5항).',
      '등록하면 무선식별장치를 달아요. 내장형은 양쪽 어깨뼈 사이 피부 아래에 넣고, 외장형은 기르던 곳을 벗어날 때 반드시 달고 있어야 해요(시행령 별표 1 제3호).',
      '몸속에 칩을 넣는 시술은 수의사가 해야 해요(시행령 제12조 제2항).',
      '등록은 가까운 시·군·구청이나 지정된 동물등록대행기관(주로 동물병원)에서 해요(국가동물보호정보시스템 안내, 시행령 제12조 제1항).',
      '잃어버리면 10일 안에 분실신고를 해야 해요(동물보호법 제15조 제2항 제1호).',
      '보호자 이름·주민등록번호·주소·전화번호가 바뀌거나, 잃어버린 아이를 다시 찾거나, 국내에서 더 이상 기르지 않거나, 죽었거나, 칩이 고장·분실됐으면 30일 안에 변경신고를 해야 해요(법 제15조 제2항 제2호, 시행령 제11조 제1항).',
      '강아지를 넘겨받은 새 보호자는 넘겨받은 날부터 30일 안에 신고해야 해요(법 제15조 제3항).',
      '전입신고를 하면 동물등록 주소도 바꾼 것으로 봐요(시행령 제11조 제4항).',
      '분실신고와 이름·주소·전화번호·사망 같은 변경신고는 국가동물보호정보시스템에서 온라인으로도 할 수 있어요(시행령 제11조 제5항).',
      '섬(제주 본도와 다리로 이어진 섬 제외)이나 등록대행기관이 없는 읍·면 가운데 시·도 조례로 정한 곳은 등록하지 않아도 될 수 있어요(시행규칙 제9조).',
      '고양이는 의무 등록 대상이 아니에요. 전국 시범사업으로 원하면 등록할 수 있고, 내장형으로만 등록돼요(국가동물보호정보시스템 FAQ).',
    ],
    penalties: [
      { what: '등록하지 않음 (법 제15조 제1항 → 제101조 제3항 제4호, 상한 100만원)', amount: '1차 20만원 / 2차 40만원 / 3차 이상 60만원' },
      { what: '분실신고(10일)·변경신고(30일) 기한을 넘김 (제101조 제4항 제1호, 상한 50만원)', amount: '1차 10만원 / 2차 20만원 / 3차 이상 40만원' },
      { what: '넘겨받은 뒤 30일 안에 신고하지 않음 (제101조 제4항 제2호, 상한 50만원)', amount: '1차 10만원 / 2차 20만원 / 3차 이상 40만원' },
    ],
    effective: '동물등록 의무화 2014. 1. 1.(국가동물보호정보시스템 안내). 위 내용은 동물보호법 2026. 10. 27. 시행본·시행령 2026. 6. 3. 시행본 기준이에요.',
    faq: [
      { q: '내장형과 외장형 중 뭘 해야 해요?', a: '둘 다 법에서 인정하는 방법이에요. 내장형은 어깨뼈 사이 피부 아래에 넣고, 외장형은 몸 밖에 다는 방식이라 집 밖에 나갈 때 반드시 달고 있어야 해요. 고양이는 내장형으로만 등록할 수 있어요.' },
      { q: '고양이도 등록해야 하나요?', a: '아직 의무는 아니에요. 법이 정한 등록 대상은 개뿐이고, 고양이는 2022년 전국으로 넓어진 시범사업으로 원하면 등록할 수 있어요.' },
      { q: '이사하면 따로 신고해야 해요?', a: '전입신고를 하면 동물등록 주소도 바뀐 것으로 처리돼요. 다만 전화번호가 바뀌었다면 30일 안에 직접 변경신고를 해야 해요.' },
      { q: '2차, 3차 과태료는 어떻게 세요?', a: '최근 2년 안에 같은 위반으로 과태료를 받은 적이 있으면 다음 차수 금액이 매겨져요(시행령 별표 4 일반기준).' },
      { q: '앞으로 바뀌는 게 있나요?', a: '농림축산식품부는 제3차 동물복지 종합계획(2025~2029)에서 등록 의무를 모든 개로 넓히고 비문 같은 등록 방법을 늘리겠다고 발표했어요. 아직 계획 단계예요.' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [시행 2026. 6. 3.] 대통령령 제35570호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=271385&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 1] 동물등록번호의 부여 및 무선식별장치의 규격·장착 방법 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619503&bylClsCd=110201' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF, 개정 2024. 4. 26.)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행규칙 [시행 2026. 6. 3.] 농림축산식품부령 제731호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=273181&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '농림축산식품부 국가동물보호정보시스템', title: '동물등록제도 안내', url: 'https://www.animal.go.kr/front/community/show.do?boardId=contents&seq=66&menuNo=2000000016' },
      { org: '농림축산식품부 국가동물보호정보시스템', title: '동물등록 FAQ', url: 'https://www.animal.go.kr/front/awtis/faq/faqList.do?menuNo=5000000016' },
      { org: '농림축산검역본부(국가동물보호정보시스템 게시)', title: '2024년 반려동물 보호·복지 실태조사(공표용) PDF, 게시 2025. 5. 27.', url: 'https://www.animal.go.kr/front/attachment/download.do?forceDown=true&seq=20305' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '「사육금지제도」로 동물학대 사전 예방…유기 시 벌금 최대 500만 원 (2025. 2. 27.)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148940074' },
    ],
    related: ['id-tag', 'leash-rules', 'found-stray-pet', 'pet-remains'],
  },
  {
    slug: 'leash-rules',
    question: '강아지 목줄은 몇 m까지 되나요? 엘리베이터에선 어떻게 해야 해요?',
    title: '강아지 목줄 2m 규정과 엘리베이터 규칙',
    lead: '목줄·가슴줄 길이, 공동주택 공용공간에서 지킬 것, 위반 과태료',
    answer: '강아지와 외출할 땐 길이 2m 이하 목줄이나 가슴줄을 하거나, 잠금장치가 있는 이동장치를 써야 해요. 아파트 같은 건물의 엘리베이터·계단 등 공용공간에서는 강아지를 안거나 목줄의 목덜미 부분(가슴줄은 손잡이)을 잡아 움직이지 못하게 해야 해요. 어기면 1차 20만원, 2차 30만원, 3차 이상 50만원 과태료예요.',
    description: '강아지와 외출할 땐 길이 2m 이하 목줄이나 가슴줄을 하거나, 잠금장치가 있는 이동장치를 써야 해요. 아파트 같은 건물의 엘리베이터·계단 등 공용공간에서는 강아지를 안거나 목줄의 목덜미 부분(가슴줄은 손잡이)을 잡아 움직이지 못하게 해야 해요.',
    keywords: ['강아지 목줄 길이', '목줄 2m', '엘리베이터 강아지', '목줄 과태료', '가슴줄 법'],
    body: 'law',
    points: [
      '외출할 땐 길이 2m 이하 목줄 또는 가슴줄, 아니면 탈출할 수 없게 잠금장치를 갖춘 이동장치를 써야 해요(동물보호법 제16조 제2항 제1호, 시행규칙 제11조 제1호).',
      '생후 3개월이 안 된 강아지를 직접 안고 외출할 때는 목줄·가슴줄·이동장치를 하지 않아도 돼요(시행규칙 제11조 제1호 단서).',
      '다중주택·다가구주택, 공동주택, 준주택의 건물 안 공용공간에서는 직접 안거나 목줄 목덜미 부분·가슴줄 손잡이를 잡아 이동을 제한해야 해요(시행규칙 제11조 제2호).',
      '보호자 없이 강아지가 기르는 곳을 벗어나지 않게 관리해야 해요(법 제16조 제1항).',
      '이 의무는 「등록대상동물」, 즉 생후 2개월 이상 개에게 적용돼요(법 제16조, 시행령 제4조).',
      '목줄 같은 안전조치를 안 해서 사람이 다치거나 숨지면 과태료가 아니라 형사처벌을 받아요(법 제97조).',
      '맹견은 입마개까지 해야 하는 등 더 엄격한 규칙이 따로 있어요(법 제21조).',
    ],
    penalties: [
      { what: '목줄 등 안전조치를 하지 않음, 공용공간에서 이동 제한을 안 함 (제101조 제4항 제4호, 상한 50만원)', amount: '1차 20만원 / 2차 30만원 / 3차 이상 50만원' },
      { what: '보호자 없이 기르는 곳을 벗어나게 함 (제101조 제4항 제3호, 상한 50만원)', amount: '1차 20만원 / 2차 30만원 / 3차 이상 50만원' },
      { what: '안전조치 위반으로 사람을 다치게 함 (제97조 제2항 제4호)', amount: '2년 이하 징역 또는 2천만원 이하 벌금' },
      { what: '안전조치 위반으로 사람을 숨지게 함 (제97조 제1항 제3호)', amount: '3년 이하 징역 또는 3천만원 이하 벌금' },
    ],
    effective: '동물보호법 2026. 10. 27. 시행본·시행규칙 2026. 6. 3. 시행본 기준.',
    faq: [
      { q: '고양이도 외출할 때 목줄을 해야 하나요?', a: '법 제16조의 외출 안전조치 의무는 등록대상동물(생후 2개월 이상 개)에게만 적용돼서, 고양이는 이 과태료 대상이 아니에요.' },
      { q: '아기 강아지를 안고 산책하면요?', a: '생후 3개월 미만 강아지를 직접 안고 나가는 거라면 목줄이나 이동장치 없이도 괜찮아요.' },
      { q: '엘리베이터에서 목줄만 하고 있으면 되나요?', a: '아니요. 건물 안 공용공간에서는 줄만 하고 있는 게 아니라 안거나, 목줄의 목덜미 부분(가슴줄은 손잡이)을 잡아 강아지가 움직이지 못하게 해야 해요.' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행규칙 [시행 2026. 6. 3.] 농림축산식품부령 제731호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=273181&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [시행 2026. 6. 3.] 대통령령 제35570호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=271385&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
    ],
    related: ['id-tag', 'poop-cleanup', 'dog-walk-time'],
  },
  {
    slug: 'id-tag',
    question: '강아지 인식표 꼭 달아야 해요? 안 달면 과태료는요?',
    title: '강아지 인식표 의무와 과태료',
    lead: '외출할 때 다는 인식표에 적을 것과 안 달았을 때 과태료',
    answer: '네, 생후 2개월 이상 강아지와 외출할 때는 인식표를 꼭 달아야 해요. 인식표에는 강아지 이름, 보호자 연락처, 그리고 등록했다면 동물등록번호를 적어요. 안 달면 1차 5만원, 2차 10만원, 3차 이상 20만원 과태료예요.',
    description: '네, 생후 2개월 이상 강아지와 외출할 때는 인식표를 꼭 달아야 해요. 인식표에는 강아지 이름, 보호자 연락처, 그리고 등록했다면 동물등록번호를 적어요. 안 달면 1차 5만원, 2차 10만원, 3차 이상 20만원 과태료예요.',
    keywords: ['강아지 인식표', '인식표 과태료', '인식표 내용'],
    body: 'law',
    points: [
      '외출할 때 강아지 이름, 보호자 연락처 등을 적은 인식표를 달아야 해요(동물보호법 제16조 제2항 제2호).',
      '동물등록을 한 강아지는 동물등록번호도 인식표에 적어야 해요(시행규칙 제12조).',
      '인식표 의무는 동물등록과 따로예요. 칩을 넣었어도 외출할 땐 인식표가 필요해요(법 제15조와 제16조가 별개 의무).',
    ],
    penalties: [
      { what: '인식표를 달지 않음 (제101조 제4항 제5호, 상한 50만원)', amount: '1차 5만원 / 2차 10만원 / 3차 이상 20만원' },
    ],
    effective: '동물보호법 2026. 10. 27. 시행본·시행규칙 2026. 6. 3. 시행본 기준.',
    faq: [
      { q: '내장형 칩을 넣었는데도 인식표가 필요해요?', a: '네. 등록과 인식표는 서로 다른 의무라서, 외출할 땐 이름·연락처·등록번호를 적은 인식표를 달아야 해요.' },
      { q: '고양이도 인식표가 의무인가요?', a: '인식표 의무는 등록대상동물(생후 2개월 이상 개)에게 적용돼요. 고양이는 법적 의무 대상이 아니에요.' },
      { q: '강아지 인식표에는 무엇을 적어요?', a: '강아지 이름과 보호자 연락처를 적고, 동물등록을 했다면 동물등록번호도 적어요(동물보호법 제16조 제2항 제2호, 시행규칙 제12조).' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행규칙 [시행 2026. 6. 3.] 농림축산식품부령 제731호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=273181&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
    ],
    related: ['dog-registration', 'leash-rules'],
  },
  {
    slug: 'poop-cleanup',
    question: '산책 중 강아지 배변 안 치우면 과태료 얼마예요?',
    title: '산책 중 강아지 배변 수거 의무와 과태료',
    lead: '대변·소변을 치워야 하는 곳과 안 치웠을 때 과태료',
    answer: '외출 중에 강아지 대변을 보면 장소와 상관없이 바로 치워야 해요. 소변은 아파트 엘리베이터·계단 같은 건물 안 공용공간이나 평상·의자처럼 사람이 앉거나 눕는 곳 위에 봤을 때 치워야 해요. 안 치우면 1차 5만원, 2차 7만원, 3차 이상 10만원 과태료예요.',
    description: '외출 중에 강아지 대변을 보면 장소와 상관없이 바로 치워야 해요. 소변은 아파트 엘리베이터·계단 같은 건물 안 공용공간이나 평상·의자처럼 사람이 앉거나 눕는 곳 위에 봤을 때 치워야 해요. 안 치우면 1차 5만원, 2차 7만원, 3차 이상 10만원 과태료예요.',
    keywords: ['강아지 배변 과태료', '배설물 수거', '산책 배변 봉투'],
    body: 'law',
    points: [
      '외출 중 배설물이 생기면 즉시 수거해야 해요(동물보호법 제16조 제2항 제3호).',
      '소변은 공동주택의 엘리베이터·계단 등 건물 안 공용공간, 그리고 평상·의자 등 사람이 눕거나 앉을 수 있는 기구 위의 것만 수거 의무가 있어요(같은 호 괄호).',
      '이 의무도 생후 2개월 이상 개(등록대상동물)에게 적용돼요(법 제16조, 시행령 제4조).',
    ],
    penalties: [
      { what: '배설물을 치우지 않음 (제101조 제4항 제6호, 상한 50만원)', amount: '1차 5만원 / 2차 7만원 / 3차 이상 10만원' },
    ],
    effective: '동물보호법 2026. 10. 27. 시행본 기준.',
    faq: [
      { q: '길가 풀밭에 본 소변도 치워야 하나요?', a: '법이 수거 의무를 정한 소변은 건물 안 공용공간과 평상·의자 위로 한정돼 있어요. 대변은 장소와 관계없이 바로 치워야 해요.' },
      { q: '강아지 대변은 어디서 본 것까지 치워야 해요?', a: '외출 중에 본 대변은 장소와 상관없이 바로 치워야 해요(동물보호법 제16조 제2항 제3호).' },
      { q: '배변 수거 의무는 고양이에게도 있나요?', a: '이 의무는 생후 2개월 이상 개(등록대상동물)에게 적용돼요(동물보호법 제16조, 시행령 제4조).' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
    ],
    related: ['leash-rules', 'dog-walk-time'],
  },
  {
    slug: 'dangerous-dogs',
    question: '맹견은 어떤 견종이고, 키우려면 허가·보험이 꼭 필요한가요?',
    title: '맹견 5종과 사육허가제·책임보험',
    lead: '법이 정한 맹견 품종, 사육허가·보험·중성화 의무, 출입 금지 장소와 처벌',
    answer: '법이 정한 맹견은 도사견, 핏불테리어(아메리칸 핏불테리어 포함), 아메리칸 스태퍼드셔 테리어, 스태퍼드셔 불 테리어, 로트와일러와 그 잡종이에요. 2024년 4월 27일부터 맹견을 키우려면 동물등록·책임보험 가입·중성화를 마치고 시·도지사의 사육허가를 받아야 해요. 허가 없이 키우면 1년 이하 징역 또는 1천만원 이하 벌금이에요.',
    description: '법이 정한 맹견은 도사견, 핏불테리어(아메리칸 핏불테리어 포함), 아메리칸 스태퍼드셔 테리어, 스태퍼드셔 불 테리어, 로트와일러와 그 잡종이에요. 2024년 4월 27일부터 맹견을 키우려면 동물등록·책임보험 가입·중성화를 마치고 시·도지사의 사육허가를 받아야 해요.',
    keywords: ['맹견 종류', '맹견 사육허가', '맹견 보험', '맹견 입마개', '로트와일러 허가'],
    body: 'law',
    points: [
      '맹견 5종과 그 잡종: 도사견, 핏불테리어(아메리칸 핏불테리어 포함), 아메리칸 스태퍼드셔 테리어, 스태퍼드셔 불 테리어, 로트와일러(동물보호법 시행규칙 제2조).',
      '5종이 아니어도 사람이나 동물에게 해를 끼칠 우려가 있으면 기질평가를 거쳐 시·도지사가 맹견으로 지정할 수 있어요(법 제2조 제5호 나목).',
      '사육허가를 받으려면 동물등록, 책임보험 가입, 중성화 수술을 해야 하고, 기질평가를 거쳐요(법 제18조 제1항·제3항).',
      '8개월 미만이라 중성화가 어려우면 8개월이 된 날부터 30일 안에 수술하고 증명서를 내면 돼요(법 제18조 제1항 제3호, 시행령 제12조의3 제5항).',
      '허가 신청은 맹견을 데려온 날(2개월 미만이면 2개월이 된 날)부터 30일 안에 해요(시행령 제12조의3 제1항).',
      '19세 미만은 허가를 받을 수 없어요(법 제19조 제1호).',
      '제도 시행 당시 이미 맹견을 키우던 사람은 2024년 10월 26일까지 허가를 받아야 했고, 정부는 2025년 10월 26일까지 1년 계도기간을 뒀어요(정책브리핑).',
      '생후 3개월 이상 맹견과 외출할 땐 2m 이하 목줄과 입마개를 하거나, 잠금장치가 있는 튼튼한 이동장치를 써야 해요(법 제21조 제1항 제2호, 시행규칙 제12조의5).',
      '건물 안 공용공간에서는 직접 안거나 목줄 목덜미 부분을 잡아야 하고, 기르는 곳에 경고문과 탈출 방지 시설을 갖춰야 해요(시행규칙 제12조의5 제3항).',
      '어린이집, 유치원, 초등학교·특수학교, 노인복지시설, 장애인복지시설, 어린이공원, 어린이놀이시설, 그리고 시·도 조례로 정한 곳에는 맹견을 데려갈 수 없어요(법 제22조).',
      '책임보험은 사망 시 피해자 1명당 8천만원 이상, 다른 사람의 동물이 다치거나 죽으면 사고 1건당 200만원 이상 보상해야 해요(법 제23조, 시행령 제13조).',
      '허가를 받으면 6개월 안에 3시간 신규교육, 그 뒤 매년 3시간 보수교육을 받아야 해요(법 제21조 제3항, 시행규칙 제12조의6).',
      '2027년 10월 28일부터는 맹견사육허가를 3년마다 갱신해야 해요(2026. 10. 27. 공포된 개정법 제18조의2, 시행 예정).',
    ],
    penalties: [
      { what: '허가 없이 맹견을 키움 (제97조 제3항 제1호)', amount: '1년 이하 징역 또는 1천만원 이하 벌금' },
      { what: '목줄·입마개 등 맹견 관리 의무 위반 (제101조 제2항 제2호, 상한 300만원)', amount: '1차 100만원 / 2차 200만원 / 3차 이상 300만원' },
      { what: '출입 금지 장소에 맹견을 데려감 (제101조 제2항 제4호)', amount: '1차 100만원 / 2차 200만원 / 3차 이상 300만원' },
      { what: '맹견 교육을 받지 않음 (제101조 제2항 제3호)', amount: '1차 100만원 / 2차 200만원 / 3차 이상 300만원' },
      { what: '책임보험 미가입 (제101조 제2항 제5호)', amount: '10일 이하 10만원, 11~30일 10만원+하루 1만원, 31~60일 30만원+하루 3만원, 61일 이상 120만원+하루 6만원(총액 300만원 한도)' },
      { what: '맹견 관리 의무 위반으로 사람을 다치게 함 (제97조 제2항 제5호)', amount: '2년 이하 징역 또는 2천만원 이하 벌금' },
      { what: '맹견 관리 의무 위반으로 사람을 숨지게 함 (제97조 제1항 제4호)', amount: '3년 이하 징역 또는 3천만원 이하 벌금' },
      { what: '맹견을 버림 (제97조 제2항 제2호)', amount: '2년 이하 징역 또는 2천만원 이하 벌금' },
    ],
    effective: '맹견사육허가제 2024. 4. 27. 시행(기존 사육자 허가 기한 2024. 10. 26., 계도기간 2025. 10. 26.까지). 3년 갱신제는 2027. 10. 28. 시행 예정.',
    faq: [
      { q: '5종이 아닌데 우리 개도 맹견이 될 수 있나요?', a: '네. 사람이나 동물을 해칠 우려가 있으면 기질평가를 거쳐 시·도지사가 맹견으로 지정할 수 있어요. 지정되면 맹견과 같은 의무가 생겨요.' },
      { q: '맹견 보험을 며칠 늦게 들면요?', a: '가입하지 않은 기간에 따라 과태료가 늘어나요. 10일 이하면 10만원이고, 60일을 넘기면 120만원에 하루 6만원씩 더해져 최대 300만원까지 나와요.' },
      { q: '맹견과 공원에 가도 되나요?', a: '어린이공원과 어린이놀이시설은 안 되고, 시·도 조례로 따로 정한 곳도 안 돼요. 다른 곳에서도 3개월 이상 맹견은 목줄과 입마개(또는 이동장치)를 해야 해요.' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2027. 10. 28.] 법률 제22119호 (시행 예정본)', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20271028&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [시행 2026. 6. 3.] 대통령령 제35570호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=271385&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행규칙 [시행 2026. 6. 3.] 농림축산식품부령 제731호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=273181&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '맹견 사육하려면 「허가」 받아야 한다…책임보험·중성화 필수 (2024. 4. 26.)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148928599' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '맹견사육허가제, 내년 10월 26일까지 계도기간 운영 (2024. 10. 25.)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148935517&pWise=sub&pWiseSub=C3' },
    ],
    related: ['leash-rules', 'animal-abuse'],
  },
  {
    slug: 'animal-abuse',
    question: '동물학대는 어떤 행동이고, 처벌은 얼마나 무거워요?',
    title: '동물학대 금지 행위와 처벌',
    lead: '법이 금지하는 학대 행위, 유기 벌금, 처벌 수위와 바뀌는 날짜',
    answer: '잔인하게 죽이기, 도구·약물로 다치게 하기, 더위·추위에 방치하기, 키우던 동물을 버리기가 모두 동물보호법이 금지하는 학대예요. 동물을 죽게 한 학대는 3년 이하 징역 또는 3천만원 이하 벌금, 다치게 한 학대는 2년 이하 징역 또는 2천만원 이하 벌금이에요. 키우던 동물을 버리면 지금은 300만원 이하 벌금이고, 2027년 10월 28일부터는 500만원 이하로 올라가요.',
    description: '잔인하게 죽이기, 도구·약물로 다치게 하기, 더위·추위에 방치하기, 키우던 동물을 버리기가 모두 동물보호법이 금지하는 학대예요. 동물을 죽게 한 학대는 3년 이하 징역 또는 3천만원 이하 벌금, 다치게 한 학대는 2년 이하 징역 또는 2천만원 이하 벌금이에요.',
    keywords: ['동물학대 처벌', '동물 유기 벌금', '동물학대 신고', '반려동물 방치'],
    body: 'law',
    points: [
      '목을 매다는 등 잔인하게 죽이기, 길처럼 공개된 곳이나 같은 종류 동물 앞에서 죽이기는 금지예요(동물보호법 제10조 제1항).',
      '도구·약물로 상처 입히기, 살아 있는 동물의 몸을 손상하기, 도박·광고·오락 목적으로 상처 입히기, 혹서·혹한에 방치하기, 억지로 먹이기, 다른 동물과 싸우게 하기도 금지예요(제10조 제2항).',
      '주인 없는 동물을 잡아서 팔거나 죽이는 것, 그런 동물인 줄 알면서 사고파는 것도 금지예요(제10조 제3항).',
      '보호자가 동물을 버리는 것, 최소한의 공간·먹이·적정한 목줄·위생·건강 관리를 하지 않아 다치거나 병들게 하는 것도 학대예요(제10조 제4항).',
      '학대 장면 사진·영상을 팔거나 인터넷에 올리기, 동물을 도박에 쓰거나 경품으로 주기, 돈 받고 빌려주기도 금지예요(제10조 제5항).',
      '상습범은 형의 2분의 1까지 더 무겁게 처벌해요(제97조 제6항).',
      '법원은 유죄를 선고하면서 200시간 안에서 재범 예방 수강명령이나 치료 프로그램 이수명령을 함께 내릴 수 있어요(제100조 제1항).',
      '학대받는 동물을 보면 누구든지 관할 지자체나 동물보호센터에 신고할 수 있고, 신고한 사람의 신분은 보호돼요(제39조 제1항·제3항).',
    ],
    penalties: [
      { what: '동물을 죽음에 이르게 하는 학대 (제10조 제1항 → 제97조 제1항 제1호)', amount: '3년 이하 징역 또는 3천만원 이하 벌금' },
      { what: '사육·관리 의무를 어겨 반려동물을 죽게 함 (제10조 제4항 제3호 → 제97조 제1항 제2호)', amount: '3년 이하 징역 또는 3천만원 이하 벌금' },
      { what: '주인 없는 동물을 잡아서 죽임 (제10조 제3항 제2호 → 제97조 제1항 제2호)', amount: '3년 이하 징역 또는 3천만원 이하 벌금' },
      { what: '상해를 입히는 학대 (제10조 제2항 → 제97조 제2항 제1호)', amount: '2년 이하 징역 또는 2천만원 이하 벌금' },
      { what: '사육·관리 의무를 어겨 다치거나 병들게 함 (제10조 제4항 제2호 → 제97조 제2항 제3호)', amount: '2년 이하 징역 또는 2천만원 이하 벌금' },
      { what: '반려동물 유기 (맹견 제외, 제97조 제5항 제1호)', amount: '300만원 이하 벌금 → 2027. 10. 28.부터 500만원 이하 벌금(개정법 제97조 제4항 제1호의2)' },
      { what: '학대 사진·영상 판매·게시 (제97조 제5항 제2호)', amount: '300만원 이하 벌금 → 2027. 10. 28.부터 1년 이하 징역 또는 1천만원 이하 벌금(개정법 제97조 제3항 제1호)' },
    ],
    effective: '동물보호법 2026. 10. 27. 시행본 기준. 2026. 10. 27. 공포된 개정법(법률 제22119호)의 벌칙 강화는 2027. 10. 28. 시행 예정.',
    faq: [
      { q: '학대를 목격하면 어디에 신고해요?', a: '관할 시·군·구청 동물보호 담당 부서나 동물보호센터에 신고할 수 있어요. 신고한 사람의 신분은 법으로 보호돼요.' },
      { q: '유기하면 벌금이 오른다던데 언제부터예요?', a: '2026년 10월 27일 공포된 개정법에 따라 2027년 10월 28일부터 반려동물 유기는 500만원 이하 벌금으로 올라가요. 그 전까지는 300만원 이하예요.' },
      { q: '더위나 추위에 묶어 두는 것도 학대예요?', a: '네. 혹서·혹한에 방치해 다치게 하는 것도 동물보호법이 금지하는 학대예요(제10조 제2항). 최소한의 공간·먹이·위생·건강 관리를 하지 않아 다치거나 병들게 하는 것도 학대예요(제10조 제4항).' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2027. 10. 28.] 법률 제22119호 (시행 예정본)', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20271028&chrClsCd=010202&ancYnChk=0' },
      { org: '농림축산식품부 국가동물보호정보시스템', title: '구조가 필요한 동물 발견시 대처 요령', url: 'https://www.animal.go.kr/front/community/show.do?boardId=contents&seq=209&menuNo=1000000056' },
    ],
    related: ['dangerous-dogs', 'found-stray-pet'],
  },
  {
    slug: 'pet-remains',
    question: '반려동물이 죽으면 마당에 묻어도 되나요?',
    title: '반려동물이 죽었을 때 — 장례와 사체 처리 방법',
    lead: '마당에 묻으면 안 되는 이유, 합법적인 세 가지 방법, 사망 신고',
    answer: '아니요, 허가받은 처리시설이 아닌 곳에 묻거나 태우면 내 땅이라도 폐기물관리법 위반으로 100만원 이하 과태료가 나와요. 합법적인 방법은 허가받은 동물장묘업체에서 화장 등으로 보내기, 동물병원에서 숨졌다면 병원이 의료폐기물로 처리하기, 지자체 조례에 따라 생활폐기물(종량제 봉투 등)로 내놓기 세 가지예요. 등록한 강아지라면 30일 안에 사망 신고도 해야 해요.',
    description: '아니요, 허가받은 처리시설이 아닌 곳에 묻거나 태우면 내 땅이라도 폐기물관리법 위반으로 100만원 이하 과태료가 나와요. 합법적인 방법은 허가받은 동물장묘업체에서 화장 등으로 보내기, 동물병원에서 숨졌다면 병원이 의료폐기물로 처리하기, 지자체 조례에 따라 생활폐기…',
    keywords: ['반려동물 장례', '강아지 죽으면', '반려동물 화장', '강아지 사망 신고', '마당에 묻기'],
    body: 'law',
    points: [
      '법에서 동물 사체는 폐기물이고, 집에서 나오면 생활폐기물이에요(폐기물관리법 제2조 제1호·제2호).',
      '허가받은 동물장묘시설에서 처리하는 사체는 폐기물관리법을 적용하지 않아요(폐기물관리법 제3조 제1항 제9호).',
      '동물장묘업은 시·군·구의 허가를 받아야 하는 영업이에요. 허가받은 업체인지 국가동물보호정보시스템 「영업자 → 동물장묘업」에서 확인할 수 있어요(동물보호법 제69조 제1항 제4호, 찾기쉬운 생활법령).',
      '동물장묘시설에서는 화장, 건조장, 수분해장으로 처리할 수 있어요(찾기쉬운 생활법령).',
      '동물병원에서 숨진 경우 의료폐기물로 분류돼 병원이 직접 또는 위탁해서 처리해요(찾기쉬운 생활법령, 폐기물관리법 제2조 제5호).',
      '생활폐기물로 내놓을 땐 지자체 조례에 따라 생활쓰레기봉투 등에 넣어 배출해요(찾기쉬운 생활법령).',
      '허가·승인·신고된 폐기물처리시설이 아닌 곳에서 매립하거나 소각하면 안 돼요(폐기물관리법 제8조 제2항).',
      '아무 데나 버리면 경범죄 범칙금 5만원 또는 100만원 이하 과태료예요(찾기쉬운 생활법령, 폐기물관리법 제8조 제1항).',
      '등록한 강아지가 죽으면 30일 안에 사망(말소) 신고를 해야 하고, 국가동물보호정보시스템 「등록변경 신고하기」로 온라인 신고도 돼요(동물보호법 제15조 제2항 제2호, 시행령 제11조 제1항 제8호).',
    ],
    penalties: [
      { what: '허가 시설이 아닌 곳에 매립·소각 (폐기물관리법 제8조 제2항 → 제68조 제3항 제1호)', amount: '100만원 이하 과태료' },
      { what: '사체를 아무 곳에나 버림 (경범죄 처벌법·폐기물관리법 제8조 제1항)', amount: '범칙금 5만원 또는 100만원 이하 과태료' },
      { what: '등록견 사망 신고를 30일 안에 안 함 (동물보호법 제101조 제4항 제1호, 상한 50만원)', amount: '1차 10만원 / 2차 20만원 / 3차 이상 40만원' },
    ],
    effective: '폐기물관리법 2026. 11. 12. 시행본·동물보호법 2026. 10. 27. 시행본 기준.',
    faq: [
      { q: '내 땅이나 시골 밭에 묻는 것도 안 되나요?', a: '네. 폐기물관리법은 허가·승인·신고된 처리시설이 아닌 곳에서 묻는 걸 누구에게나 금지해서, 내 땅이어도 과태료 대상이에요.' },
      { q: '장례업체가 진짜 허가받은 곳인지 어떻게 알아요?', a: '국가동물보호정보시스템(animal.go.kr)의 영업자 메뉴에서 동물장묘업 허가 업체를 찾아볼 수 있어요.' },
      { q: '고양이가 죽었을 때도 신고해야 하나요?', a: '과태료가 붙는 사망 신고 의무는 등록대상동물인 강아지에게 있어요. 고양이는 법이 정한 등록대상동물이 아니라서 이 의무가 적용되지 않아요.' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '폐기물관리법 [시행 2026. 11. 12.] 법률 제21129호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=279797&efYd=20261112&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 찾기쉬운 생활법령정보', title: '반려동물이 죽으면 어떻게 해야 하나요? (반려견·반려묘 올바른 사체 처리 방법은?)', url: 'https://m.easylaw.go.kr/MOB/CsmInfoRetrieve.laf?csmSeq=1809&ccfNo=4&cciNo=1&cnpClsNo=1' },
      { org: '법제처 찾기쉬운 생활법령정보', title: '반려동물이 죽었습니다. 집 앞 마당에 묻어 주고 싶은데 괜찮은가요? (카드뉴스)', url: 'https://m.easylaw.go.kr/MOB/EasyCsmDetailRetrieve.laf?csmSeq=1809&easySeq=2771' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 [시행 2026. 10. 27.] 법률 제22119호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=291441&efYd=20261027&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [시행 2026. 6. 3.] 대통령령 제35570호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=271385&efYd=20260603&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '동물보호법 시행령 [별표 4] 과태료의 부과기준 (PDF)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=163619535&bylClsCd=110201' },
    ],
    related: ['dog-registration', 'dog-age-in-human-years'],
  },
  {
    slug: 'vet-fee-posting',
    question: '동물병원 진료비, 미리 알 수 있나요?',
    title: '동물병원 진료비 게시·사전 고지 제도',
    lead: '병원이 미리 게시해야 하는 진료비 항목, 수술 전 예상 비용 고지와 서면 동의',
    answer: '네. 모든 동물병원은 진찰료·입원비·주요 예방접종비·혈액검사(전혈구)·엑스선 비용을 병원 안과 홈페이지(운영하는 경우)에 게시해야 하고, 게시한 금액보다 더 받으면 안 돼요. 전신마취를 하는 수술이나 수혈 전에는 예상 진료비를 말로 알려 주고, 진단명·부작용 등을 설명한 뒤 서면 동의를 받아야 해요.',
    description: '네. 모든 동물병원은 진찰료·입원비·주요 예방접종비·혈액검사(전혈구)·엑스선 비용을 병원 안과 홈페이지(운영하는 경우)에 게시해야 하고, 게시한 금액보다 더 받으면 안 돼요.',
    keywords: ['동물병원 진료비', '진료비 게시', '동물병원 수술비 고지', '동물병원 비용'],
    body: 'law',
    points: [
      '게시 항목: 초진·재진 진찰료와 상담료, 입원비, 개 종합백신·고양이 종합백신·광견병·켄넬코프·개 코로나바이러스·인플루엔자 백신 접종비, 전혈구 검사비·판독료, 엑스선 촬영비·판독료, 그 밖에 장관이 고시한 항목(수의사법 시행규칙 제18조의3 제1항).',
      '그 병원에서 하지 않는 진료, 출장진료 전문병원의 진료비는 게시하지 않아도 돼요(같은 항 단서).',
      '게시 방법: 접수창구·진료실 등 보기 쉬운 곳에 책자·인쇄물·벽보로, 그리고 홈페이지가 있으면 홈페이지에도 올려야 해요. 홈페이지 첫 화면이나 배너는 진료비 화면으로 바로 연결돼야 해요(시행규칙 제18조의3 제2항, 2025. 7. 1. 개정).',
      '게시한 금액보다 더 받으면 안 돼요(수의사법 제20조 제2항).',
      '「수술등중대진료」는 전신마취를 하는 내부 장기·뼈·관절 수술과 전신마취를 하는 수혈이에요(시행규칙 제13조의2 제1항).',
      '중대진료 전에는 예상 진료비를 구두로 알려야 해요. 급하거나 진료 중 비용이 늘면 진료 뒤에 알리거나 바꿔 알릴 수 있어요(수의사법 제19조, 시행규칙 제18조의2).',
      '중대진료 전에는 진단명, 필요성·방법, 예상되는 후유증·부작용, 보호자가 지킬 일을 설명하고 서면 동의를 받아야 해요(수의사법 제13조의2).',
      '농림축산식품부는 게시된 진료비를 조사해 전국·시도·시군구별 최저·최고·평균·중간 비용을 농식품부 홈페이지에 공개할 수 있어요(수의사법 제20조의4, 시행규칙 제20조).',
    ],
    penalties: [
      { what: '중대진료 전 예상 진료비를 알리지 않음 (수의사법 제41조 제2항 제6호의2)', amount: '1차 30만원 / 2차 60만원 / 3차 이상 90만원' },
      { what: '진료비 미게시·초과 징수 → 시정명령(제30조 제3항)을 이행하지 않음 (제41조 제2항 제7호의2)', amount: '1차 30만원 / 2차 60만원 / 3차 이상 90만원' },
      { what: '중대진료 설명·서면 동의를 받지 않음 (제41조 제2항 제2호의2)', amount: '1차 30만원 / 2차 60만원 / 3차 이상 90만원' },
    ],
    effective: '서면 동의 2022. 7. 5. / 예상 진료비 고지·진료비 게시(수의사 2명 이상 병원) 2023. 1. 5. / 모든 동물병원 게시·예상 진료비 미고지 과태료 2024. 1. 5.',
    faq: [
      { q: '수술비도 미리 게시해야 하나요?', a: '수술비는 게시 의무 항목은 아니에요. 대신 전신마취를 하는 수술이나 수혈 전에는 예상 진료비를 말로 알려 줘야 해요.' },
      { q: '게시된 가격보다 더 받았어요.', a: '게시 금액을 넘겨 받는 건 수의사법 위반이에요. 이런 병원에는 농림축산식품부장관이나 시장·군수가 시정명령을 내리고, 따르지 않으면 과태료가 부과돼요.' },
      { q: '1인 동물병원도 해당돼요?', a: '네. 2024년 1월 5일부터 수의사가 1명인 병원까지 모든 동물병원이 진료비를 게시해야 해요.' },
    ],
    sources: [
      { org: '법제처 국가법령정보센터', title: '수의사법 [시행 2026. 11. 13.] 법률 제21623호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=285929&efYd=20261113&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '수의사법 시행규칙 [시행 2026. 4. 21.] 농림축산식품부령 제765호', url: 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=285617&efYd=20260421&chrClsCd=010202&ancYnChk=0' },
      { org: '법제처 국가법령정보센터', title: '수의사법 시행령 [별표 2] 과태료의 부과기준 (PDF, 개정 2022. 7. 4.)', url: 'https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=171188339&bylClsCd=110201' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '5일부터 동물수술 전 관리자 동의받아야…위반시 과태료 (2022. 7. 4.)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148903126' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '맹견 키우려면 허가 받아야…모든 동물병원은 진료비 사전 게시 (2024. 1. 10.)', url: 'https://m.korea.kr/news/policyNewsView.do?newsId=148924641&pWise=mSub&pWiseSub=C2' },
      { org: '대한민국 정책브리핑(농림축산식품부)', title: '농식품부 "동물병원 진료비 게시 의무 3월부터 집중 단속" (2024. 1. 17.)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148924837' },
    ],
    related: ['pet-symptom-vet-signs', 'dog-vaccine-schedule'],
  },
];

export function findGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
