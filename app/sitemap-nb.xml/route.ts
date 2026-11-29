import { naverBingOnlyUrls } from '@/lib/searchScope';

/**
 * 네이버·빙 전용 사이트맵 — robots.txt에 적지 않는다(구글이 읽지 않게).
 * 네이버 서치어드바이저·빙 웹마스터에 이 주소를 직접 제출한다. 이유와 방식은 lib/searchScope.ts.
 */
export const revalidate = 86400;

export function GET() {
  // 크게 고칠 때 올린다(2026-11-30 개월별 몸무게·개월별·체중별 제목 손봄 + 품종 모아 보기 7장). lib/breedSeo UPDATED는 가이드의
  // 「마지막 확인」 날짜도 겸해서, 검색 제목만 고친 날에는 올리지 않고 여기만 올린다
  const lastmod = '2026-11-30';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${naverBingOnlyUrls()
  .map((u) => `<url><loc>${u.replace(/&/g, '&amp;')}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq></url>`)
  .join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
