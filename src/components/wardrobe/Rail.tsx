import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  ALCOVE_DIMENSIONS,
  FILTER_CONFIG,
  PENDULUM_PHYSICS,
  PULL_INTERACTION_CONFIG,
  QUALITY_TIER_SETTINGS,
  RAIL_DRAG_CONFIG,
} from '../../config/wardrobeConfig';
import type { WardrobeCapsuleId } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { getBrushedSteelMaps } from './garmentMaterials';
import { useWardrobeStore } from './wardrobeStore';
import type { RailKey } from './wardrobeTypes';

interface RailProps {
  capsuleId: WardrobeCapsuleId;
  tier: 'upper' | 'lower';
  alcoveX: number;
  onCursorMode: (mode: CursorMode) => void;
}

function createEdgeVignetteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, 'rgba(9,9,11,0.96)');
    grad.addColorStop(0.55, 'rgba(9,9,11,0.68)');
    grad.addColorStop(1, 'rgba(9,9,11,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Architectural brushed-steel rail (strictly horizontal at all times):
 * - Unified pointer-event horizontal drag, 8px direction lock, touch-action toggling
 * - 5-sample velocity tracker + 0.92 60fps inertia + rubber-band ends + soft snap
 * - Semi-implicit Euler spring pendulum physics with camera/drag impulses & neighbor hover avoidance
 */
export const Rail: React.FC<RailProps> = ({ capsuleId, tier, alcoveX, onCursorMode }) => {
  const { gl, invalidate } = useThree();
  const railKey: RailKey = `${capsuleId}:${tier}`;
  const isUpper = tier === 'upper';
  const railY = isUpper ? ALCOVE_DIMENSIONS.upperRailY : ALCOVE_DIMENSIONS.lowerRailY;
  const railZ = isUpper ? ALCOVE_DIMENSIONS.upperRailZ : ALCOVE_DIMENSIONS.lowerRailZ;
  const railHalfLen = ALCOVE_DIMENSIONS.railVisibleHalfSpan;

  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  const steelMaps = useMemo(() => getBrushedSteelMaps(), []);
  const vignetteTex = useMemo(() => createEdgeVignetteTexture(), []);

  const dragRef = useRef<{
    active: boolean;
    locked: 'undecided' | 'rail-drag' | 'page-scroll';
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    samples: Array<{ vx: number; t: number }>;
  }>({
    active: false,
    locked: 'undecided',
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    samples: [],
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const store = useWardrobeStore.getState();
    const rail = store.runtime.rails.get(railKey);
    if (!rail) return;

    dragRef.current = {
      active: true,
      locked: 'undecided',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      samples: [],
    };
  };

  useEffect(() => {
    const canvasEl = gl.domElement;

    const releaseCanvasGesture = () => {
      const dr = dragRef.current;
      canvasEl.style.touchAction = 'pan-y';
      if (dr.pointerId !== null) {
        try {
          if (canvasEl.hasPointerCapture?.(dr.pointerId)) {
            canvasEl.releasePointerCapture(dr.pointerId);
          }
        } catch {
          // Ignore synthetic release errors
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr.active) return;

      const store = useWardrobeStore.getState();
      const rail = store.runtime.rails.get(railKey);
      if (!rail) return;

      if (dr.locked === 'undecided') {
        const dxTot = e.clientX - dr.startX;
        const dyTot = e.clientY - dr.startY;
        const dist = Math.hypot(dxTot, dyTot);
        if (dist < PULL_INTERACTION_CONFIG.directionLockPx) return;

        if (Math.abs(dxTot) >= Math.abs(dyTot) * 0.9) {
          dr.locked = 'rail-drag';
          rail.isDragging = true;
          rail.velocity = 0;
          canvasEl.style.touchAction = 'none';
          try {
            if (dr.pointerId !== null) canvasEl.setPointerCapture(dr.pointerId);
          } catch {
            // Ignore synthetic events
          }
        } else {
          dr.locked = 'page-scroll';
          dr.active = false;
          releaseCanvasGesture();
          return;
        }
      }

      if (dr.locked !== 'rail-drag') return;
      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const stepX = e.clientX - dr.lastX;
      dr.lastX = e.clientX;
      const dxWorld = stepX * 0.009;

      const rawNext = rail.scrollOffset + dxWorld;
      if (rawNext > rail.maxOffset) {
        rail.scrollOffset =
          rail.maxOffset +
          Math.min(
            RAIL_DRAG_CONFIG.overdragMaxWorld,
            (rawNext - rail.maxOffset) * RAIL_DRAG_CONFIG.rubberBandFactor
          );
      } else if (rawNext < rail.minOffset) {
        rail.scrollOffset =
          rail.minOffset +
          Math.max(
            -RAIL_DRAG_CONFIG.overdragMaxWorld,
            (rawNext - rail.minOffset) * RAIL_DRAG_CONFIG.rubberBandFactor
          );
      } else {
        rail.scrollOffset = rawNext;
      }

      const prev = dr.samples[dr.samples.length - 1];
      const dtSec = prev ? Math.max(0.008, (now - prev.t) / 1000) : 0.016;
      const instVel = dxWorld / dtSec;
      dr.samples.push({ vx: instVel, t: now });
      if (dr.samples.length > RAIL_DRAG_CONFIG.velocitySampleCount) {
        dr.samples.shift();
      }
      rail.velocity = instVel;
      onCursorMode('drag');
      invalidate();
    };

    const onPointerUp = () => {
      const dr = dragRef.current;
      if (!dr.active) return;
      dr.active = false;
      const wasDrag = dr.locked === 'rail-drag';
      dr.locked = 'undecided';
      releaseCanvasGesture();

      const rail = useWardrobeStore.getState().runtime.rails.get(railKey);
      if (rail && wasDrag) {
        rail.isDragging = false;
        if (dr.samples.length > 0) {
          const avgVel = dr.samples.reduce((s, p) => s + p.vx, 0) / dr.samples.length;
          rail.velocity = THREE.MathUtils.clamp(avgVel, -14, 14);
        }
      }
      onCursorMode('default');
    };

    const onTouchMoveGuard = (e: TouchEvent) => {
      const dr = dragRef.current;
      if (!dr.active || e.touches.length !== 1) return;
      if (dr.locked === 'rail-drag') {
        if (e.cancelable) e.preventDefault();
      } else if (dr.locked === 'undecided') {
        const t = e.touches[0];
        const dx = Math.abs(t.clientX - dr.startX);
        const dy = Math.abs(t.clientY - dr.startY);
        if (dx > dy * 0.9 && dx > 2) {
          if (e.cancelable) e.preventDefault();
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvasEl.addEventListener('touchmove', onTouchMoveGuard, { passive: false });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvasEl.removeEventListener('touchmove', onTouchMoveGuard);
    };
  }, [gl, invalidate, onCursorMode, railKey]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(PENDULUM_PHYSICS.maxDelta, rawDelta);
    const store = useWardrobeStore.getState();
    const rt = store.runtime;
    const rail = rt.rails.get(railKey);
    if (!rail) return;

    if (!rail.isDragging) {
      const friction = Math.pow(RAIL_DRAG_CONFIG.inertiaFriction60fps, dt * 60);
      rail.scrollOffset += rail.velocity * dt;
      rail.velocity *= friction;

      if (rail.scrollOffset > rail.maxOffset) {
        rail.scrollOffset = THREE.MathUtils.damp(rail.scrollOffset, rail.maxOffset, 12, dt);
        rail.velocity *= 0.65;
      } else if (rail.scrollOffset < rail.minOffset) {
        rail.scrollOffset = THREE.MathUtils.damp(rail.scrollOffset, rail.minOffset, 12, dt);
        rail.velocity *= 0.65;
      } else if (
        Math.abs(rail.velocity) < RAIL_DRAG_CONFIG.snapVelocityThreshold &&
        rail.activeCount > 0 &&
        rail.maxOffset > rail.minOffset
      ) {
        let bestTarget = rail.scrollOffset;
        let minDist = Infinity;
        for (const id of rail.itemIds) {
          const phys = rt.itemPhysics.get(id);
          if (!phys || !phys.filterActive || phys.detached) continue;
          const distToCenter = Math.abs(phys.packedX + rail.scrollOffset);
          if (distToCenter < minDist) {
            minDist = distToCenter;
            bestTarget = THREE.MathUtils.clamp(-phys.packedX, rail.minOffset, rail.maxOffset);
          }
        }
        rail.scrollOffset = THREE.MathUtils.damp(rail.scrollOffset, bestTarget, 6, dt);
      }
    }

    const activeItems: Array<NonNullable<ReturnType<typeof rt.itemPhysics.get>>> = [];
    for (const id of rail.itemIds) {
      const phys = rt.itemPhysics.get(id);
      if (!phys) continue;

      const targetFilterY = phys.filterActive ? 0 : FILTER_CONFIG.slideDownY;
      const targetFilterOp = phys.filterActive ? 1 : 0;
      const staggerSpeed = Math.max(7.5, 16 - phys.filterOrder * 0.75);
      phys.filterY = THREE.MathUtils.damp(phys.filterY, targetFilterY, staggerSpeed, dt);
      phys.filterOpacity = THREE.MathUtils.damp(phys.filterOpacity, targetFilterOp, staggerSpeed, dt);

      phys.packedX = THREE.MathUtils.damp(phys.packedX, phys.targetPackedX, 8.5, dt);
      phys.collisionOffsetX = THREE.MathUtils.damp(phys.collisionOffsetX, 0, 10, dt);

      if (phys.filterActive && !phys.detached) {
        activeItems.push(phys);
      }

      if (phys.detached || !phys.filterActive) continue;

      if (rt.reducedMotion) {
        phys.angle = 0;
        phys.velocity = 0;
        phys.neighborLeanZ = 0;
        continue;
      }

      const camImpulse = -rt.cameraVelX * PENDULUM_PHYSICS.cameraImpulse;
      const dragImpulse = -rail.velocity * PENDULUM_PHYSICS.dragImpulse;
      const accel =
        -PENDULUM_PHYSICS.stiffness * phys.angle -
        PENDULUM_PHYSICS.damping * phys.velocity +
        camImpulse +
        dragImpulse;

      phys.velocity += accel * dt;
      phys.angle += phys.velocity * dt;

      if (phys.angle > PENDULUM_PHYSICS.maxAngleRad) {
        phys.angle = PENDULUM_PHYSICS.maxAngleRad;
        phys.velocity *= -0.25;
      } else if (phys.angle < -PENDULUM_PHYSICS.maxAngleRad) {
        phys.angle = -PENDULUM_PHYSICS.maxAngleRad;
        phys.velocity *= -0.25;
      }
    }

    // Hover neighbor lean-away (1-2 deg so neighboring shoulders never collide) + collision prevention
    const hoveredIdx = activeItems.findIndex((it) => it.id === rt.hoveredId);
    for (let i = 0; i < activeItems.length; i++) {
      const it = activeItems[i];
      let targetLean = 0;
      if (!rt.reducedMotion && hoveredIdx !== -1) {
        if (i === hoveredIdx - 1) targetLean = -PENDULUM_PHYSICS.neighborAvoidanceRad;
        if (i === hoveredIdx + 1) targetLean = PENDULUM_PHYSICS.neighborAvoidanceRad;
      }
      it.neighborLeanZ = THREE.MathUtils.damp(it.neighborLeanZ, targetLean, 9, dt);
    }

    for (let i = 0; i < activeItems.length - 1; i++) {
      const a = activeItems[i];
      const b = activeItems[i + 1];
      const ax = a.packedX + a.collisionOffsetX + Math.sin(a.angle) * 0.16;
      const bx = b.packedX + b.collisionOffsetX + Math.sin(b.angle) * 0.16;
      const minGap = (a.width + b.width) * 0.5 + 0.08;
      const diff = bx - ax;
      if (diff < minGap && diff > -0.35) {
        const overlap = (minGap - diff) * 0.35;
        a.collisionOffsetX -= overlap;
        b.collisionOffsetX += overlap;

        const relAngleVel = a.velocity - b.velocity;
        if (relAngleVel > 0.05) {
          const j = relAngleVel * PENDULUM_PHYSICS.collisionRestitution * 0.45;
          a.velocity -= j;
          b.velocity += j;
        }
      }
    }

    if (capsuleId === rt.activeCapsuleId && tier === 'upper') {
      const total = activeItems.length;
      let centeredOrdinal = 0;
      let bestDist = Infinity;
      activeItems.forEach((it, idx) => {
        const d = Math.abs(it.packedX + rail.scrollOffset);
        if (d < bestDist) {
          bestDist = d;
          centeredOrdinal = idx + 1;
        }
      });
      rail.centeredSlotIndex = Math.max(0, centeredOrdinal - 1);
      const pad = (n: number) => String(n).padStart(2, '0');
      const nextText = total > 0 ? `${pad(centeredOrdinal)} / ${pad(total)}` : '00 / 00';
      if (nextText !== store.railCounterText) {
        store.setRailCounterText(nextText);
      }
    }
  });

  const rodHeight = isUpper
    ? ALCOVE_DIMENSIONS.ceilingY - railY
    : ALCOVE_DIMENSIONS.upperRailY - railY;

  return (
    <group name={`rail-${capsuleId}-${tier}`} position={[alcoveX, railY, railZ]}>
      {/* Thicker brushed-steel rail bar with anisotropic highlights */}
      <mesh
        rotation={[0, 0, Math.PI * 0.5]}
        castShadow={q.enableShadows}
        onPointerEnter={(e) => {
          e.stopPropagation();
          if (e.pointerType !== 'touch') onCursorMode('drag');
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch' && !dragRef.current.active) onCursorMode('default');
        }}
        onPointerDown={handlePointerDown}
      >
        <cylinderGeometry args={[0.02, 0.02, railHalfLen * 2 + 0.14, 24]} />
        <meshPhysicalMaterial
          color="#C9C7C0"
          normalMap={steelMaps.normalMap}
          normalScale={new THREE.Vector2(0.24, 0.24)}
          roughnessMap={steelMaps.roughnessMap}
          metalness={0.88}
          roughness={0.28}
          anisotropy={0.85}
          clearcoat={0.05}
        />
      </mesh>

      {/* >= 44px equivalent invisible hit tube along rail */}
      <mesh
        rotation={[0, 0, Math.PI * 0.5]}
        onPointerEnter={(e) => {
          e.stopPropagation();
          if (e.pointerType !== 'touch') onCursorMode('drag');
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch' && !dragRef.current.active) onCursorMode('default');
        }}
        onPointerDown={handlePointerDown}
      >
        <cylinderGeometry args={[0.11, 0.11, railHalfLen * 2 + 0.2, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Vertical stainless tension suspension rods */}
      {[-railHalfLen - 0.02, railHalfLen + 0.02].map((rx, idx) => (
        <mesh key={idx} position={[rx, rodHeight * 0.5, 0]} castShadow={q.enableShadows}>
          <cylinderGeometry args={[0.0085, 0.0085, rodHeight, 10]} />
          <meshStandardMaterial color="#DCDAD3" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}

      {/* Soft rail wing fade panels strictly outside the max-5 garment span */}
      {isUpper && (
        <>
          <mesh position={[-railHalfLen - 0.16, -0.45, 0.14]} renderOrder={5}>
            <planeGeometry args={[0.56, 1.05]} />
            <meshBasicMaterial map={vignetteTex} transparent opacity={0.92} depthWrite={false} />
          </mesh>
          <mesh position={[railHalfLen + 0.16, -0.45, 0.14]} rotation={[0, 0, Math.PI]} renderOrder={5}>
            <planeGeometry args={[0.56, 1.05]} />
            <meshBasicMaterial map={vignetteTex} transparent opacity={0.92} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
};
