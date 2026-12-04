import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  ALCOVE_DIMENSIONS,
  computePullRubberOffset,
  HOVER_CONFIG,
  PENDULUM_PHYSICS,
  PULL_INTERACTION_CONFIG,
  QUALITY_TIER_SETTINGS,
  RAIL_DRAG_CONFIG,
} from '../../config/wardrobeConfig';
import { GARMENT_TYPE_CONFIG } from '../../config/garmentConfig';
import type { WardrobeItem } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { getGarmentMeshBundle } from './garmentGeometry';
import {
  createGarmentMaterialSet,
  getWovenBrandLabelTexture,
} from './garmentMaterials';
import { loadCachedTexture, resolveAtlasUrlForTier } from './shirtTextures';
import { useWardrobeStore } from './wardrobeStore';
import type { RailKey } from './wardrobeTypes';
import { useGarmentMaterials } from './useGarmentMaterials';
import { useTrackedTweens } from './useTrackedTweens';
import { useDisposeOnUnmount } from './useDisposeOnUnmount';

interface HangingShirtProps {
  item: WardrobeItem;
  alcoveX: number;
  onCursorMode: (mode: CursorMode) => void;
}

function evalQuadBezier(
  out: THREE.Vector3,
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  t: number
) {
  const u = 1 - t;
  out.set(0, 0, 0)
    .addScaledVector(p0, u * u)
    .addScaledVector(p1, 2 * u * t)
    .addScaledVector(p2, t * t);
}

/**
 * Tailored 3D Garment Assembly:
 * - Sculpted volumetric base mesh (tee, oversized tee, long-sleeve, overshirt, hoodie, jacket, trousers, cargo, shorts)
 * - PBR MeshPhysicalMaterial (sheen, fabric micro-normals & roughness, baked fold AO, hem micro-flutter & cloth lag)
 * - Real 3D collars/hoods/lapels/pockets/buttons/grommets/drawstrings & woven "THREAD THEORY" inner neck label
 * - Unified pointer-event codepath: hover lift +2cm & 12deg showcase turn, tap/click 180deg flip, 8px direction lock pull detach
 */
export const HangingShirt: React.FC<HangingShirtProps> = ({
  item,
  alcoveX,
  onCursorMode,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const returnTweenStartedRef = useRef(false);
  const trackTween = useTrackedTweens();
  const prevTotalRotYRef = useRef(0);

  const atlasTier = useWardrobeStore((s) => s.atlasTier);
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];
  const { camera, gl, invalidate } = useThree();

  const cfg = GARMENT_TYPE_CONFIG[item.type];
  const bundle = useMemo(() => getGarmentMeshBundle(item.type), [item.type]);
  const neckLabelTex = useMemo(() => getWovenBrandLabelTexture(), []);

  const atlasUrl = useMemo(
    () => resolveAtlasUrlForTier(item.id, atlasTier),
    [item.id, atlasTier]
  );
  const atlasTex = useMemo(
    () => loadCachedTexture(atlasUrl, item, 'front', gl),
    [atlasUrl, item, gl]
  );

  const idlePhase = useMemo(() => {
    const p = useWardrobeStore.getState().runtime.itemPhysics.get(item.id);
    return p?.idlePhase ?? 0;
  }, [item.id]);

  const mats = useMemo(
    () => createGarmentMaterialSet(item, atlasTex, idlePhase, bundle.hangOriginY),
    [item, atlasTex, idlePhase, bundle.hangOriginY]
  );
  useGarmentMaterials(mats);

  const grommetGeo = useMemo(() => new THREE.TorusGeometry(0.0052, 0.0018, 6, 12), []);
  const buttonGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 0.38, 14);
    g.rotateX(Math.PI * 0.5);
    return g;
  }, []);
  useDisposeOnUnmount(grommetGeo);
  useDisposeOnUnmount(buttonGeo);

  const railKey: RailKey = `${item.capsule}:${item.placement === 'upper-rail' ? 'upper' : 'lower'}`;
  const railY =
    item.placement === 'upper-rail'
      ? ALCOVE_DIMENSIONS.upperRailY
      : ALCOVE_DIMENSIONS.lowerRailY;
  const railZ =
    item.placement === 'upper-rail'
      ? ALCOVE_DIMENSIONS.upperRailZ
      : ALCOVE_DIMENSIONS.lowerRailZ;

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    mode: 'undecided' | 'pull' | 'slide' | 'page-scroll';
    startX: number;
    startY: number;
    lastX: number;
    rawDy: number;
    samples: Array<{ vx: number; t: number }>;
  }>({
    active: false,
    pointerId: null,
    mode: 'undecided',
    startX: 0,
    startY: 0,
    lastX: 0,
    rawDy: 0,
    samples: [],
  });

  const launchBezierToInspect = React.useCallback(() => {
    const store = useWardrobeStore.getState();
    const rt = store.runtime;
    const phys = rt.itemPhysics.get(item.id);
    if (!phys || phys.detached) return;

    if (rt.reducedMotion) {
      phys.detached = true;
      store.openInspection(item);
      invalidate();
      return;
    }

    const rail = rt.rails.get(railKey);
    const scrollOff = rail ? rail.scrollOffset : 0;
    const startWorld = new THREE.Vector3(
      alcoveX + phys.packedX + phys.collisionOffsetX + scrollOff,
      railY - phys.pullY + phys.hoverLiftY,
      railZ + phys.pullZ
    );

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const endTarget = camera.position.clone().addScaledVector(forward, 1.55);
    endTarget.y += 0.35;

    const ctrlPoint = startWorld.clone().lerp(endTarget, 0.48);
    ctrlPoint.z += 0.65;
    ctrlPoint.y += 0.28;

    phys.detached = true;
    phys.flyMode = 'to-inspect';
    phys.flyT = 0;
    phys.flyP0.copy(startWorld);
    phys.flyP1.copy(ctrlPoint);
    phys.flyP2.copy(endTarget);
    returnTweenStartedRef.current = false;

    const proxy = { t: 0 };
    trackTween(gsap.to(proxy, {
      t: 1,
      duration: PULL_INTERACTION_CONFIG.bezierFlightDurationSec,
      ease: 'expo.out',
      onUpdate: () => {
        phys.flyT = proxy.t;
        invalidate();
      },
      onComplete: () => {
        phys.flyMode = 'none';
        useWardrobeStore.getState().openInspection(item);
        invalidate();
      },
    }));
  }, [alcoveX, camera, invalidate, item, railKey, railY, railZ]);

  useEffect(() => {
    const canvasEl = gl.domElement;

    const releaseCanvasGesture = () => {
      const d = dragRef.current;
      canvasEl.style.touchAction = 'pan-y';
      if (d.pointerId !== null) {
        try {
          if (canvasEl.hasPointerCapture?.(d.pointerId)) {
            canvasEl.releasePointerCapture(d.pointerId);
          }
        } catch {
          // Ignore synthetic events
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;

      const store = useWardrobeStore.getState();
      const rt = store.runtime;
      const phys = rt.itemPhysics.get(item.id);
      const rail = rt.rails.get(railKey);
      if (!phys || !rail) return;

      const dxTotal = e.clientX - d.startX;
      const dyTotal = e.clientY - d.startY;

      if (d.mode === 'undecided') {
        const dist = Math.hypot(dxTotal, dyTotal);
        if (dist < PULL_INTERACTION_CONFIG.directionLockPx) return;

        if (dyTotal > 0 && Math.abs(dyTotal) >= Math.abs(dxTotal) * 0.85) {
          d.mode = 'pull';
          phys.isPulling = true;
          canvasEl.style.touchAction = 'none';
          try {
            if (d.pointerId !== null) canvasEl.setPointerCapture(d.pointerId);
          } catch {
            // Ignore synthetic events
          }
        } else if (Math.abs(dxTotal) > Math.abs(dyTotal) * 1.1) {
          d.mode = 'slide';
          rail.isDragging = true;
          rail.velocity = 0;
          canvasEl.style.touchAction = 'none';
          try {
            if (d.pointerId !== null) canvasEl.setPointerCapture(d.pointerId);
          } catch {
            // Ignore synthetic events
          }
        } else {
          d.mode = 'page-scroll';
          d.active = false;
          phys.isPulling = false;
          releaseCanvasGesture();
          return;
        }
      }

      if (d.mode === 'pull') {
        if (e.cancelable) e.preventDefault();
        const clampedDy = Math.max(0, Math.min(PULL_INTERACTION_CONFIG.maxPullPx, dyTotal));
        d.rawDy = clampedDy;

        const offsetPx = computePullRubberOffset(clampedDy);
        phys.pullY = offsetPx * 0.0085;
        phys.pullZ = Math.min(0.45, (clampedDy / PULL_INTERACTION_CONFIG.detachThresholdPx) * 0.25);
        phys.pullTiltX = Math.min(0.16, (clampedDy / PULL_INTERACTION_CONFIG.detachThresholdPx) * 0.1);
        phys.velocity += -dxTotal * 0.0014;

        const ready = clampedDy >= PULL_INTERACTION_CONFIG.detachThresholdPx;
        onCursorMode(ready ? 'release' : 'pull');
        store.setPullFeedback({
          active: true,
          item,
          progress: Math.min(1, clampedDy / PULL_INTERACTION_CONFIG.detachThresholdPx),
          readyToDetach: ready,
        });
        invalidate();
      } else if (d.mode === 'slide') {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const stepX = e.clientX - d.lastX;
        d.lastX = e.clientX;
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

        const lastS = d.samples[d.samples.length - 1];
        const dtSec = lastS ? Math.max(0.008, (now - lastS.t) / 1000) : 0.016;
        drSamplePush(d.samples, dxWorld / dtSec, now);
        rail.velocity = dxWorld / dtSec;
        onCursorMode('drag');
        invalidate();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      d.active = false;
      releaseCanvasGesture();

      const store = useWardrobeStore.getState();
      const rt = store.runtime;
      const phys = rt.itemPhysics.get(item.id);
      const rail = rt.rails.get(railKey);

      const movedDist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      const wasPull = d.mode === 'pull';
      const wasSlide = d.mode === 'slide';
      const rawDy = d.rawDy;

      d.mode = 'undecided';
      d.rawDy = 0;

      if (phys) phys.isPulling = false;
      if (rail && wasSlide) {
        rail.isDragging = false;
        if (d.samples.length > 0) {
          const avgVx = d.samples.reduce((s, p) => s + p.vx, 0) / d.samples.length;
          rail.velocity = THREE.MathUtils.clamp(avgVx, -14, 14);
        }
      }

      store.setPullFeedback({
        active: false,
        item: null,
        progress: 0,
        readyToDetach: false,
      });

      if (wasPull && rawDy >= PULL_INTERACTION_CONFIG.detachThresholdPx) {
        launchBezierToInspect();
        onCursorMode('default');
        return;
      }

      if (wasPull && phys) {
        phys.velocity += (Math.random() > 0.5 ? 1 : -1) * 1.4;
        onCursorMode(rt.hoveredId === item.id ? 'grab' : 'default');
        invalidate();
        return;
      }

      if (movedDist < 8 && phys && !phys.detached) {
        store.toggleFlippedItem(item.id);
        invalidate();
      } else {
        onCursorMode('default');
      }
    };

    const onTouchMoveGuard = (e: TouchEvent) => {
      const d = dragRef.current;
      if (!d.active || e.touches.length !== 1) return;
      if (d.mode === 'pull' || d.mode === 'slide') {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (d.mode === 'undecided') {
        const t = e.touches[0];
        const dy = t.clientY - d.startY;
        const dx = t.clientX - d.startX;
        if ((dy > 2 && dy >= Math.abs(dx) * 0.75) || Math.abs(dx) > Math.abs(dy) * 1.1) {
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
  }, [gl, invalidate, item, launchBezierToInspect, onCursorMode, railKey]);

  const flyScratch = useMemo(() => new THREE.Vector3(), []);
  const flyDest = useMemo(() => new THREE.Vector3(), []);
  const flyControl = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(PENDULUM_PHYSICS.maxDelta, rawDelta);
    const store = useWardrobeStore.getState();
    const rt = store.runtime;
    const phys = rt.itemPhysics.get(item.id);
    const rail = rt.rails.get(railKey);
    if (!phys || !rail) return;

    const scrollOff = rail.scrollOffset;
    const localX = phys.packedX + phys.collisionOffsetX + scrollOff;
    const inEdgeBounds = Math.abs(localX) <= ALCOVE_DIMENSIONS.railVisibleHalfSpan + 0.14;

    if (rt.activeInspectId === item.id) {
      group.visible = false;
      return;
    }

    if (phys.flyMode === 'to-rail' && !returnTweenStartedRef.current) {
      returnTweenStartedRef.current = true;
      if (rt.reducedMotion) {
        phys.flyMode = 'none';
        phys.detached = false;
        phys.pullY = 0;
        phys.pullZ = 0;
        phys.pullTiltX = 0;
        returnTweenStartedRef.current = false;
      } else {
        const proxy = { t: 0 };
        trackTween(gsap.to(proxy, {
          t: 1,
          duration: PULL_INTERACTION_CONFIG.bezierReturnDurationSec,
          ease: 'expo.out',
          onUpdate: () => {
            phys.flyT = proxy.t;
            invalidate();
          },
          onComplete: () => {
            phys.flyMode = 'none';
            phys.detached = false;
            phys.pullY = 0;
            phys.pullZ = 0;
            phys.pullTiltX = 0;
            phys.velocity +=
              (Math.random() > 0.5 ? 1 : -1) *
              PULL_INTERACTION_CONFIG.returnSwingImpulse;
            returnTweenStartedRef.current = false;
            invalidate();
          },
        }));
      }
    }

    if (phys.flyMode === 'to-inspect') {
      group.visible = true;
      evalQuadBezier(flyScratch, phys.flyP0, phys.flyP1, phys.flyP2, phys.flyT);
      group.position.copy(flyScratch);
      group.rotation.set(0, THREE.MathUtils.lerp(phys.flipAngle + phys.hoverTurnY, 0, phys.flyT), 0);
      group.scale.setScalar(THREE.MathUtils.lerp(1, 1.15, phys.flyT));
      mats.uniforms.uRotLag.value = THREE.MathUtils.lerp(cfg.motion.clothLagStrength * 2.2, 0, phys.flyT);
      return;
    }

    if (phys.flyMode === 'to-rail') {
      group.visible = true;
      flyDest.set(alcoveX + localX, railY, railZ);
      flyControl.copy(phys.flyP2).lerp(flyDest, 0.48);
      flyControl.z += 0.65;
      evalQuadBezier(flyScratch, phys.flyP2, flyControl, flyDest, phys.flyT);
      group.position.copy(flyScratch);
      group.rotation.set(0, 0, (1 - phys.flyT) * 0.08);
      group.scale.setScalar(THREE.MathUtils.lerp(1.12, 1, phys.flyT));
      mats.uniforms.uRotLag.value = -cfg.motion.clothLagStrength * 2.4 * (1 - phys.flyT);
      return;
    }

    if (!inEdgeBounds || phys.filterOpacity < 0.025) {
      group.visible = false;
      return;
    }

    group.visible = true;

    const hoverActive = rt.hoveredId === item.id;
    const tapFlipped = rt.flippedId === item.id;

    // Hover turns gently 12deg toward viewer, lifts +2cm, brightens softly; tap toggles 180deg back view
    const targetTurnY = hoverActive ? (tapFlipped ? -HOVER_CONFIG.turnTowardCamRad : HOVER_CONFIG.turnTowardCamRad) : 0;
    const targetFlipY = tapFlipped ? Math.PI : 0;

    phys.flipAngle = rt.reducedMotion
      ? targetFlipY
      : THREE.MathUtils.damp(phys.flipAngle, targetFlipY, 1 / HOVER_CONFIG.flipSmoothTime, dt);
    phys.hoverTurnY = rt.reducedMotion
      ? targetTurnY
      : THREE.MathUtils.damp(phys.hoverTurnY, targetTurnY, 1 / HOVER_CONFIG.transformSmoothTime, dt);
    phys.hoverLiftY = THREE.MathUtils.damp(
      phys.hoverLiftY,
      hoverActive || tapFlipped ? HOVER_CONFIG.liftY : 0,
      1 / HOVER_CONFIG.transformSmoothTime,
      dt
    );
    phys.hoverScale = THREE.MathUtils.damp(
      phys.hoverScale,
      hoverActive ? HOVER_CONFIG.scale : 1,
      1 / HOVER_CONFIG.transformSmoothTime,
      dt
    );
    phys.hoverBright = THREE.MathUtils.damp(phys.hoverBright, hoverActive ? 1.12 : 1.0, 10, dt);

    if (!phys.isPulling) {
      phys.pullY = THREE.MathUtils.damp(phys.pullY, 0, 12, dt);
      phys.pullZ = THREE.MathUtils.damp(phys.pullZ, 0, 12, dt);
      phys.pullTiltX = THREE.MathUtils.damp(phys.pullTiltX, 0, 12, dt);
    }

    // Cloth hem inertia lag trailing flip/hover rotation smoothly
    const curRotY = phys.flipAngle + phys.hoverTurnY;
    const angularVelY = (curRotY - prevTotalRotYRef.current) / Math.max(0.008, dt);
    prevTotalRotYRef.current = curRotY;
    const targetLag = rt.reducedMotion
      ? 0
      : THREE.MathUtils.clamp(-angularVelY * cfg.motion.clothLagStrength * 0.45, -0.35, 0.35);
    phys.rotLagY = THREE.MathUtils.damp(phys.rotLagY, targetLag, 8, dt);

    // Smooth edge fade strictly outside center 5-item window
    const edgeDist = Math.max(0, Math.abs(localX) - (ALCOVE_DIMENSIONS.railVisibleHalfSpan - 0.16));
    const edgeAlpha = THREE.MathUtils.clamp(1 - edgeDist * 3.2, 0.04, 1);
    const totalAlpha = phys.filterOpacity * edgeAlpha;

    // Update cloth vertex/fragment shader uniforms
    mats.uniforms.uTime.value = state.clock.elapsedTime;
    mats.uniforms.uFlutterAmp.value = rt.reducedMotion ? 0 : cfg.motion.hemFlutterAmpM;
    mats.uniforms.uRotLag.value = phys.rotLagY;
    mats.uniforms.uHoverBright.value = phys.hoverBright;
    mats.uniforms.uEdgeFade.value = totalAlpha;

    const idleSway = rt.reducedMotion
      ? 0
      : Math.sin(state.clock.elapsedTime * PENDULUM_PHYSICS.idleSwayFreq + phys.idlePhase) *
        PENDULUM_PHYSICS.idleSwayAmplitude;

    group.position.set(
      alcoveX + localX,
      railY - phys.pullY + phys.hoverLiftY + phys.filterY,
      railZ + phys.pullZ
    );
    group.rotation.set(phys.pullTiltX, curRotY, phys.angle + phys.neighborLeanZ + idleSway);
    group.scale.setScalar(phys.hoverScale);
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const store = useWardrobeStore.getState();
    const phys = store.runtime.itemPhysics.get(item.id);
    if (!phys || phys.detached || !phys.filterActive) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      mode: 'undecided',
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      rawDy: 0,
      samples: [],
    };
  };

  const hitCenterY = (bundle.hangOriginY + bundle.hemBottomY) * 0.5;
  const hitW = Math.max(0.42, cfg.dimensions.totalSpanM * 0.95);
  const hitH = Math.max(0.5, cfg.dimensions.lengthM * 0.96);

  return (
    <group ref={groupRef} position={[alcoveX, railY, railZ]} name={`garment-${item.id}`}>
      {/* Non-rotating invisible hit target matching real metric garment bounds */}
      <mesh
        position={[0, hitCenterY, 0.04]}
        onPointerEnter={(e) => {
          e.stopPropagation();
          const store = useWardrobeStore.getState();
          const phys = store.runtime.itemPhysics.get(item.id);
          if (!phys || !phys.filterActive || phys.detached) return;
          if (e.pointerType !== 'touch') {
            store.setHoveredItemDebounced(item.id, HOVER_CONFIG.debounceMs);
            if (!dragRef.current.active) onCursorMode('grab');
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            useWardrobeStore.getState().setHoveredItemDebounced(null, HOVER_CONFIG.debounceMs);
            if (!dragRef.current.active) onCursorMode('default');
          }
        }}
        onPointerDown={handlePointerDown}
      >
        <planeGeometry args={[hitW, hitH]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Main 3D sculpted garment shell with drape, thickness, print ink & vertex AO */}
      <mesh
        geometry={bundle.bodyGeo}
        material={mats.bodyMat}
        castShadow={q.enableShadows}
        receiveShadow={q.enableShadows}
      />

      {/* 3D ribbed collar / cuffs / waistband / belt-loops / hood volume */}
      {bundle.ribGeo.getAttribute('position')?.count > 0 && (
        <mesh
          geometry={bundle.ribGeo}
          material={mats.ribMat}
          castShadow={qualityTier === 'high' && q.enableShadows}
          receiveShadow={q.enableShadows}
        />
      )}

      {/* Raised 3D stitched patch pockets, jacket lapels, or cargo bellows */}
      {bundle.pocketGeo.getAttribute('position')?.count > 0 && (
        <mesh
          geometry={bundle.pocketGeo}
          material={mats.pocketMat}
          castShadow={qualityTier === 'high' && q.enableShadows}
          receiveShadow={q.enableShadows}
        />
      )}

      {/* Hanging braided drawstring cords */}
      {bundle.cordGeo && (
        <mesh
          geometry={bundle.cordGeo}
          material={mats.cordMat}
          castShadow={qualityTier === 'high' && q.enableShadows}
        />
      )}

      {/* Real 3D pearlescent / dark horn buttons */}
      {bundle.buttons.map((b, bi) => (
        <mesh
          key={`btn-${bi}`}
          geometry={buttonGeo}
          material={mats.buttonMat}
          position={b.pos}
          scale={b.radius}
        />
      ))}

      {/* Brushed stainless-steel drawstring grommets */}
      {bundle.grommets.map((g, gi) => (
        <mesh
          key={`grom-${gi}`}
          geometry={grommetGeo}
          position={g.pos}
          rotation={g.rot}
        >
          <meshStandardMaterial color="#DCDAD4" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}

      {/* Inner back woven "THREAD THEORY" damask brand label at collar opening */}
      <mesh position={bundle.neckLabelPos}>
        <planeGeometry args={[0.048, 0.014]} />
        <meshStandardMaterial map={neckLabelTex} roughness={0.62} metalness={0.05} />
      </mesh>
    </group>
  );
};

function drSamplePush(arr: Array<{ vx: number; t: number }>, vx: number, t: number) {
  arr.push({ vx, t });
  if (arr.length > RAIL_DRAG_CONFIG.velocitySampleCount) {
    arr.shift();
  }
}
