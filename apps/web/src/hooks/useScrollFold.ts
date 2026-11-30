import { useCallback, useReducer, useRef } from 'react';
import { subscribePathname } from '@/lib/pathnameStore';

const SCROLL_THRESHOLD_PX = 8;
const TOP_EXPAND_PX = 48;
const FOLD_HOLD_MS = 320;

type FoldEvent = 'fold' | 'expand';

function foldReducer(_folded: boolean, event: FoldEvent): boolean {
  return event === 'fold';
}

export function useScrollFold() {
  const [folded, dispatch] = useReducer(foldReducer, false);
  const expandHandlerRef = useRef<(() => void) | null>(null);

  const ref = useCallback((containerEl: HTMLElement | null) => {
    if (!containerEl) {
      expandHandlerRef.current = null;

      return undefined;
    }

    dispatch('expand');

    let isFolded = false;
    let lastY = window.scrollY;
    let deltaSum = 0;
    let lockedUntil = 0;
    let pendingEvent: FoldEvent | null = null;
    let timerId: number | null = null;

    const clearPendingTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const commit = (event: FoldEvent) => {
      if ((event === 'fold') === isFolded) return;
      if (event === 'fold' && containerEl.querySelector(':focus-visible')) return;

      isFolded = event === 'fold';
      dispatch(event);
      lockedUntil = performance.now() + FOLD_HOLD_MS;
      deltaSum = 0;
    };

    const scheduleOrCommit = (event: FoldEvent) => {
      const now = performance.now();

      if (now >= lockedUntil) {
        clearPendingTimer();
        pendingEvent = null;
        commit(event);

        return;
      }

      pendingEvent = event;

      if (timerId === null) {
        timerId = window.setTimeout(() => {
          timerId = null;
          const next = pendingEvent;
          pendingEvent = null;

          if (next) commit(next);
        }, lockedUntil - now);
      }
    };

    const handleScroll = () => {
      const y = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

      if (y <= 0 || (maxScroll > 0 && y >= maxScroll - 2)) {
        if (y < TOP_EXPAND_PX) scheduleOrCommit('expand');
        lastY = y;
        deltaSum = 0;

        return;
      }

      const delta = y - lastY;
      lastY = y;

      if (Math.abs(delta) > window.innerHeight) {
        deltaSum = 0;

        return;
      }

      if (y < TOP_EXPAND_PX) {
        scheduleOrCommit('expand');

        return;
      }

      if ((delta > 0 && deltaSum < 0) || (delta < 0 && deltaSum > 0)) {
        deltaSum = delta;
      } else {
        deltaSum += delta;
      }

      if (deltaSum >= SCROLL_THRESHOLD_PX) {
        scheduleOrCommit('fold');
      } else if (deltaSum <= -SCROLL_THRESHOLD_PX) {
        scheduleOrCommit('expand');
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (isFolded && event.target instanceof Element && event.target.matches(':focus-visible')) {
        clearPendingTimer();
        pendingEvent = null;
        commit('expand');
      }
    };

    expandHandlerRef.current = () => {
      clearPendingTimer();
      pendingEvent = null;
      commit('expand');
    };

    const resetOnNavigate = () => {
      clearPendingTimer();
      pendingEvent = null;
      lastY = window.scrollY;
      deltaSum = 0;

      if (isFolded) commit('expand');
    };

    const unsubscribeRoute = subscribePathname(resetOnNavigate);
    window.addEventListener('scroll', handleScroll, { passive: true });
    containerEl.addEventListener('focusin', handleFocusIn);

    return () => {
      expandHandlerRef.current = null;
      clearPendingTimer();
      unsubscribeRoute();
      window.removeEventListener('scroll', handleScroll);
      containerEl.removeEventListener('focusin', handleFocusIn);
    };
  }, []);

  const expand = useCallback(() => {
    if (expandHandlerRef.current) {
      expandHandlerRef.current();
    } else {
      dispatch('expand');
    }
  }, []);

  return { folded, ref, expand };
}
