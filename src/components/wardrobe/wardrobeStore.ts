import * as THREE from 'three';
import { create } from 'zustand';
import { GARMENT_TYPE_CONFIG } from '../../config/garmentConfig';
import {
  ALCOVE_DIMENSIONS,
  detectAtlasTier,
  detectDprBounds,
  detectInitialQualityTier,
  WARDROBE_CAPSULES,
  WardrobeAtlasResolution,
  WardrobeQualityTier,
} from '../../config/wardrobeConfig';
import {
  WARDROBE_ITEMS,
  WardrobeCapsuleId,
  WardrobeFilterCategory,
  WardrobeItem,
} from '../../data/wardrobe';
import type {
  ItemRuntimePhysics,
  PullFeedbackState,
  RailKey,
  RailRuntimeState,
} from './wardrobeTypes';

function computePackedOffsets(
  items: WardrobeItem[],
  placement: 'upper-rail' | 'lower-rail'
): {
  offsets: Map<string, number>;
  minOffset: number;
  maxOffset: number;
  centeredSlotIndex: number;
} {
  const offsets = new Map<string, number>();
  if (items.length === 0) {
    return { offsets, minOffset: 0, maxOffset: 0, centeredSlotIndex: 0 };
  }

  const rawX: number[] = [];
  if (placement === 'lower-rail' && items.length <= 4) {
    // 4 bottoms evenly spaced & centered directly below upper rail
    const pitch = 0.84;
    for (let i = 0; i < items.length; i++) {
      rawX.push((i - (items.length - 1) * 0.5) * pitch);
    }
    items.forEach((it, i) => offsets.set(it.id, rawX[i]));
    return {
      offsets,
      minOffset: 0,
      maxOffset: 0,
      centeredSlotIndex: Math.floor(items.length / 2),
    };
  }

  let cursor = 0;
  for (let i = 0; i < items.length; i++) {
    const cfg = GARMENT_TYPE_CONFIG[items[i].type];
    const span = cfg.dimensions.totalSpanM;
    if (i === 0) {
      rawX.push(0);
    } else {
      const prevCfg = GARMENT_TYPE_CONFIG[items[i - 1].type];
      const prevSpan = prevCfg.dimensions.totalSpanM;
      const gap = Math.max(prevCfg.minGapM, cfg.minGapM);
      cursor += (prevSpan + span) * 0.5 + gap;
      rawX.push(cursor);
    }
  }

  // Center at slot 4 (05 / 09 or 05 / 10) when rail has >= 6 items so strictly <=5 fit visible window at rest
  const anchorIdx = items.length >= 6 ? Math.min(items.length - 1, 4) : Math.floor(items.length / 2);
  const centerBias = rawX[anchorIdx];

  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < items.length; i++) {
    const x = rawX[i] - centerBias;
    offsets.set(items[i].id, x);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  }

  // Allow smoothly dragging until outermost garments sit comfortably inside the inner rail
  const safeSpanHalf = ALCOVE_DIMENSIONS.railVisibleHalfSpan - 0.55;
  const maxOffset = Math.max(0, -minX - safeSpanHalf + 0.55);
  const minOffset = Math.min(0, -maxX + safeSpanHalf - 0.55);

  return { offsets, minOffset, maxOffset, centeredSlotIndex: anchorIdx };
}

function buildInitialPhysicsState() {
  const itemPhysics = new Map<string, ItemRuntimePhysics>();
  const rails = new Map<RailKey, RailRuntimeState>();

  for (const cap of WARDROBE_CAPSULES) {
    for (const tier of ['upper', 'lower'] as const) {
      const placement = tier === 'upper' ? 'upper-rail' : 'lower-rail';
      const railItems = WARDROBE_ITEMS.filter(
        (it) => it.capsule === cap.id && it.placement === placement
      );
      const { offsets, minOffset, maxOffset, centeredSlotIndex } = computePackedOffsets(
        railItems,
        placement
      );
      const key: RailKey = `${cap.id}:${tier}`;

      rails.set(key, {
        key,
        scrollOffset: 0,
        targetOffset: 0,
        velocity: 0,
        isDragging: false,
        minOffset,
        maxOffset,
        activeCount: railItems.length,
        centeredSlotIndex,
        itemIds: railItems.map((i) => i.id),
      });

      railItems.forEach((it, idx) => {
        const px = offsets.get(it.id) ?? 0;
        const physicalSpan = GARMENT_TYPE_CONFIG[it.type].dimensions.totalSpanM;
        itemPhysics.set(it.id, {
          id: it.id,
          capsule: it.capsule,
          placement: it.placement,
          hanger: it.hanger,
          slotIndex: idx,
          width: physicalSpan,
          packedX: px,
          targetPackedX: px,
          collisionOffsetX: 0,
          idlePhase: (idx * 1.73 + cap.alcoveX * 0.4) % (Math.PI * 2),
          angle: 0,
          velocity: 0,
          flipAngle: 0,
          hoverTurnY: 0,
          hoverBright: 1,
          neighborLeanZ: 0,
          rotLagY: 0,
          hoverLiftY: 0,
          hoverScale: 1,
          filterOrder: idx,
          filterActive: true,
          filterY: 0,
          filterOpacity: 1,
          isPulling: false,
          pullY: 0,
          pullZ: 0,
          pullTiltX: 0,
          detached: false,
          flyMode: 'none',
          flyT: 0,
          flyP0: new THREE.Vector3(),
          flyP1: new THREE.Vector3(),
          flyP2: new THREE.Vector3(),
        });
      });
    }

    const plinthItems = WARDROBE_ITEMS.filter(
      (it) => it.capsule === cap.id && it.placement === 'plinth'
    );
    const plinthSpacing = 0.72;
    plinthItems.forEach((it, idx) => {
      const px = (idx - (plinthItems.length - 1) * 0.5) * plinthSpacing;
      itemPhysics.set(it.id, {
        id: it.id,
        capsule: it.capsule,
        placement: 'plinth',
        hanger: 'folded',
        slotIndex: idx,
        width: GARMENT_TYPE_CONFIG[it.type].dimensions.totalSpanM,
        packedX: px,
        targetPackedX: px,
        collisionOffsetX: 0,
        idlePhase: idx * 0.9,
        angle: 0,
        velocity: 0,
        flipAngle: 0,
        hoverTurnY: 0,
        hoverBright: 1,
        neighborLeanZ: 0,
        rotLagY: 0,
        hoverLiftY: 0,
        hoverScale: 1,
        filterOrder: idx,
        filterActive: true,
        filterY: 0,
        filterOpacity: 1,
        isPulling: false,
        pullY: 0,
        pullZ: 0,
        pullTiltX: 0,
        detached: false,
        flyMode: 'none',
        flyT: 0,
        flyP0: new THREE.Vector3(),
        flyP1: new THREE.Vector3(),
        flyP2: new THREE.Vector3(),
      });
    });
  }

  return { itemPhysics, rails };
}

export interface WardrobeRuntimeRefs {
  scrollProgress: number;
  cameraX: number;
  cameraVelX: number;
  cameraSettling: boolean;
  isOnScreen: boolean;
  reducedMotion: boolean;
  hoveredId: string | null;
  flippedId: string | null;
  hoverPendingId: string | null;
  hoverTimerId: number | null;
  activeInspectId: string | null;
  activeCapsuleId: WardrobeCapsuleId;
  activeAlcoveIndex: number;
  itemPhysics: Map<string, ItemRuntimePhysics>;
  rails: Map<RailKey, RailRuntimeState>;
}

interface WardrobeStoreState {
  activeAlcoveIndex: number;
  activePill: 'all' | WardrobeCapsuleId;
  activeFilter: WardrobeFilterCategory;
  railCounterText: string;
  inspectedItem: WardrobeItem | null;
  isClosingInspection: boolean;
  pullFeedback: PullFeedbackState;

  // Quality scaling only (never changes behavior or timeline)
  atlasTier: WardrobeAtlasResolution;
  qualityTier: WardrobeQualityTier;
  dprBounds: [number, number];

  // Mutable 3D simulation store read cleanly inside useFrame via getState().runtime
  runtime: WardrobeRuntimeRefs;

  setScrollProgressMilestone: (p: number) => void;
  setActivePill: (pill: 'all' | WardrobeCapsuleId) => void;
  setActiveFilter: (filter: WardrobeFilterCategory) => void;
  setIsOnScreen: (visible: boolean) => void;
  setReducedMotion: (rm: boolean) => void;
  setQualityTier: (tier: WardrobeQualityTier) => void;
  refreshDeviceCaps: () => void;
  setRailCounterText: (txt: string) => void;
  setPullFeedback: (fb: PullFeedbackState) => void;
  setHoveredItemDebounced: (id: string | null, debounceMs: number) => void;
  toggleFlippedItem: (id: string) => void;
  openInspection: (item: WardrobeItem) => void;
  beginCloseInspection: () => void;
  finishCloseInspection: () => void;
}

const initialSim = buildInitialPhysicsState();

export const useWardrobeStore = create<WardrobeStoreState>((set, get) => ({
  activeAlcoveIndex: 0,
  activePill: 'nocturne',
  activeFilter: 'all',
  railCounterText: '05 / 09',
  inspectedItem: null,
  isClosingInspection: false,
  pullFeedback: {
    active: false,
    item: null,
    progress: 0,
    readyToDetach: false,
  },

  atlasTier: detectAtlasTier(),
  qualityTier: detectInitialQualityTier(),
  dprBounds: detectDprBounds(),

  runtime: {
    scrollProgress: 0,
    cameraX: WARDROBE_CAPSULES[0].alcoveX - 0.9,
    cameraVelX: 0,
    cameraSettling: false,
    isOnScreen: true,
    reducedMotion: false,
    hoveredId: null,
    flippedId: null,
    hoverPendingId: null,
    hoverTimerId: null,
    activeInspectId: null,
    activeCapsuleId: 'nocturne',
    activeAlcoveIndex: 0,
    itemPhysics: initialSim.itemPhysics,
    rails: initialSim.rails,
  },

  setScrollProgressMilestone: (p) => {
    const state = get();
    state.runtime.scrollProgress = p;

    let nextIdx = 0;
    let nextPill: 'all' | WardrobeCapsuleId = 'nocturne';
    if (p >= 0.905) {
      nextIdx = 2;
      nextPill = 'all';
    } else if (p >= 0.72) {
      nextIdx = 2;
      nextPill = 'kyoto';
    } else if (p >= 0.45) {
      nextIdx = 1;
      nextPill = 'cote';
    }

    const nextCapId = WARDROBE_CAPSULES[nextIdx].id;
    state.runtime.activeCapsuleId = nextCapId;
    state.runtime.activeAlcoveIndex = nextIdx;

    if (state.activeAlcoveIndex !== nextIdx || state.activePill !== nextPill) {
      const upperKey: RailKey = `${nextCapId}:upper`;
      const rail = state.runtime.rails.get(upperKey);
      const count = rail?.activeCount ?? 9;
      const curIdx = rail ? rail.centeredSlotIndex + 1 : 5;
      const pad = (n: number) => String(Math.max(1, n)).padStart(2, '0');
      set({
        activeAlcoveIndex: nextIdx,
        activePill: nextPill,
        railCounterText: `${pad(curIdx)} / ${pad(count)}`,
      });
    }
  },

  setActivePill: (pill) => {
    const idx =
      pill === 'kyoto' ? 2 : pill === 'cote' ? 1 : pill === 'all' ? get().activeAlcoveIndex : 0;
    get().runtime.activeCapsuleId = WARDROBE_CAPSULES[idx].id;
    get().runtime.activeAlcoveIndex = idx;
    set({ activePill: pill });
  },

  setActiveFilter: (filter) => {
    const rt = get().runtime;

    for (const cap of WARDROBE_CAPSULES) {
      for (const tier of ['upper', 'lower'] as const) {
        const placement = tier === 'upper' ? 'upper-rail' : 'lower-rail';
        const allRailItems = WARDROBE_ITEMS.filter(
          (i) => i.capsule === cap.id && i.placement === placement
        );
        const matching = allRailItems.filter(
          (i) => filter === 'all' || i.category === filter
        );
        const { offsets, minOffset, maxOffset, centeredSlotIndex } = computePackedOffsets(
          matching,
          placement
        );

        const railKey: RailKey = `${cap.id}:${tier}`;
        const rail = rt.rails.get(railKey);
        if (rail) {
          rail.minOffset = minOffset;
          rail.maxOffset = maxOffset;
          rail.activeCount = matching.length;
          rail.centeredSlotIndex = centeredSlotIndex;
          rail.scrollOffset = THREE.MathUtils.clamp(rail.scrollOffset, minOffset, maxOffset);
          rail.targetOffset = THREE.MathUtils.clamp(rail.targetOffset, minOffset, maxOffset);
        }

        let matchCounter = 0;
        let hideCounter = 0;
        for (const item of allRailItems) {
          const phys = rt.itemPhysics.get(item.id);
          if (!phys) continue;
          const isMatch = filter === 'all' || item.category === filter;
          phys.filterActive = isMatch;
          if (isMatch) {
            phys.targetPackedX = offsets.get(item.id) ?? 0;
            phys.filterOrder = matchCounter++;
          } else {
            phys.filterOrder = hideCounter++;
          }
        }
      }

      const plinthItems = WARDROBE_ITEMS.filter(
        (i) => i.capsule === cap.id && i.placement === 'plinth'
      );
      const matchingPlinth = plinthItems.filter(
        (i) => filter === 'all' || i.category === filter
      );
      const spacing = 0.72;
      let matchIdx = 0;
      let hideIdx = 0;
      for (const item of plinthItems) {
        const phys = rt.itemPhysics.get(item.id);
        if (!phys) continue;
        const isMatch = filter === 'all' || item.category === filter;
        phys.filterActive = isMatch;
        if (isMatch) {
          phys.targetPackedX = (matchIdx - (matchingPlinth.length - 1) * 0.5) * spacing;
          phys.filterOrder = matchIdx++;
        } else {
          phys.filterOrder = hideIdx++;
        }
      }
    }

    const activeCap = rt.activeCapsuleId;
    const activeRail = rt.rails.get(`${activeCap}:upper`);
    const total = activeRail?.activeCount ?? 0;
    const pad = (n: number) => String(n).padStart(2, '0');
    set({
      activeFilter: filter,
      railCounterText: total > 0 ? `${pad(Math.min(1, total))} / ${pad(total)}` : '00 / 00',
    });
  },

  setIsOnScreen: (visible) => {
    get().runtime.isOnScreen = visible;
  },

  setReducedMotion: (rm) => {
    get().runtime.reducedMotion = rm;
  },

  setQualityTier: (tier) => {
    if (get().qualityTier !== tier) {
      set({ qualityTier: tier });
    }
  },

  refreshDeviceCaps: () => {
    const nextAtlas = detectAtlasTier();
    const nextDpr = detectDprBounds();
    set({ atlasTier: nextAtlas, dprBounds: nextDpr });
  },

  setRailCounterText: (txt) => {
    if (get().railCounterText !== txt) {
      set({ railCounterText: txt });
    }
  },

  setPullFeedback: (fb) => {
    const prev = get().pullFeedback;
    if (
      prev.active !== fb.active ||
      prev.readyToDetach !== fb.readyToDetach ||
      prev.item?.id !== fb.item?.id ||
      Math.abs(prev.progress - fb.progress) > 0.04
    ) {
      set({ pullFeedback: fb });
    }
  },

  setHoveredItemDebounced: (id, debounceMs) => {
    const rt = get().runtime;
    if (rt.hoverTimerId !== null) {
      window.clearTimeout(rt.hoverTimerId);
      rt.hoverTimerId = null;
    }

    if (id === null) {
      rt.hoverPendingId = null;
      rt.hoveredId = null;
      return;
    }

    rt.hoverPendingId = id;
    rt.hoverTimerId = window.setTimeout(() => {
      rt.hoverTimerId = null;
      if (rt.hoverPendingId === id) {
        rt.hoveredId = id;
      }
    }, debounceMs);
  },

  toggleFlippedItem: (id) => {
    const rt = get().runtime;
    // Tapping/clicking another shirt un-flips previous automatically; tapping same shirt toggles
    rt.flippedId = rt.flippedId === id ? null : id;
  },

  openInspection: (item) => {
    const rt = get().runtime;
    rt.activeInspectId = item.id;
    const phys = rt.itemPhysics.get(item.id);
    if (phys) {
      phys.detached = true;
    }
    set({ inspectedItem: item, isClosingInspection: false });
  },

  beginCloseInspection: () => {
    set({ isClosingInspection: true });
  },

  finishCloseInspection: () => {
    const current = get().inspectedItem;
    const rt = get().runtime;
    rt.activeInspectId = null;
    if (current) {
      const phys = rt.itemPhysics.get(current.id);
      if (phys) {
        phys.flyMode = 'to-rail';
        phys.flyT = 0;
      }
    }
    set({ inspectedItem: null, isClosingInspection: false });
  },
}));
