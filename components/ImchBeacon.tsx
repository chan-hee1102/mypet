'use client';
// imch 통계 창구(https://imch.app/api/e)로 방문·쿠팡 카드 클릭을 보낸다 — 픽 사이트 24곳과 같은 기준으로 imch 관리 화면에서 같이 보려고(2026-12-01 사장님 「마이펫도 똑같이」).
// 원본은 픽 사이트 components/Beacon.tsx(같이 고칠 것). 마이펫 자체 기록(components/VisitTracker → 마이펫 DB)은 그대로 두고 따로 보낸다.
// 사람만 센다: 실제 손 입력(isTrusted 포인터·휠·터치·키)이 있어야 방문 1건. 서버는 한국 IP·기기 시간대 Asia/Seoul·사람 표시(h=1)만 받고,
// IP·브라우저 정보 원문은 저장하지 않는다(그날만 쓰는 해시 값으로 같은 날 방문을 묶음 — 처리방침 1-⑤).
// 쿠팡 카드(data-track="쿠팡:<카드 id>")를 사람이 누르면 클릭 1건. 쿠키는 쓰지 않는다.
// 운영자 기기(localStorage mypet_owner — lib/owner, 관리 화면을 연 기기)는 보내지 않는다. imch 의 imch_owner 쿠키는 마이펫 주소엔 닿지 않기 때문.
// UTM: 처음 연 주소의 utm_source·utm_medium·utm_campaign 을 이 파일이 처음 실행될 때 잡아 그 탭의 첫 방문 기록에만 싣는다.
// 머문 시간·스크롤(2026-12-02): 방문으로 센 화면마다 「실제로 보고 있던 시간」(화면이 보이고 마지막 손 입력 뒤 60초 안인 동안, 5초 단위, 최대 30분)과
// 가장 깊이 본 위치(화면 아래 끝 ÷ 페이지 높이, %)를 잰다. 다른 페이지로 옮기거나 탭을 가리거나 닫을 때 그때까지의 누적값을 k=stay 로 보낸다 —
// 같은 화면은 같은 pv(무작위 값)라 서버가 한 줄로 덮어쓴다. 방문으로 세지 않은 화면(손 입력 없음)은 보내지 않는다.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { OWNER_KEY } from '@/lib/owner';

const EP = 'https://imch.app/api/e';
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|google|yeti|daumoa|inspection/i;
const TICK_MS = 5_000;   // 머문 시간 단위
const IDLE_MS = 60_000;  // 마지막 손 입력 뒤 이만큼 지나면 「자리 비움」 — 시간을 더하지 않는다
const MAX_SEC = 1800;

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

/** 화면 하나에 붙이는 무작위 값(8~24자 소문자·숫자) — 사람을 가리키지 않고 같은 화면의 여러 보냄을 한 줄로 묶을 뿐 */
function newPv() {
  try {
    const a = crypto.getRandomValues(new Uint32Array(3));
    return Array.from(a, (n) => n.toString(36)).join('').slice(0, 20).padEnd(8, '0');
  } catch {
    return (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20).padEnd(8, '0');
  }
}

/** 지금까지 본 깊이 — 화면 아래 끝이 페이지 높이의 몇 % 인가(페이지가 화면보다 짧으면 100) */
function seenPct() {
  const h = document.documentElement.scrollHeight;
  if (!h) return 0;
  return Math.max(0, Math.min(100, Math.round(((scrollY + innerHeight) / h) * 100)));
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
    const p = location.pathname;
    const mobile = matchMedia('(pointer: coarse)').matches;
    let done = false;        // 방문으로 셌나
    const pv = newPv();
    let secs = 0, depth = 0, lastInput = 0, sentSecs = -1, sentDepth = -1;
    const evs = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'] as const;

    const flush = () => {
      if (!done || (secs === sentSecs && depth === sentDepth)) return;
      sentSecs = secs;
      sentDepth = depth;
      send({ s: site, k: 'stay', p, v: pv, d: secs, y: depth, m: mobile });
    };
    const onInput = (e: Event) => {
      if (!e.isTrusted) return;
      lastInput = Date.now();
      if (!done) fire();
    };
    const onScroll = () => {
      const d = seenPct();
      if (d > depth) depth = d;
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    const fire = () => {
      if (document.visibilityState !== 'visible') return;
      done = true;
      depth = Math.max(depth, seenPct());
      let r: string | undefined;
      try {
        if (!sessionStorage.getItem('imch_r')) {
          sessionStorage.setItem('imch_r', '1');
          r = document.referrer;
        }
      } catch {
        r = document.referrer;
      }
      send({ s: site, k: 'view', p, r, u: r === undefined ? undefined : LANDING_UTM, m: mobile });
    };
    const tick = setInterval(() => {
      if (done && document.visibilityState === 'visible' && Date.now() - lastInput < IDLE_MS) secs = Math.min(MAX_SEC, secs + TICK_MS / 1000);
    }, TICK_MS);

    evs.forEach((e) => addEventListener(e, onInput, { passive: true }));
    addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onHide);
    addEventListener('pagehide', flush);
    return () => {
      // 다른 페이지로 옮길 때(또는 화면이 사라질 때) — 이 화면의 마지막 값을 보낸다
      flush();
      clearInterval(tick);
      evs.forEach((e) => removeEventListener(e, onInput));
      removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onHide);
      removeEventListener('pagehide', flush);
    };
  }, [path, site]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // auxclick 은 가운데 단추(새 탭)만 — 오른쪽 단추(메뉴 열기·링크 복사)는 쿠팡으로 가지 않으므로 세지 않는다(2026-12-02)
      if (!e.isTrusted || (e.type === 'auxclick' && e.button !== 1) || isOwner()) return;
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
