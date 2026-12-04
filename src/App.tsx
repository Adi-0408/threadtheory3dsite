import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { GarmentSize, PRODUCTS, Product } from './data/products';
import { WARDROBE_PRODUCTS } from './data/wardrobe';
import { GarmentGlobalDefs } from './components/Garment';
import { Preloader, SESSION_INTRO_KEY } from './components/Preloader';
import { Cursor, CursorMode } from './components/Cursor';
import { Nav, NavSection } from './components/Nav';
import { Rack } from './components/Rack';
import { CollectionShowcase } from './components/CollectionShowcase';
import { ProductView } from './components/ProductView';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { Checkout } from './components/Checkout';
import { Story } from './components/Story';
import { Lookbook } from './components/Lookbook';
import { Footer } from './components/Footer';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const BAG_STORAGE_KEY = 'thread-theory-bag-v1';

interface PersistedBagEntry {
  productId: string;
  size: GarmentSize;
  quantity: number;
}

function loadBagFromStorage(): BagItem[] {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed: PersistedBagEntry[] = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const hydrated: BagItem[] = [];
    for (const entry of parsed) {
      const product =
        WARDROBE_PRODUCTS.find((p) => p.id === entry.productId) ??
        PRODUCTS.find((p) => p.id === entry.productId);
      if (product && entry.quantity > 0) {
        hydrated.push({
          product,
          size: entry.size,
          quantity: Math.min(20, Math.max(1, entry.quantity)),
        });
      }
    }
    return hydrated;
  } catch {
    return [];
  }
}

export function App() {
  const [reducedMotion, setReducedMotion] = useState(false);

  // Intro session sequence state
  const [introPlayed, setIntroPlayed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_INTRO_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [introPhase, setIntroPhase] = useState<'logo' | 'rail' | 'hangers' | 'wordmark' | 'done'>(
    introPlayed ? 'done' : 'logo'
  );

  // Navigation & Rack Filtering (New Arrivals is the working interactive rack at top)
  const [activeSection, setActiveSection] = useState<NavSection>('new-arrivals');
  const [rackFilter, setRackFilter] = useState<'all' | 'new'>('new');
  const [activeRackIndex, setActiveRackIndex] = useState(1); // Centered on Riviera Bowling Shirt

  // Selected Product inspection state
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Shopping Bag & Checkout state (persisted in localStorage)
  const [bagItems, setBagItems] = useState<BagItem[]>(loadBagFromStorage);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Custom Cursor mode
  const [cursorMode, setCursorMode] = useState<CursorMode>('default');

  const lenisRef = useRef<Lenis | null>(null);

  // Respect prefers-reduced-motion media query dynamically
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Persist bag to localStorage whenever modified
  useEffect(() => {
    try {
      const payload: PersistedBagEntry[] = bagItems.map((i) => ({
        productId: i.product.id,
        size: i.size,
        quantity: i.quantity,
      }));
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage limits
    }
  }, [bagItems]);

  // Unified Lenis + GSAP ScrollTrigger setup across every device (syncTouch + normalizeScroll)
  useEffect(() => {
    if (reducedMotion) return;

    ScrollTrigger.normalizeScroll(true);

    const lenis = new Lenis({
      lerp: 0.1,
      syncTouch: true,
      syncTouchLerp: 0.075,
      touchMultiplier: 1.5,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.normalizeScroll(false);
    };
  }, [reducedMotion]);

  // Visible products on rack depending on Collection vs New Arrivals
  const displayedProducts = useMemo(() => {
    if (rackFilter === 'new') {
      return PRODUCTS.filter((p) => p.isNewArrival);
    }
    return PRODUCTS;
  }, [rackFilter]);

  // Track whether ProductView was opened from the filtered rack vs full shelves/story/lookbook
  const [inspectScope, setInspectScope] = useState<'rack' | 'all' | 'collection'>('rack');
  const [collectionInspectionList, setCollectionInspectionList] = useState<Product[]>(WARDROBE_PRODUCTS);

  const inspectionList = useMemo(
    () => inspectScope === 'rack' ? displayedProducts : inspectScope === 'collection' ? collectionInspectionList : PRODUCTS,
    [inspectScope, displayedProducts, collectionInspectionList]
  );

  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return WARDROBE_PRODUCTS.find((p) => p.id === selectedProductId) ?? PRODUCTS.find((p) => p.id === selectedProductId) ?? null;
  }, [selectedProductId]);

  const selectedProductIndex = useMemo(() => {
    if (!selectedProduct) return 0;
    const idx = inspectionList.findIndex((p) => p.id === selectedProduct.id);
    if (idx !== -1) return idx;
    return WARDROBE_PRODUCTS.findIndex((p) => p.id === selectedProduct.id);
  }, [selectedProduct, inspectionList]);

  // Pause Lenis scroll when modal overlays are open
  useEffect(() => {
    const anyModal = Boolean(selectedProduct || bagOpen || checkoutOpen);
    if (lenisRef.current) {
      if (anyModal) lenisRef.current.stop();
      else lenisRef.current.start();
    }
  }, [selectedProduct, bagOpen, checkoutOpen]);

  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  // Scroll spy for Story / Lookbook nav highlight (uses getBoundingClientRect + .pin-spacer safety)
  useEffect(() => {
    const computeActiveSection = () => {
      const sy = window.scrollY;
      setScrolledPastHero(sy > 40);
      if (selectedProduct) return;

      const collectionEl = document.getElementById('collection');
      const storyEl = document.getElementById('story');
      const lookbookRaw = document.getElementById('lookbook');
      const lookbookEl =
        lookbookRaw?.parentElement?.classList.contains('pin-spacer')
          ? lookbookRaw.parentElement
          : lookbookRaw;

      const threshold = window.innerHeight * 0.42;
      const lookbookTop = lookbookEl ? lookbookEl.getBoundingClientRect().top : Infinity;
      const storyTop = storyEl ? storyEl.getBoundingClientRect().top : Infinity;
      const collectionTop = collectionEl ? collectionEl.getBoundingClientRect().top : Infinity;

      if (lookbookTop <= threshold) {
        setActiveSection('lookbook');
      } else if (storyTop <= threshold) {
        setActiveSection('story');
      } else if (collectionTop <= threshold) {
        setActiveSection('collection');
      } else {
        setActiveSection('new-arrivals');
      }
    };

    computeActiveSection();
    window.addEventListener('scroll', computeActiveSection, { passive: true });
    window.addEventListener('resize', computeActiveSection, { passive: true });
    const lenis = lenisRef.current;
    lenis?.on('scroll', computeActiveSection);

    return () => {
      window.removeEventListener('scroll', computeActiveSection);
      window.removeEventListener('resize', computeActiveSection);
      lenis?.off('scroll', computeActiveSection);
    };
  }, [selectedProduct]);

  const scrollToElement = useCallback(
    (target: string | number) => {
      const resolveTarget = (t: string | number): HTMLElement | number | null => {
        if (typeof t === 'number') return t;
        const raw = document.querySelector<HTMLElement>(t);
        if (!raw) return null;
        if (t === '#lookbook' && raw.parentElement?.classList.contains('pin-spacer')) {
          return raw.parentElement;
        }
        return raw;
      };

      const resolved = resolveTarget(target);
      if (resolved === null) return;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(resolved, { duration: reducedMotion ? 0 : 1.15 });
      } else if (typeof resolved === 'number') {
        window.scrollTo({ top: resolved, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        resolved.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion]
  );

  const handleSelectSection = useCallback(
    (section: NavSection) => {
      if (selectedProductId) setSelectedProductId(null);

      if (section === 'new-arrivals') {
        setRackFilter('new');
        setActiveSection('new-arrivals');
        scrollToElement(0);
      } else if (section === 'collection') {
        setActiveSection('collection');
        scrollToElement('#collection');
      } else if (section === 'story') {
        setActiveSection('story');
        scrollToElement('#story');
      } else if (section === 'lookbook') {
        setActiveSection('lookbook');
        scrollToElement('#lookbook');
      }
    },
    [selectedProductId, scrollToElement]
  );

  const handleOpenProduct = useCallback(
    (product: Product, index?: number, scope: 'rack' | 'all' | 'collection' = 'all') => {
      setInspectScope(scope);
      if (typeof index === 'number') {
        setActiveRackIndex(index);
      } else {
        const idx = displayedProducts.findIndex((p) => p.id === product.id);
        if (idx !== -1) setActiveRackIndex(idx);
      }
      setSelectedProductId(product.id);
      setCursorMode('default');
    },
    [displayedProducts]
  );

  const handleNavigateProduct = useCallback(
    (dir: -1 | 1) => {
      const list = inspectionList.some((p) => p.id === selectedProductId)
        ? inspectionList
        : WARDROBE_PRODUCTS;
      const currentIdx = list.findIndex((p) => p.id === selectedProductId);
      const nextIdx = (currentIdx + dir + list.length) % list.length;
      setSelectedProductId(list[nextIdx].id);
      const rackIdx = displayedProducts.findIndex((p) => p.id === list[nextIdx].id);
      if (rackIdx !== -1) {
        setActiveRackIndex(rackIdx);
      }
    },
    [inspectionList, displayedProducts, selectedProductId]
  );

  const handleAddToBag = useCallback(
    (product: Product, size: GarmentSize, quantity: number) => {
      setBagItems((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.product.id === product.id && i.size === size
        );
        if (existingIdx !== -1) {
          return prev.map((item, idx) =>
            idx === existingIdx
              ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
              : item
          );
        }
        return [...prev, { product, size, quantity }];
      });
    },
    []
  );

  const handleUpdateQty = useCallback((productId: string, size: GarmentSize, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, size: GarmentSize) => {
    setBagItems((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.size === size))
    );
  }, []);

  const handleReplayIntro = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_INTRO_KEY);
    } catch {
      // Ignore
    }
    setSelectedProductId(null);
    scrollToElement(0);
    setIntroPhase('logo');
    setIntroPlayed(false);
  }, [scrollToElement]);

  const handleIntroComplete = useCallback(() => {
    setIntroPlayed(true);
    setIntroPhase('done');
  }, []);

  const bagTotalCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const isDarkNavTheme = Boolean(
    selectedProduct ? selectedProduct.theme.isDark : activeSection === 'lookbook'
  );

  return (
    <div className="min-h-screen bg-[#EFEDE8] text-[#141414] relative">
      {/* Shared SVG Filters & Chrome/Fabric Definitions */}
      <GarmentGlobalDefs />

      {/* Custom Architectural Pointer */}
      <Cursor
        mode={cursorMode}
        isDarkTheme={isDarkNavTheme && !bagOpen && !checkoutOpen}
        reducedMotion={reducedMotion}
      />

      {/* Opening Sequence (once per browser session, skippable) */}
      {!introPlayed && (
        <Preloader
          reducedMotion={reducedMotion}
          onPhaseChange={setIntroPhase}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Persistent Floating Header Navigation */}
      <Nav
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        bagCount={bagTotalCount}
        onOpenBag={() => setBagOpen(true)}
        isDarkTheme={isDarkNavTheme}
        isScrolled={scrolledPastHero}
        visible={introPhase === 'done' || Boolean(selectedProduct)}
        onCursorMode={(m) => setCursorMode(m)}
      />

      {/* Main Showroom Stage + Editorial Sections */}
      <main aria-hidden={Boolean(selectedProduct)}>
        <Rack
          products={displayedProducts}
          activeIndex={Math.min(activeRackIndex, Math.max(0, displayedProducts.length - 1))}
          onActiveIndexChange={setActiveRackIndex}
          onSelectProduct={(p, idx) => handleOpenProduct(p, idx, 'rack')}
          onQuickAdd={(product, size) => handleAddToBag(product, size, 1)}
          showNewBadge={rackFilter === 'new'}
          rackFilter={rackFilter}
          onToggleRackFilter={(nextFilter) => {
            setRackFilter(nextFilter);
            setActiveRackIndex(nextFilter === 'new' ? 1 : 1);
          }}
          isPaused={Boolean(selectedProduct || bagOpen || checkoutOpen)}
          introPhase={introPhase}
          reducedMotion={reducedMotion}
          onCursorMode={setCursorMode}
          onScrollToCollection={() => handleSelectSection('collection')}
        />

        <CollectionShowcase
          onSelectProduct={(product, list) => {
            setCollectionInspectionList(list);
            handleOpenProduct(product, undefined, 'collection');
          }}
          onQuickAdd={(product, size) => handleAddToBag(product, size, 1)}
          reducedMotion={reducedMotion}
          onCursorMode={setCursorMode}
        />

        <Story
          onSelectProduct={(p) => handleOpenProduct(p)}
          reducedMotion={reducedMotion}
          onCursorMode={setCursorMode}
        />

        <Lookbook
          onSelectProduct={(p) => handleOpenProduct(p)}
          reducedMotion={reducedMotion}
          onCursorMode={setCursorMode}
        />
      </main>

      <Footer
        onSelectSection={handleSelectSection}
        onReplayIntro={handleReplayIntro}
        onCursorMode={setCursorMode}
        reducedMotion={reducedMotion}
      />

      {/* Product Selection Inspection Experience */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductView
            product={selectedProduct}
            productIndex={selectedProductIndex}
            totalProducts={
              inspectionList.some((p) => p.id === selectedProduct.id)
                ? inspectionList.length
                : WARDROBE_PRODUCTS.length
            }
            onClose={() => setSelectedProductId(null)}
            onNavigate={handleNavigateProduct}
            onAddToBag={handleAddToBag}
            reducedMotion={reducedMotion}
            onCursorMode={setCursorMode}
          />
        )}
      </AnimatePresence>

      {/* Slide-out Shopping Bag Drawer (always layers cleanly above ProductView) */}
      <BagDrawer
        isOpen={bagOpen}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
        onCursorMode={setCursorMode}
      />

      {/* Demo Checkout Modal */}
      <Checkout
        isOpen={checkoutOpen}
        items={bagItems}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={() => setBagItems([])}
        onCursorMode={setCursorMode}
      />
    </div>
  );
}

export default App;
