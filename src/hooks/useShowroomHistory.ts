import { useCallback, useEffect, useRef } from 'react';
import type { NavSection } from '../components/Nav';

export type ShowroomHistoryLayer =
  | 'root'
  | 'stage'
  | 'section'
  | 'product'
  | 'size-guide'
  | 'bag'
  | 'checkout';

export type ShowroomModalLayer = 'size-guide' | 'product' | 'bag' | 'checkout';

export interface ShowroomHistorySnapshot {
  ttShowroom: true;
  entryId: number;
  depth: number;
  layer: ShowroomHistoryLayer;
  section: NavSection;
  selectedProductId: string | null;
  sizeGuideOpen: boolean;
  bagOpen: boolean;
  checkoutOpen: boolean;
  scrollY: number;
}

interface UseShowroomHistoryOptions {
  initialProductId?: string | null;
  getCurrentSection: () => NavSection;
  formatUrl?: (snapshot: ShowroomHistorySnapshot) => string;
  onApplySnapshot: (snapshot: ShowroomHistorySnapshot) => void;
  onRestoreSectionScroll: (snapshot: ShowroomHistorySnapshot) => void;
}

const SCROLL_RESET_THRESHOLD = 40;
const GESTURE_ACTIVATION_WINDOW_MS = 4500;

function getScrollStageThreshold(): number {
  return Math.max(360, Math.round(window.innerHeight * 0.45));
}

function hasActiveOverlay(
  snapshot: Pick<
    ShowroomHistorySnapshot,
    'selectedProductId' | 'sizeGuideOpen' | 'bagOpen' | 'checkoutOpen'
  >
): boolean {
  return Boolean(
    snapshot.selectedProductId ||
      snapshot.sizeGuideOpen ||
      snapshot.bagOpen ||
      snapshot.checkoutOpen
  );
}

/**
 * Synchronizes Thread Theory's virtual modal & section state with `window.history`
 * so browser / hardware Back buttons peel off active overlays and navigate back
 * through sections instead of closing the site.
 */
export function useShowroomHistory({
  initialProductId = null,
  getCurrentSection,
  formatUrl,
  onApplySnapshot,
  onRestoreSectionScroll,
}: UseShowroomHistoryOptions) {
  const nextEntryIdRef = useRef(1);
  const rootSnapshotRef = useRef<ShowroomHistorySnapshot>({
    ttShowroom: true,
    entryId: 1,
    depth: 0,
    layer: initialProductId ? 'product' : 'root',
    section: 'new-arrivals',
    selectedProductId: initialProductId,
    sizeGuideOpen: false,
    bagOpen: false,
    checkoutOpen: false,
    scrollY: 0,
  });

  const stackRef = useRef<ShowroomHistorySnapshot[]>([rootSnapshotRef.current]);
  const ignorePopCountRef = useRef(0);
  const lastGestureAtRef = useRef(-Infinity);
  const stageDismissedRef = useRef(false);
  const restoringStageRef = useRef(false);
  const suppressStageUntilRef = useRef(0);

  const getSectionRef = useRef(getCurrentSection);
  const formatUrlRef = useRef(formatUrl);
  const applyRef = useRef(onApplySnapshot);
  const restoreScrollRef = useRef(onRestoreSectionScroll);
  getSectionRef.current = getCurrentSection;
  formatUrlRef.current = formatUrl;
  applyRef.current = onApplySnapshot;
  restoreScrollRef.current = onRestoreSectionScroll;

  const resolveUrl = useCallback((snapshot: ShowroomHistorySnapshot): string => {
    if (formatUrlRef.current) return formatUrlRef.current(snapshot);
    return '/';
  }, []);

  const getTopSnapshot = useCallback((): ShowroomHistorySnapshot => {
    const stack = stackRef.current;
    return stack[stack.length - 1] ?? rootSnapshotRef.current;
  }, []);

  const stampScrollOnTop = useCallback(() => {
    const stack = stackRef.current;
    const top = stack[stack.length - 1];
    if (!top) return;
    const scrollY = Math.round(window.scrollY);
    if (top.scrollY === scrollY) return;
    const updated: ShowroomHistorySnapshot = { ...top, scrollY };
    stack[stack.length - 1] = updated;
    try {
      window.history.replaceState(updated, '', resolveUrl(updated));
    } catch {
      // Ignore restricted history contexts
    }
  }, [resolveUrl]);

  const pushSnapshot = useCallback(
    (
      layer: ShowroomHistoryLayer,
      patch: Partial<
        Omit<ShowroomHistorySnapshot, 'ttShowroom' | 'entryId' | 'depth' | 'layer'>
      >
    ) => {
      stampScrollOnTop();
      const top = getTopSnapshot();
      const next: ShowroomHistorySnapshot = {
        ttShowroom: true,
        entryId: ++nextEntryIdRef.current,
        depth: top.depth + 1,
        layer,
        section: patch.section ?? top.section,
        selectedProductId:
          patch.selectedProductId !== undefined ? patch.selectedProductId : top.selectedProductId,
        sizeGuideOpen:
          patch.sizeGuideOpen !== undefined ? patch.sizeGuideOpen : top.sizeGuideOpen,
        bagOpen: patch.bagOpen !== undefined ? patch.bagOpen : top.bagOpen,
        checkoutOpen:
          patch.checkoutOpen !== undefined ? patch.checkoutOpen : top.checkoutOpen,
        scrollY: patch.scrollY ?? Math.round(window.scrollY),
      };

      stackRef.current = [...stackRef.current, next];
      try {
        window.history.pushState(next, '', resolveUrl(next));
      } catch {
        // Ignore restricted history contexts
      }
      return next;
    },
    [getTopSnapshot, resolveUrl, stampScrollOnTop]
  );

  const replaceTopSnapshot = useCallback(
    (
      layer: ShowroomHistoryLayer | undefined,
      patch: Partial<Omit<ShowroomHistorySnapshot, 'ttShowroom' | 'entryId' | 'depth'>>
    ) => {
      const top = getTopSnapshot();
      const updated: ShowroomHistorySnapshot = {
        ...top,
        ...patch,
        layer: layer ?? top.layer,
        ttShowroom: true,
      };
      stackRef.current[stackRef.current.length - 1] = updated;
      try {
        window.history.replaceState(updated, '', resolveUrl(updated));
      } catch {
        // Ignore restricted history contexts
      }
      return updated;
    },
    [getTopSnapshot, resolveUrl]
  );

  const maybeArmStageGuard = useCallback(() => {
    const top = getTopSnapshot();
    if (
      top.depth !== 0 ||
      hasActiveOverlay(top) ||
      stageDismissedRef.current ||
      restoringStageRef.current ||
      performance.now() < suppressStageUntilRef.current
    ) {
      return;
    }
    if (window.scrollY <= getScrollStageThreshold()) return;

    const nativeActivation =
      (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation
        ?.isActive ?? false;
    const recentGesture =
      performance.now() - lastGestureAtRef.current < GESTURE_ACTIVATION_WINDOW_MS;
    if (!nativeActivation && !recentGesture) return;

    pushSnapshot('stage', {
      section: getSectionRef.current(),
      selectedProductId: null,
      sizeGuideOpen: false,
      bagOpen: false,
      checkoutOpen: false,
      scrollY: Math.round(window.scrollY),
    });
  }, [getTopSnapshot, pushSnapshot]);

  // Mount baseline history entry, scroll-stage listener, and popstate handler
  useEffect(() => {
    const prevScrollRestoration =
      'scrollRestoration' in window.history ? window.history.scrollRestoration : undefined;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const root = rootSnapshotRef.current;
    stackRef.current = [root];
    try {
      window.history.replaceState(root, '', resolveUrl(root));
    } catch {
      // Ignore restricted history contexts
    }

    const onUserGesture = () => {
      lastGestureAtRef.current = performance.now();
      maybeArmStageGuard();
    };

    const onScroll = () => {
      if (window.scrollY < SCROLL_RESET_THRESHOLD) {
        stageDismissedRef.current = false;
        restoringStageRef.current = false;
        suppressStageUntilRef.current = 0;
        return;
      }
      maybeArmStageGuard();
    };

    const onPopState = (event: PopStateEvent) => {
      const raw = event.state as Partial<ShowroomHistorySnapshot> | null;

      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        const expected = stackRef.current[stackRef.current.length - 1];
        if (raw?.ttShowroom && expected && raw.entryId === expected.entryId) {
          return;
        }
      }

      const prev = stackRef.current[stackRef.current.length - 1] ?? rootSnapshotRef.current;

      if (!raw || raw.ttShowroom !== true || typeof raw.depth !== 'number') {
        const safeRoot: ShowroomHistorySnapshot = {
          ttShowroom: true,
          entryId: ++nextEntryIdRef.current,
          depth: 0,
          layer: 'root',
          section: 'new-arrivals',
          selectedProductId: null,
          sizeGuideOpen: false,
          bagOpen: false,
          checkoutOpen: false,
          scrollY: 0,
        };
        stackRef.current = [safeRoot];
        applyRef.current(safeRoot);
        if (!hasActiveOverlay(prev) && window.scrollY > SCROLL_RESET_THRESHOLD) {
          stageDismissedRef.current = true;
          restoringStageRef.current = true;
          suppressStageUntilRef.current = performance.now() + 1800;
          restoreScrollRef.current(safeRoot);
        }
        return;
      }

      const incoming: ShowroomHistorySnapshot = {
        ttShowroom: true,
        entryId: raw.entryId ?? ++nextEntryIdRef.current,
        depth: Math.max(0, raw.depth),
        layer: raw.layer ?? 'root',
        section: raw.section ?? 'new-arrivals',
        selectedProductId: raw.selectedProductId ?? null,
        sizeGuideOpen: Boolean(raw.sizeGuideOpen),
        bagOpen: Boolean(raw.bagOpen),
        checkoutOpen: Boolean(raw.checkoutOpen),
        scrollY: typeof raw.scrollY === 'number' ? raw.scrollY : 0,
      };

      const nextStack = stackRef.current.slice(0, incoming.depth + 1);
      while (nextStack.length <= incoming.depth) {
        nextStack.push(incoming);
      }
      nextStack[incoming.depth] = incoming;
      stackRef.current = nextStack;

      if (incoming.depth === 0 && prev.depth > 0 && !hasActiveOverlay(prev)) {
        stageDismissedRef.current = true;
        restoringStageRef.current = true;
      }

      applyRef.current(incoming);

      if (!hasActiveOverlay(prev) && !hasActiveOverlay(incoming)) {
        suppressStageUntilRef.current = performance.now() + 1800;
        restoreScrollRef.current(incoming);
      }
    };

    window.addEventListener('pointerdown', onUserGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onUserGesture, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('pointerdown', onUserGesture, { capture: true });
      window.removeEventListener('keydown', onUserGesture, { capture: true });
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPopState);
      if (prevScrollRestoration && 'scrollRestoration' in window.history) {
        window.history.scrollRestoration = prevScrollRestoration;
      }
    };
  }, [maybeArmStageGuard, resolveUrl]);

  const openSection = useCallback(
    (section: NavSection) => {
      const top = getTopSnapshot();
      if (
        top.section === section &&
        !hasActiveOverlay(top) &&
        (top.layer === 'section' || (top.layer === 'root' && section === 'new-arrivals'))
      ) {
        return;
      }
      stageDismissedRef.current = false;
      pushSnapshot('section', {
        section,
        selectedProductId: null,
        sizeGuideOpen: false,
        bagOpen: false,
        checkoutOpen: false,
      });
    },
    [getTopSnapshot, pushSnapshot]
  );

  const openProduct = useCallback(
    (productId: string) => {
      const top = getTopSnapshot();
      pushSnapshot('product', {
        section: top.depth === 0 ? getSectionRef.current() : top.section,
        selectedProductId: productId,
        sizeGuideOpen: false,
        bagOpen: false,
        checkoutOpen: false,
      });
    },
    [getTopSnapshot, pushSnapshot]
  );

  const switchProduct = useCallback(
    (productId: string) => {
      const top = getTopSnapshot();
      if (top.layer === 'product' || top.layer === 'size-guide') {
        replaceTopSnapshot('product', {
          selectedProductId: productId,
          sizeGuideOpen: false,
        });
      }
    },
    [getTopSnapshot, replaceTopSnapshot]
  );

  const openSizeGuide = useCallback(() => {
    const top = getTopSnapshot();
    if (top.layer === 'size-guide' && top.sizeGuideOpen) return;
    pushSnapshot('size-guide', { sizeGuideOpen: true });
  }, [getTopSnapshot, pushSnapshot]);

  const openBag = useCallback(() => {
    const top = getTopSnapshot();
    if (top.layer === 'bag' && top.bagOpen) return;
    pushSnapshot('bag', {
      section: top.depth === 0 ? getSectionRef.current() : top.section,
      sizeGuideOpen: false,
      bagOpen: true,
      checkoutOpen: false,
    });
  }, [getTopSnapshot, pushSnapshot]);

  const proceedToCheckout = useCallback(() => {
    const top = getTopSnapshot();
    if (top.layer === 'bag') {
      replaceTopSnapshot('checkout', {
        bagOpen: false,
        checkoutOpen: true,
      });
      return;
    }
    pushSnapshot('checkout', {
      bagOpen: false,
      checkoutOpen: true,
    });
  }, [getTopSnapshot, pushSnapshot, replaceTopSnapshot]);

  const resetToShowroomRoot = useCallback(() => {
    const cleanRoot: ShowroomHistorySnapshot = {
      ttShowroom: true,
      entryId: ++nextEntryIdRef.current,
      depth: 0,
      layer: 'root',
      section: 'new-arrivals',
      selectedProductId: null,
      sizeGuideOpen: false,
      bagOpen: false,
      checkoutOpen: false,
      scrollY: 0,
    };
    stackRef.current = [cleanRoot];
    try {
      window.history.replaceState(cleanRoot, '', resolveUrl(cleanRoot));
    } catch {
      // Ignore restricted history contexts
    }
  }, [resolveUrl]);

  /**
   * Unwinds the active history entry when closing an overlay via an in-app
   * control (X, Escape, backdrop, "Return to Collection") so UI updates
   * immediately while keeping the history stack aligned without exiting.
   */
  const closeLayer = useCallback(
    (layer: ShowroomModalLayer, fallbackClose: () => void) => {
      const stack = stackRef.current;
      let targetIdx = -1;

      if (layer === 'product') {
        for (let i = stack.length - 1; i >= 1; i -= 1) {
          if (stack[i].layer === 'product' || stack[i].layer === 'size-guide') {
            targetIdx = i;
          } else {
            break;
          }
        }
      } else {
        for (let i = stack.length - 1; i >= 1; i -= 1) {
          if (stack[i].layer === layer) {
            targetIdx = i;
            break;
          }
        }
      }

      if (targetIdx <= 0) {
        // Direct-landed deep-linked /product/:id/ at depth 0: transition to showroom root cleanly
        if (layer === 'product' && stack[0]?.selectedProductId) {
          resetToShowroomRoot();
        }
        fallbackClose();
        return;
      }

      const delta = stack.length - targetIdx;
      const previous = stack[targetIdx - 1] ?? rootSnapshotRef.current;
      stackRef.current = stack.slice(0, targetIdx);
      applyRef.current(previous);

      ignorePopCountRef.current += 1;
      try {
        if (delta === 1) {
          window.history.back();
        } else {
          window.history.go(-delta);
        }
      } catch {
        ignorePopCountRef.current = Math.max(0, ignorePopCountRef.current - 1);
      }
    },
    [resetToShowroomRoot]
  );

  return {
    openSection,
    openProduct,
    switchProduct,
    openSizeGuide,
    openBag,
    proceedToCheckout,
    closeLayer,
    resetToShowroomRoot,
  };
}
