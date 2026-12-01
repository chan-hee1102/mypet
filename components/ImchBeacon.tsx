'use client';
// imch 통계 창구(https://imch.app/api/e)로 방문·쿠팡 카드 클릭을 보낸다 — 픽 사이트 24곳과 같은 기준으로 imch 관리 화면에서 같이 보려고(2026-12-01 사장님 「마이펫도 똑같이」).
// 원본은 픽 사이트 components/Beacon.tsx(같이 고칠 것). 마이펫 자체 기록(components/VisitTracker → 마이펫 DB)은 그대로 두고 따로 보낸다.
// 사람만 센다: 실제 손 입력(isTrusted 포인터·휠·터치·키)이 있어야 방문 1건. 서버는 한국 IP·기기 시간대 Asia/Seoul·사람 표시(h=1)만 받고,
// IP·브라우저 정보 원문은 저장하지 않는다(그날만 쓰는 해시 값으로 같은 날 방문을 묶음 — 처리방침 1-⑤).
// 쿠팡 카드(data-track="쿠팡:<카드 id>")를 사람이 누르면 클릭 1건. 쿠키는 쓰지 않는다.
// 운영자 기기(localStorage mypet_owner — lib/owner, 관리 화면을 연 기기)는 보내지 않는다. imch 의 imch_owner 쿠키는 마이펫 주소엔 닿지 않기 때문.
// UTM: 처음 연 주소의 utm_source·utm_medium·utm_campaign 을 이 파일이 처음 실행될 때 잡아 그 탭의 첫 방문 기록에만 싣는다.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { OWNER_KEY } from '@/lib/owner';

const EP = 'https://imch.app/api/e';
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|google|yeti|daumoa|inspection/i;

function landingUtm(): { s: string; m?: string; c?: string } | undefined {
  try {
    const q = new URLSearchParams(location.search);
    const s = q.get('utm_source');
    if (!s) return undefined;
    const cut = (v: string | null) => (v ? v.slice(0, 80) : undefined);
    return { s: s.slice(0, 80), m: cut(q.get('utm_medium')), c: cut(q.get('utm_campaign')) };
  } catch {
    return undefined;
  }
}
const LANDING_UTM = typeof window === 'undefined' ? undefined : landingUtm();

function tz() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function send(body: Record<string, unknown>) {
  try {
    const s = JSON.stringify({ ...body, h: 1, z: tz() });
    if (navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([s], { type: 'text/plain' }))) return;
    fetch(EP, { method: 'POST', body: s, keepalive: true, mode: 'no-cors', credentials: 'include' }).catch(() => {});
  } catch {
    /* 기록 실패는 화면에 영향 없음 */
  }
}

function isOwner() {
  try {
    return localStorage.getItem(OWNER_KEY) === '1';
  } catch {
    return false;
  }
}

const SITE = 'mypet';

export function ImchBeacon() {
  const site = SITE;
  const path = usePathname();

  useEffect(() => {
    if (isOwner() || location.pathname.startsWith('/admin') || BOT.test(navigator.userAgent) || (navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    let done = false;
    const evs = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'] as const;
    const fire = (e: Event) => {
      if (done || !e.isTrusted || document.visibilityState !== 'visible') return;
      done = true;
      stop();
      let r: string | undefined;
      try {
        if (!sessionStorage.getItem('imch_r')) {
          sessionStorage.setItem('imch_r', '1');
          r = document.referrer;
        }
      } catch {
        r = document.referrer;
      }
      send({ s: site, k: 'view', p: location.pathname, r, u: r === undefined ? undefined : LANDING_UTM, m: matchMedia('(pointer: coarse)').matches });
    };
    const stop = () => evs.forEach((e) => removeEventListener(e, fire));
    evs.forEach((e) => addEventListener(e, fire, { passive: true }));
    return stop;
  }, [path, site]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted || isOwner()) return;
      const a = (e.target as Element | null)?.closest?.('a[data-track^="쿠팡:"]');
      if (!a) return;
      send({ s: site, k: 'click', p: location.pathname, t: (a.getAttribute('data-track') || '').slice(3) });
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('auxclick', onClick, true);
    };
  }, [site]);

  return null;
}
