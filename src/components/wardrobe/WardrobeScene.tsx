import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { easing } from 'maath';
import {
  ALCOVE_DIMENSIONS,
  QUALITY_TIER_SETTINGS,
  WARDROBE_CAPSULES,
} from '../../config/wardrobeConfig';
import type { CursorMode } from '../Cursor';
import { Alcove } from './Alcove';
import { CameraRig } from './CameraRig';
import { InstancedHangers } from './InstancedHangers';
import {
  StudioRendererAndEnvironment,
  WardrobePostProcessing,
} from './LightingRig';
import { schedulePreloadAlcoveAtlases } from './shirtTextures';
import { useWardrobeStore } from './wardrobeStore';
import { WardrobeDebug } from './WardrobeDebug';

interface WardrobeSceneProps {
  isOnScreen: boolean;
  isModalOpen: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

/**
 * Single GSAP ticker invalidator driving R3F `frameloop="demand"`.
 * Full framerate during scroll/drag/hover and low-overhead breathing ticks when resting.
 */
const GsapTickerInvalidator: React.FC<{ active: boolean }> = ({ active }) => {
  const { gl, invalidate } = useThree();
  const prevScrollRef = useRef(-1);
  const lastIdleTickRef = useRef(0);
  const lastShadowTickRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    gl.shadowMap.needsUpdate = true;
    const onTick = (timeSec: number) => {
      const store = useWardrobeStore.getState();
      const rt = store.runtime;

      let needsFullRate =
        rt.cameraSettling ||
        Math.abs(rt.scrollProgress - prevScrollRef.current) > 1e-4 ||
        rt.hoveredId !== null ||
        rt.flippedId !== null;
      let needsShadowRefresh = rt.hoveredId !== null || rt.flippedId !== null;
      prevScrollRef.current = rt.scrollProgress;

      for (const rail of rt.rails.values()) {
        if (rail.isDragging || Math.abs(rail.velocity) > 0.01) {
          needsFullRate = true;
          needsShadowRefresh = true;
          break;
        }
      }

      for (const phys of rt.itemPhysics.values()) {
        if (
          phys.isPulling ||
          phys.flyMode !== 'none' ||
          Math.abs(phys.velocity) > 0.008 ||
          Math.abs(phys.angle) > 0.003 ||
          Math.abs(phys.neighborLeanZ) > 0.002 ||
          Math.abs(phys.hoverTurnY) > 0.002 ||
          Math.abs(phys.packedX - phys.targetPackedX) > 0.004 ||
          (phys.filterActive && phys.filterOpacity < 0.99) ||
          (!phys.filterActive && phys.filterOpacity > 0.01)
        ) {
          needsFullRate = true;
          needsShadowRefresh = true;
          break;
        }
      }

      if (needsFullRate) {
        lastIdleTickRef.current = timeSec;
        if (needsShadowRefresh && timeSec - lastShadowTickRef.current >= 1 / 20) {
          gl.shadowMap.needsUpdate = true;
          lastShadowTickRef.current = timeSec;
        }
        invalidate();
      } else if (!rt.reducedMotion && timeSec - lastIdleTickRef.current >= 1 / 30) {
        lastIdleTickRef.current = timeSec;
        invalidate();
      }
    };
    gsap.ticker.add(onTick);
    invalidate();
    return () => {
      gsap.ticker.remove(onTick);
    };
  }, [active, gl, invalidate]);

  return null;
};

/** Architectural double doors in front of Alcove 01 opening cleanly 0-11% across all devices. */
const WardrobeDoors: React.FC = () => {
  const leftHingeRef = useRef<THREE.Group>(null);
  const rightHingeRef = useRef<THREE.Group>(null);
  const doorX = WARDROBE_CAPSULES[0].alcoveX;
  const doorZ = ALCOVE_DIMENSIONS.depth * 0.5 + 0.45;
  const doorWidth = ALCOVE_DIMENSIONS.width * 0.5;
  const doorHeight = ALCOVE_DIMENSIONS.height;
  const doorCenterY = (ALCOVE_DIMENSIONS.ceilingY + ALCOVE_DIMENSIONS.floorY) * 0.5;

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.1, rawDelta);
    const rt = useWardrobeStore.getState().runtime;
    const showDoors = rt.scrollProgress < 0.86;
    if (leftHingeRef.current && rightHingeRef.current) {
      leftHingeRef.current.visible = showDoors;
      rightHingeRef.current.visible = showDoors;
    }

    const openFrac = THREE.MathUtils.clamp(rt.scrollProgress / 0.11, 0, 1);
    const eased = openFrac * openFrac * (3 - 2 * openFrac);
    const targetAngle = eased * 1.56;

    if (leftHingeRef.current && rightHingeRef.current) {
      if (rt.reducedMotion) {
        leftHingeRef.current.rotation.y = -targetAngle;
        rightHingeRef.current.rotation.y = targetAngle;
      } else {
        easing.dampE(leftHingeRef.current.rotation, [0, -targetAngle, 0], 0.16, dt);
        easing.dampE(rightHingeRef.current.rotation, [0, targetAngle, 0], 0.16, dt);
      }
    }
  });

  return (
    <group position={[doorX, doorCenterY, doorZ]}>
      <group ref={leftHingeRef} position={[-doorWidth, 0, 0]}>
        <mesh position={[doorWidth * 0.5, 0, 0]}>
          <boxGeometry args={[doorWidth - 0.015, doorHeight, 0.055]} />
          <meshStandardMaterial color="#0D0D10" roughness={0.55} metalness={0.28} />
        </mesh>
        <mesh position={[doorWidth - 0.16, -0.05, 0.055]}>
          <cylinderGeometry args={[0.016, 0.016, 0.85, 14]} />
          <meshStandardMaterial color="#E6E4DF" metalness={0.96} roughness={0.14} />
        </mesh>
      </group>

      <group ref={rightHingeRef} position={[doorWidth, 0, 0]}>
        <mesh position={[-doorWidth * 0.5, 0, 0]}>
          <boxGeometry args={[doorWidth - 0.015, doorHeight, 0.055]} />
          <meshStandardMaterial color="#0D0D10" roughness={0.55} metalness={0.28} />
        </mesh>
        <mesh position={[-doorWidth + 0.16, -0.05, 0.055]}>
          <cylinderGeometry args={[0.016, 0.016, 0.85, 14]} />
          <meshStandardMaterial color="#E6E4DF" metalness={0.96} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
};

export const WardrobeScene: React.FC<WardrobeSceneProps> = ({
  isOnScreen,
  isModalOpen,
  onCursorMode,
}) => {
  const fogRef = useRef<THREE.FogExp2 | null>(null);
  const dprBounds = useWardrobeStore((s) => s.dprBounds);
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const atlasTier = useWardrobeStore((s) => s.atlasTier);
  const [tabVisible, setTabVisible] = useState(!document.hidden);
  const visible = isOnScreen && !isModalOpen && tabVisible;

  useEffect(() => {
    const onVisibilityChange = () => {
      setTabVisible(!document.hidden);
      useWardrobeStore.getState().setIsOnScreen(isOnScreen && !document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    onVisibilityChange();
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isOnScreen]);

  const qSettings = QUALITY_TIER_SETTINGS[qualityTier];
  const renderDpr = useMemo<[number, number]>(
    () =>
      qualityTier === 'high'
        ? dprBounds
        : [Math.min(dprBounds[0], 0.85), Math.min(dprBounds[1], 1)],
    [qualityTier, dprBounds]
  );
  const levelY = (ALCOVE_DIMENSIONS.ceilingY + ALCOVE_DIMENSIONS.floorY) * 0.5;

  useEffect(() => {
    schedulePreloadAlcoveAtlases(0, atlasTier);
  }, [atlasTier]);

  return (
    <Canvas
      shadows={qSettings.enableShadows}
      dpr={renderDpr}
      frameloop="demand"
      camera={{
        position: [WARDROBE_CAPSULES[0].alcoveX, levelY, 7.6],
        fov: 38,
        near: 0.1,
        far: 75,
      }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      style={{ touchAction: 'pan-y' }}
      className="w-full h-full touch-pan-y"
    >
      <GsapTickerInvalidator active={visible} />
      {import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug') && <WardrobeDebug />}

      <color attach="background" args={['#08080A']} />
      <fogExp2
        ref={fogRef}
        attach="fog"
        args={['#0A0A0D', 0.024 * qSettings.fogDensityMultiplier]}
      />

      <StudioRendererAndEnvironment />
      <WardrobeDoors />
      <CameraRig fogRef={fogRef} />

      {WARDROBE_CAPSULES.map((capsule, idx) => (
        <Alcove
          key={capsule.id}
          capsule={capsule}
          capsuleIndex={idx}
          onCursorMode={onCursorMode}
        />
      ))}

      <InstancedHangers />
      <WardrobePostProcessing />
    </Canvas>
  );
};

export default WardrobeScene;
