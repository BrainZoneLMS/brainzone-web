import React, { useEffect, useState } from 'react';
import courseService from '../../api/course-service';
import { routeLoaders } from '../../utils/routePrefetch';

const INTRO_SEEN_KEY = 'bz_intro_seen_v1';
const INTRO_TOTAL_MS = 2020; // Kéo mở mượt suốt ~2s rồi gỡ khỏi DOM

const BRAND_LOGO_URL =
  'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png';

const PRELOAD_ROUTE_KEYS = [
  'home',
  'courses',
  'about',
  'courseDetail',
  'certificateVerify'
];

const hasSeenIntro = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

const markIntroSeen = () => {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(INTRO_SEEN_KEY, '1');
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
};

export default function IntroCurtain() {
  const [phase, setPhase] = useState(() => (hasSeenIntro() ? 'done' : 'ready')); // 'ready' | 'opening' | 'done'
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    if (phase === 'done') return undefined;

    // Đánh dấu ngay ở lần vào web đầu tiên để F5 không phát lại
    markIntroSeen();

    // Preload song song chunk route, API công khai & font chữ
    [
      ...PRELOAD_ROUTE_KEYS.map((key) => () => routeLoaders[key]?.()),
      () => courseService.getCategories(),
      () => courseService.getCourses({ page: 0, size: 9 }),
      () => (document.fonts?.ready ? document.fonts.ready : Promise.resolve())
    ].forEach((run) => {
      Promise.resolve().then(run).catch(() => {});
    });

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setPhase('done');
      return undefined;
    }

    // Bắt đầu kéo 2 tấm ngay ở frame kế tiếp để trượt đều suốt đủ 1s
    let raf2 = null;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setPhase('opening');
      });
    });

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, INTRO_TOTAL_MS);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  const isOpening = phase === 'opening';

  return (
    <div
      className={`bz-intro ${isOpening ? 'is-opening' : ''}`}
      aria-hidden="true"
    >
      {/* Tấm trái: Trắng tinh */}
      <div className="bz-intro-panel bz-intro-panel-left" />

      {/* Tấm phải: Hồng nhạt thương hiệu */}
      <div className="bz-intro-panel bz-intro-panel-right" />

      {/* Logo thương hiệu mờ dần khi 2 tấm tách ra */}
      <div className={`bz-intro-center ${isOpening ? 'is-hidden' : ''}`}>
        {!logoFailed ? (
          <img
            src={BRAND_LOGO_URL}
            alt=""
            className="bz-intro-logo"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <span className="bz-intro-wordmark">
            BRAIN<span className="text-[#E5382E]">ZONE</span>
          </span>
        )}
      </div>
    </div>
  );
}
