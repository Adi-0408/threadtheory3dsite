import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { easing } from 'maath';
import {
  ALCOVE_DIMENSIONS,
  CAMERA_CONFIG,
  QUALITY_TIER_SETTINGS,
  WARDROBE_CAPSULES,
} from '../../config/wardrobeConfig';
import { schedulePreloadAlcoveAtlases } from './shirtTextures';
import { useWardrobeStore } from './wardrobeStore';

interface CameraRigProps {
  fogRef: React.MutableRefObject<THREE.FogExp2 | null>;
}

/** Smooth C2 quintic Hermite ease for jitter-free lateral corridor sweeps */
function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Evaluates exact architectural corridor X position from normalized scroll progress [0..1]:
 * - Hold 0.00..0.41: Alcove 01 Nocturne (exact center -spacingX)
 * - Sweep 0.41..0.56: Alcove 01 -> Alcove 02
 * - Hold 0.56..0.72: Alcove 02 Cote (exact center 0)
 * - Sweep 0.72..0.81: Alcove 02 -> Alcove 03
 * - Hold 0.81..0.89: Alcove 03 Kyoto (exact center +spacingX)
 * - Sweep 0.89..1.00: Pullback reveal centered on all three alcoves (0)
 */
function evaluateCorridorX(p: number): number {
  const x1 = WARDROBE_CAPSULES[0].alcoveX;
  const x2 = WARDROBE_CAPSULES[1].alcoveX;
  const x3 = WARDROBE_CAPSULES[2].alcoveX;

  if (p <= 0.41) return x1;
  if (p < 0.56) return THREE.MathUtils.lerp(x1, x2, smootherstep(0.41, 0.56, p));
  if (p <= 0.72) return x2;
  if (p < 0.81) return THREE.MathUtils.lerp(x2, x3, smootherstep(0.72, 0.81, p));
  if (p <= 0.89) return x3;
  return THREE.MathUtils.lerp(x3, 0, smootherstep(0.89, 0.99, p));
}

/**
 * Architectural ~50mm (38deg FOV) Camera Rig shared identically across desktop, tablet, and phone.
 * Maintains zero camera roll & zero vertical pitch skew so every rail and shelf stays strictly
 * horizontal on screen during holds and corridor transitions, with equal side margins computed
 * dynamically from canvas aspect ratio.
 */
export const CameraRig: React.FC<CameraRigProps> = ({ fogRef }) => {
  const { camera, size } = useThree();
  const prevCamXRef = useRef(WARDROBE_CAPSULES[0].alcoveX);
  const lookTargetRef = useRef(new THREE.Vector3(WARDROBE_CAPSULES[0].alcoveX, 0.24, 0));
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredLookRef = useRef(new THREE.Vector3());

  const levelY = (ALCOVE_DIMENSIONS.ceilingY + ALCOVE_DIMENSIONS.floorY) * 0.5;

  const fogColors = useMemo(
    () => ({
      nocturne: new THREE.Color(WARDROBE_CAPSULES[0].palette.fogColor),
      cote: new THREE.Color(WARDROBE_CAPSULES[1].palette.fogColor),
      kyoto: new THREE.Color(WARDROBE_CAPSULES[2].palette.fogColor),
      wide: new THREE.Color('#08080A'),
      target: new THREE.Color(),
    }),
    []
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.25, rawDelta);
    const storeState = useWardrobeStore.getState();
    const rt = storeState.runtime;
    const persp = camera as THREE.PerspectiveCamera;

    const canvasAspect = size.width / Math.max(1, size.height);
    const isPortrait = canvasAspect < 1.0;

    // 50mm-equivalent FOV (38-39deg) avoiding wide-angle distortion
    const targetFov = isPortrait ? CAMERA_CONFIG.portraitFov : CAMERA_CONFIG.landscapeFov;
    if (Math.abs(persp.fov - targetFov) > 0.05) {
      persp.fov = THREE.MathUtils.damp(persp.fov, targetFov, 7, dt);
      persp.updateProjectionMatrix();
    }

    const p = THREE.MathUtils.clamp(rt.scrollProgress, 0, 1);

    // Preload next alcove ahead during hold phases
    if (p >= 0.22 && p < 0.5) {
      schedulePreloadAlcoveAtlases(1, storeState.atlasTier);
    } else if (p >= 0.54) {
      schedulePreloadAlcoveAtlases(2, storeState.atlasTier);
    }

    // Frame whole alcove cleanly with equal horizontal & vertical margins from canvas aspect
    const halfFovTan = Math.tan(THREE.MathUtils.degToRad(persp.fov * 0.5));
    const singleHalfW = ALCOVE_DIMENSIONS.width * 0.54;
    const singleHalfH = ALCOVE_DIMENSIONS.height * 0.53;

    const reqSingleZ = Math.max(
      singleHalfW / (halfFovTan * Math.max(0.42, canvasAspect)),
      singleHalfH / halfFovTan
    );

    const panoHalfW = (ALCOVE_DIMENSIONS.spacingX + ALCOVE_DIMENSIONS.width * 0.52) * 1.06;
    const reqPanoZ = panoHalfW / (halfFovTan * Math.max(0.42, canvasAspect));

    // Gentle Z dolly-in during 0-22% entrance + lateral pushback arc during horizontal moves + wide panorama pullback 89-100%
    const doorExtraZ = (1 - smootherstep(0.0, 0.22, p)) * 1.35;
    const sweep12 = Math.sin(smootherstep(0.41, 0.56, p) * Math.PI) * 0.45;
    const sweep23 = Math.sin(smootherstep(0.72, 0.81, p) * Math.PI) * 0.45;
    const panoramaWeight = smootherstep(0.89, 1.0, p);

    const targetX = evaluateCorridorX(p);
    const targetZ =
      THREE.MathUtils.lerp(reqSingleZ, Math.max(24.5, reqPanoZ), panoramaWeight) +
      doorExtraZ +
      sweep12 +
      sweep23;

    desiredPosRef.current.set(targetX, levelY, targetZ);
    desiredLookRef.current.set(targetX, levelY, 0);

    // Cross-fade fog per capsule milestone
    let targetFogDensity = WARDROBE_CAPSULES[0].palette.fogDensity;
    if (p < 0.42) {
      fogColors.target.copy(fogColors.nocturne);
      targetFogDensity = WARDROBE_CAPSULES[0].palette.fogDensity;
    } else if (p < 0.58) {
      const u = smootherstep(0.42, 0.58, p);
      fogColors.target.lerpColors(fogColors.nocturne, fogColors.cote, u);
      targetFogDensity = THREE.MathUtils.lerp(
        WARDROBE_CAPSULES[0].palette.fogDensity,
        WARDROBE_CAPSULES[1].palette.fogDensity,
        u
      );
    } else if (p < 0.72) {
      fogColors.target.copy(fogColors.cote);
      targetFogDensity = WARDROBE_CAPSULES[1].palette.fogDensity;
    } else if (p < 0.83) {
      const u = smootherstep(0.72, 0.83, p);
      fogColors.target.lerpColors(fogColors.cote, fogColors.kyoto, u);
      targetFogDensity = THREE.MathUtils.lerp(
        WARDROBE_CAPSULES[1].palette.fogDensity,
        WARDROBE_CAPSULES[2].palette.fogDensity,
        u
      );
    } else {
      const u = smootherstep(0.89, 1.0, p);
      fogColors.target.lerpColors(fogColors.kyoto, fogColors.wide, u);
      targetFogDensity = THREE.MathUtils.lerp(WARDROBE_CAPSULES[2].palette.fogDensity, 0.008, u);
    }

    const qSettings = QUALITY_TIER_SETTINGS[storeState.qualityTier];
    targetFogDensity *= qSettings.fogDensityMultiplier;

    camera.up.set(0, 1, 0);

    if (rt.reducedMotion) {
      const targetCapsule = WARDROBE_CAPSULES[rt.activeAlcoveIndex] ?? WARDROBE_CAPSULES[0];
      camera.position.set(targetCapsule.alcoveX, levelY, reqSingleZ);
      lookTargetRef.current.set(targetCapsule.alcoveX, levelY, 0);
      camera.lookAt(lookTargetRef.current);
      if (fogRef.current) {
        fogRef.current.color.set(targetCapsule.palette.fogColor);
        fogRef.current.density = targetCapsule.palette.fogDensity * qSettings.fogDensityMultiplier;
      }
      rt.cameraVelX = 0;
      rt.cameraX = camera.position.x;
      rt.cameraSettling = false;
      prevCamXRef.current = camera.position.x;
      return;
    }

    const stillPos = easing.damp3(
      camera.position,
      desiredPosRef.current,
      CAMERA_CONFIG.smoothTime,
      dt
    );
    const stillLook = easing.damp3(
      lookTargetRef.current,
      desiredLookRef.current,
      CAMERA_CONFIG.smoothTime,
      dt
    );
    camera.lookAt(lookTargetRef.current);

    if (fogRef.current) {
      easing.dampC(fogRef.current.color, fogColors.target, 0.25, dt);
      fogRef.current.density = THREE.MathUtils.damp(
        fogRef.current.density,
        targetFogDensity,
        CAMERA_CONFIG.lambda,
        dt
      );
    }

    const instantVelX = (camera.position.x - prevCamXRef.current) / Math.max(0.008, dt);
    rt.cameraVelX = THREE.MathUtils.damp(rt.cameraVelX, instantVelX, 8, dt);
    rt.cameraX = camera.position.x;
    rt.cameraSettling = stillPos || stillLook || Math.abs(rt.cameraVelX) > 0.01;
    prevCamXRef.current = camera.position.x;
  });

  return null;
};
