import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  ALCOVE_DIMENSIONS,
  FILTER_CONFIG,
  PULL_INTERACTION_CONFIG,
  QUALITY_TIER_SETTINGS,
} from '../../config/wardrobeConfig';
import type { WardrobeItem } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { getGarmentMeshBundle } from './garmentGeometry';
import {
  createGarmentMaterialSet,
  getPlinthStoneMaps,
  getWovenBrandLabelTexture,
} from './garmentMaterials';
import { loadCachedTexture, resolveAtlasUrlForTier } from './shirtTextures';
import { useWardrobeStore } from './wardrobeStore';
import { useGarmentMaterials } from './useGarmentMaterials';
import { useTrackedTweens } from './useTrackedTweens';

interface PlinthShowcaseProps {
  alcoveX: number;
  capsuleId: WardrobeItem['capsule'];
  items: WardrobeItem[];
  onCursorMode: (mode: CursorMode) => void;
}

const PlinthItemMesh: React.FC<{
  item: WardrobeItem;
  alcoveX: number;
  onCursorMode: (mode: CursorMode) => void;
}> = ({ item, alcoveX, onCursorMode }) => {
  const groupRef = useRef<THREE.Group>(null);
  const trackTween = useTrackedTweens();
  const { camera, gl, invalidate } = useThree();

  const atlasTier = useWardrobeStore((s) => s.atlasTier);
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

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

  const mats = useMemo(
    () => createGarmentMaterialSet(item, atlasTex, 0, bundle.hangOriginY),
    [item, atlasTex, bundle.hangOriginY]
  );
  useGarmentMaterials(mats);

  const flyScratch = useMemo(() => new THREE.Vector3(), []);
  const flyDest = useMemo(() => new THREE.Vector3(), []);
  const flyControl = useMemo(() => new THREE.Vector3(), []);
  const returnStartedRef = useRef(false);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const plinthSurfaceY = ALCOVE_DIMENSIONS.plinthY;
  const restOffsetY = item.type === 'tote' ? 0.18 : 0.056;

  const launchToInspect = () => {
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

    const startWorld = new THREE.Vector3(
      alcoveX + phys.packedX,
      plinthSurfaceY + restOffsetY,
      ALCOVE_DIMENSIONS.plinthZ
    );
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const endTarget = camera.position.clone().addScaledVector(forward, 1.45);
    endTarget.y += 0.25;
    const ctrl = startWorld.clone().lerp(endTarget, 0.5);
    ctrl.z += 0.6;
    ctrl.y += 0.35;

    phys.detached = true;
    phys.flyMode = 'to-inspect';
    phys.flyT = 0;
    phys.flyP0.copy(startWorld);
    phys.flyP1.copy(ctrl);
    phys.flyP2.copy(endTarget);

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
  };

  useFrame((_, rawDelta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(1 / 30, rawDelta);

    const store = useWardrobeStore.getState();
    const rt = store.runtime;
    const phys = rt.itemPhysics.get(item.id);
    if (!phys) return;

    if (rt.activeInspectId === item.id) {
      g.visible = false;
      return;
    }

    if (phys.flyMode === 'to-rail' && !returnStartedRef.current) {
      returnStartedRef.current = true;
      if (rt.reducedMotion) {
        phys.flyMode = 'none';
        phys.detached = false;
        returnStartedRef.current = false;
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
            returnStartedRef.current = false;
            invalidate();
          },
        }));
      }
    }

    if (phys.flyMode === 'to-inspect') {
      g.visible = true;
      const t = phys.flyT;
      const u = 1 - t;
      flyScratch
        .set(0, 0, 0)
        .addScaledVector(phys.flyP0, u * u)
        .addScaledVector(phys.flyP1, 2 * u * t)
        .addScaledVector(phys.flyP2, t * t);
      g.position.copy(flyScratch);
      g.rotation.set(0, t * 0.25, 0);
      g.scale.setScalar(THREE.MathUtils.lerp(1, 1.35, t));
      return;
    }

    if (phys.flyMode === 'to-rail') {
      g.visible = true;
      flyDest.set(alcoveX + phys.packedX, plinthSurfaceY + restOffsetY, ALCOVE_DIMENSIONS.plinthZ);
      flyControl.copy(phys.flyP2).lerp(flyDest, 0.5);
      flyControl.z += 0.55;
      const t = phys.flyT;
      const u = 1 - t;
      flyScratch
        .set(0, 0, 0)
        .addScaledVector(phys.flyP2, u * u)
        .addScaledVector(flyControl, 2 * u * t)
        .addScaledVector(flyDest, t * t);
      g.position.copy(flyScratch);
      g.scale.setScalar(THREE.MathUtils.lerp(1.25, 1, t));
      return;
    }

    const targetY = phys.filterActive ? 0 : FILTER_CONFIG.slideDownY * 0.4;
    const targetOp = phys.filterActive ? 1 : 0;
    const speed = Math.max(7.5, 16 - phys.filterOrder * 0.75);
    phys.filterY = THREE.MathUtils.damp(phys.filterY, targetY, speed, dt);
    phys.filterOpacity = THREE.MathUtils.damp(phys.filterOpacity, targetOp, speed, dt);
    phys.packedX = THREE.MathUtils.damp(phys.packedX, phys.targetPackedX, 8.5, dt);

    if (phys.filterOpacity < 0.04) {
      g.visible = false;
      return;
    }

    g.visible = true;
    const hovered = rt.hoveredId === item.id;
    phys.hoverLiftY = THREE.MathUtils.damp(phys.hoverLiftY, hovered ? 0.02 : 0, 12, dt);
    phys.hoverScale = THREE.MathUtils.damp(phys.hoverScale, hovered ? 1.045 : 1, 12, dt);
    phys.hoverBright = THREE.MathUtils.damp(phys.hoverBright, hovered ? 1.12 : 1, 10, dt);

    mats.uniforms.uHoverBright.value = phys.hoverBright;
    mats.uniforms.uEdgeFade.value = phys.filterOpacity;

    g.position.set(
      alcoveX + phys.packedX,
      plinthSurfaceY + restOffsetY + phys.hoverLiftY + phys.filterY,
      ALCOVE_DIMENSIONS.plinthZ
    );
    g.rotation.set(0, hovered ? 0.21 : 0, 0);
    g.scale.setScalar(phys.hoverScale * phys.filterOpacity);
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const start = downPosRef.current;
    downPosRef.current = null;
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;

    const phys = useWardrobeStore.getState().runtime.itemPhysics.get(item.id);
    if (!phys || !phys.filterActive || phys.detached) return;
    launchToInspect();
    onCursorMode('default');
  };

  return (
    <group
      ref={groupRef}
      position={[alcoveX, plinthSurfaceY + restOffsetY, ALCOVE_DIMENSIONS.plinthZ]}
      onPointerEnter={(e) => {
        e.stopPropagation();
        if (e.pointerType !== 'touch') {
          useWardrobeStore.getState().setHoveredItemDebounced(item.id, 40);
          onCursorMode('pointer');
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') {
          useWardrobeStore.getState().setHoveredItemDebounced(null, 40);
          onCursorMode('default');
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <mesh
        geometry={bundle.bodyGeo}
        material={mats.bodyMat}
        castShadow={q.enableShadows}
        receiveShadow={q.enableShadows}
      />

      {bundle.ribGeo.getAttribute('position')?.count > 0 && (
        <mesh
          geometry={bundle.ribGeo}
          material={mats.ribMat}
          castShadow={qualityTier === 'high' && q.enableShadows}
          receiveShadow={q.enableShadows}
        />
      )}

      {bundle.pocketGeo.getAttribute('position')?.count > 0 && (
        <mesh
          geometry={bundle.pocketGeo}
          material={mats.pocketMat}
          castShadow={qualityTier === 'high' && q.enableShadows}
          receiveShadow={q.enableShadows}
        />
      )}

      {bundle.cordGeo && (
        <mesh geometry={bundle.cordGeo} material={mats.cordMat} castShadow={qualityTier === 'high' && q.enableShadows} />
      )}

      {item.type === 'folded-tee' && (
        <mesh position={[0, 0.058, -0.14]} rotation={[-Math.PI * 0.45, 0, 0]}>
          <planeGeometry args={[0.042, 0.012]} />
          <meshStandardMaterial map={neckLabelTex} roughness={0.62} />
        </mesh>
      )}
    </group>
  );
};

export const PlinthShowcase: React.FC<PlinthShowcaseProps> = ({
  alcoveX,
  capsuleId,
  items,
  onCursorMode,
}) => {
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];
  const stoneMaps = useMemo(() => getPlinthStoneMaps(), []);

  const plinthHeight = ALCOVE_DIMENSIONS.plinthY - ALCOVE_DIMENSIONS.floorY;
  const plinthCenterY = ALCOVE_DIMENSIONS.floorY + plinthHeight * 0.5;

  return (
    <group name={`plinth-${capsuleId}`}>
      {/* Raised honed dark stone display plinth centered directly below rail stack */}
      <mesh
        position={[alcoveX, plinthCenterY, ALCOVE_DIMENSIONS.plinthZ]}
        castShadow={q.enableShadows}
        receiveShadow={q.enableShadows}
      >
        <boxGeometry args={[3.76, plinthHeight, 0.64]} />
        <meshPhysicalMaterial
          color="#161619"
          normalMap={stoneMaps.normalMap}
          normalScale={new THREE.Vector2(0.32, 0.32)}
          roughnessMap={stoneMaps.roughnessMap}
          roughness={0.74}
          metalness={0.08}
          clearcoat={0.08}
          clearcoatRoughness={0.6}
        />
      </mesh>

      {/* Recessed brushed-steel trim line along top front bevel */}
      <mesh position={[alcoveX, ALCOVE_DIMENSIONS.plinthY - 0.008, ALCOVE_DIMENSIONS.plinthZ + 0.322]}>
        <boxGeometry args={[3.76, 0.012, 0.008]} />
        <meshStandardMaterial color="#B5B2AA" metalness={0.92} roughness={0.22} />
      </mesh>

      {items.map((item) => (
        <PlinthItemMesh key={item.id} item={item} alcoveX={alcoveX} onCursorMode={onCursorMode} />
      ))}
    </group>
  );
};
