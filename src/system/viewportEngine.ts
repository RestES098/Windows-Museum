/**
 * Phase 5M: Auto-Adaptive Viewport, Touch, Keyboard & Browser/WebView Intelligence Engine
 * - Central reactive React Context (`<ViewportProvider>` + `useViewport()` + `getViewportSnapshot()`)
 * - Computes live tier, orientation, coarse pointer, browser family, in-app WebView flags,
 *   and `visualViewport` virtual keyboard inset (RAF-throttled).
 * - Syncs CSS custom properties `--wm-vh`, `--wm-kb-inset`, `--wm-safe-top`, `--wm-safe-bottom`
 *   plus `data-viewport-tier` and `data-touch-primary` on `document.documentElement`.
 * - SSR-safe and cleans up all event listeners cleanly on unmount.
 */
import React, { createContext, useContext, useEffect, useState } from 'react';

export type ViewportTier =
  | 'phone-compact'
  | 'phone'
  | 'phablet-landscape'
  | 'tablet-foldable'
  | 'desktop';

export type BrowserFamily =
  | 'ios-safari'
  | 'android-chrome'
  | 'samsung-internet'
  | 'firefox-mobile'
  | 'inapp-linkedin'
  | 'inapp-instagram'
  | 'inapp-telegram'
  | 'other-mobile'
  | 'desktop';

export interface ViewportState {
  visualWidth: number;
  visualHeight: number;
  keyboardInset: number;
  tier: ViewportTier;
  isCompactViewport: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouchPrimary: boolean;
  orientation: 'portrait' | 'landscape';
  browserFamily: BrowserFamily;
  isInAppWebView: boolean;
}

function detectBrowserFamily(): { family: BrowserFamily; isInApp: boolean } {
  if (typeof navigator === 'undefined') return { family: 'desktop', isInApp: false };
  const ua = navigator.userAgent || '';
  if (/LinkedInApp/i.test(ua)) return { family: 'inapp-linkedin', isInApp: true };
  if (/Instagram/i.test(ua)) return { family: 'inapp-instagram', isInApp: true };
  if (/Telegram/i.test(ua) || /TGAndroid|TGiOS/i.test(ua)) {
    return { family: 'inapp-telegram', isInApp: true };
  }
  if (/FBAN|FBAV|FB_IAB|Line\//i.test(ua)) return { family: 'other-mobile', isInApp: true };
  if (/SamsungBrowser/i.test(ua)) return { family: 'samsung-internet', isInApp: false };
  if (/FxiOS|Firefox.*Mobile|Android.*Firefox/i.test(ua)) {
    return { family: 'firefox-mobile', isInApp: false };
  }
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  if (isIOS && /CriOS/i.test(ua)) return { family: 'android-chrome', isInApp: false };
  if (isIOS && /Safari/i.test(ua)) return { family: 'ios-safari', isInApp: false };
  if (isAndroid && /Chrome/i.test(ua)) return { family: 'android-chrome', isInApp: false };
  if (isIOS || isAndroid || /Mobile/i.test(ua)) return { family: 'other-mobile', isInApp: false };
  return { family: 'desktop', isInApp: false };
}

function computeTier(
  width: number,
  height: number,
  isTouch: boolean,
): ViewportTier {
  if (width >= 1100) return 'desktop';
  if (width >= 820) return 'tablet-foldable';
  if (width >= 640 || (isTouch && width > height && height < 500)) {
    return 'phablet-landscape';
  }
  if (width >= 390) return 'phone';
  return 'phone-compact';
}

export function getViewportSnapshot(): ViewportState {
  if (typeof window === 'undefined') {
    return {
      visualWidth: 1280,
      visualHeight: 800,
      keyboardInset: 0,
      tier: 'desktop',
      isCompactViewport: false,
      isTablet: false,
      isDesktop: true,
      isTouchPrimary: false,
      orientation: 'landscape',
      browserFamily: 'desktop',
      isInAppWebView: false,
    };
  }

  const vv = window.visualViewport;
  const visualWidth = Math.round(vv?.width ?? window.innerWidth);
  const visualHeight = Math.round(vv?.height ?? window.innerHeight);
  const rawKb = vv ? Math.round(window.innerHeight - vv.height - vv.offsetTop) : 0;
  const keyboardInset = rawKb > 100 ? rawKb : 0;
  const isTouchPrimary = Boolean(
    window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  );
  const tier = computeTier(visualWidth, visualHeight, isTouchPrimary);
  const orientation: 'portrait' | 'landscape' =
    visualWidth >= visualHeight ? 'landscape' : 'portrait';
  const { family: browserFamily, isInApp: isInAppWebView } = detectBrowserFamily();

  return {
    visualWidth,
    visualHeight,
    keyboardInset,
    tier,
    isCompactViewport: visualWidth < 768,
    isTablet: visualWidth >= 768 && visualWidth < 1100,
    isDesktop: visualWidth >= 1100,
    isTouchPrimary,
    orientation,
    browserFamily,
    isInAppWebView,
  };
}

function syncRootCssVars(state: ViewportState): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--wm-vh', `${state.visualHeight}px`);
  root.style.setProperty('--wm-kb-inset', `${state.keyboardInset}px`);
  root.style.setProperty('--wm-safe-top', 'env(safe-area-inset-top, 0px)');
  root.style.setProperty('--wm-safe-bottom', 'env(safe-area-inset-bottom, 0px)');
  root.setAttribute('data-viewport-tier', state.tier);
  root.setAttribute('data-touch-primary', state.isTouchPrimary ? 'true' : 'false');
}

const ViewportContext = createContext<ViewportState>(getViewportSnapshot());

export const ViewportProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ViewportState>(() => {
    const snap = getViewportSnapshot();
    syncRootCssVars(snap);
    return snap;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const next = getViewportSnapshot();
        syncRootCssVars(next);
        setState((prev) => {
          if (
            prev.visualWidth === next.visualWidth &&
            prev.visualHeight === next.visualHeight &&
            prev.keyboardInset === next.keyboardInset &&
            prev.tier === next.tier &&
            prev.orientation === next.orientation &&
            prev.isTouchPrimary === next.isTouchPrimary &&
            prev.browserFamily === next.browserFamily
          ) {
            return prev;
          }
          return next;
        });
      });
    };

    schedule();
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', schedule, { passive: true });
    vv?.addEventListener('scroll', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);
    };
  }, []);

  return React.createElement(ViewportContext.Provider, { value: state }, children);
};

export function useViewport(): ViewportState {
  return useContext(ViewportContext);
}
