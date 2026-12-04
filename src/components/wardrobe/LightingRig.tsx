import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { easing } from 'maath';
import {
  ALCOVE_DIMENSIONS,
  QUALITY_TIER_SETTINGS,
  WardrobeCapsuleConfig,
  WARDROBE_CAPSULES,
} from '../../config/wardrobeConfig';
import { useWardrobeStore } from './wardrobeStore';

/** Subtle lens vignette & optional shallow peripheral softness on desktop high tier */
const AtelierLensShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uVignetteAmount: { value: 0.28 },
    uDofAmount: { value: 0.0 },
    uFocusUv: { value: new THREE.Vector2(0.55, 0.45) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uVignetteAmount;
    uniform float uDofAmount;
    uniform vec2 uFocusUv;
    varying vec2 vUv;

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;

      if (uDofAmount > 0.001) {
        vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
        float dFocus = length((vUv - uFocusUv) * aspect);
        float blurMask = smoothstep(0.32, 0.92, dFocus) * uDofAmount;
        if (blurMask > 0.002) {
          vec2 texel = (1.0 / uResolution) * (1.2 + blurMask * 2.2);
          vec3 s1 = texture2D(tDiffuse, vUv + vec2(texel.x, texel.y)).rgb;
          vec3 s2 = texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y)).rgb;
          vec3 s3 = texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y)).rgb;
          vec3 s4 = texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb;
          vec3 soft = (col + s1 + s2 + s3 + s4) * 0.2;
          col = mix(col, soft, clamp(blurMask * 0.55, 0.0, 0.45));
        }
      }

      // Soft studio edge vignette preserving midtone clarity
      vec2 centered = (vUv - 0.5) * 1.4142;
      float vig = smoothstep(0.48, 1.28, length(centered));
      col *= (1.0 - vig * uVignetteAmount);

      gl_FragColor = vec4(col, base.a);
    }
  `,
};

/**
 * Configures Three.js WebGLRenderer color grading (`ACESFilmicToneMapping`, exposure ~1.0,
 * `SRGBColorSpace`, `PCFSoftShadowMap`) and renders studio softbox HDRI lighting.
 */
export const StudioRendererAndEnvironment: React.FC = () => {
  const { gl } = useThree();
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = q.enableShadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl, q.enableShadows]);

  return (
    <>
      <ambientLight intensity={q.enableReflections ? 0.34 : 0.48} color="#EFECE6" />
      <directionalLight position={[0, 3.2, 4.5]} intensity={0.42} color="#F7F2EA" />

      {q.enableReflections && (
        <Environment resolution={q.envResolution}>
          <group>
            {/* Soft diffused overhead ceiling softbox (controlled peak so steel reads brushed, never blown out) */}
            <Lightformer
              form="rect"
              intensity={1.25}
              color="#FFF9F0"
              scale={[16, 3.6, 1]}
              position={[0, 4.8, 1.4]}
              rotation={[Math.PI * 0.42, 0, 0]}
            />
            {/* Cool architectural rim strip behind corridor for cloth edge carving */}
            <Lightformer
              form="rect"
              intensity={1.0}
              color="#CFE3F6"
              scale={[18, 2.4, 1]}
              position={[0, 2.2, -5.5]}
              rotation={[0, 0, 0]}
            />
            {/* Soft horizontal brushed-metal bounce panels */}
            <Lightformer
              form="rect"
              intensity={0.85}
              color="#EBE8E1"
              scale={[12, 2.0, 1]}
              position={[-6, 1.4, 2.5]}
              rotation={[0, Math.PI * 0.4, 0]}
            />
            <Lightformer
              form="rect"
              intensity={0.85}
              color="#EBE8E1"
              scale={[12, 2.0, 1]}
              position={[6, 1.4, 2.5]}
              rotation={[0, -Math.PI * 0.4, 0]}
            />
          </group>
        </Environment>
      )}
    </>
  );
};

/**
 * Per-Alcove 3-point boutique lighting rig:
 * - Warm overhead-front key spotlight (penumbra 0.84) casting PCFSoft shadows onto back plaster wall & plinth
 * - Neutral-cool back rim light separating garments cleanly from dark alcove walls
 * - Capsule accent color isolated strictly to the back-wall cove glow & recessed plinth floor wash
 *   (NEVER tinting front garment surfaces)
 * - Dynamic gentle focus boost following hovered or centered garment
 */
export const AlcoveLights: React.FC<{
  capsule: WardrobeCapsuleConfig;
  capsuleIndex: number;
}> = ({ capsule, capsuleIndex }) => {
  const keySpotRef = useRef<THREE.SpotLight>(null);
  const rimSpotRef = useRef<THREE.SpotLight>(null);
  const focusSpotRef = useRef<THREE.SpotLight>(null);
  const backWallGlowRef = useRef<THREE.PointLight>(null);

  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  const mainTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(capsule.alcoveX, 0.15, -0.15);
    return o;
  }, [capsule.alcoveX]);

  const focusTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(capsule.alcoveX, 0.72, -0.12);
    return o;
  }, [capsule.alcoveX]);

  const wallTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(capsule.alcoveX, 0.25, -ALCOVE_DIMENSIONS.depth * 0.5);
    return o;
  }, [capsule.alcoveX]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.1, rawDelta);
    const rt = useWardrobeStore.getState().runtime;
    const isNear =
      Math.abs(capsuleIndex - rt.activeAlcoveIndex) <= 1 || rt.scrollProgress >= 0.84;
    if (!isNear) return;

    const progress = rt.scrollProgress;
    const entranceFade =
      capsuleIndex === 0 ? THREE.MathUtils.clamp((progress - 0.08) / 0.18, 0.22, 1) : 1;
    const distWeight =
      1 - THREE.MathUtils.clamp(Math.abs(rt.cameraX - capsule.alcoveX) / 10, 0, 0.55);

    if (keySpotRef.current) {
      keySpotRef.current.intensity = THREE.MathUtils.damp(
        keySpotRef.current.intensity,
        24.0 * distWeight,
        6,
        dt
      );
    }

    if (rimSpotRef.current) {
      rimSpotRef.current.intensity = THREE.MathUtils.damp(
        rimSpotRef.current.intensity,
        10.5 * entranceFade * distWeight,
        6,
        dt
      );
    }

    if (backWallGlowRef.current) {
      backWallGlowRef.current.intensity = THREE.MathUtils.damp(
        backWallGlowRef.current.intensity,
        2.2 * entranceFade * distWeight,
        5,
        dt
      );
    }

    // Track hovered garment gently with focus spotlight so hovered item picks up extra studio sheen
    let targetHoverX = capsule.alcoveX;
    let targetHoverY = 0.74;
    let hoverBoost = 0;

    if (rt.hoveredId) {
      const hoveredPhys = rt.itemPhysics.get(rt.hoveredId);
      if (hoveredPhys && hoveredPhys.capsule === capsule.id) {
        const tierKey = hoveredPhys.placement === 'lower-rail' ? 'lower' : 'upper';
        const rail = rt.rails.get(`${capsule.id}:${tierKey}`);
        const scrollOff = rail && hoveredPhys.placement !== 'plinth' ? rail.scrollOffset : 0;
        targetHoverX = capsule.alcoveX + hoveredPhys.packedX + scrollOff;
        targetHoverY =
          hoveredPhys.placement === 'upper-rail'
            ? 0.82
            : hoveredPhys.placement === 'lower-rail'
            ? -0.35
            : ALCOVE_DIMENSIONS.plinthY + 0.12;
        hoverBoost = 1;
      }
    }

    focusTarget.position.x = THREE.MathUtils.damp(focusTarget.position.x, targetHoverX, 9, dt);
    focusTarget.position.y = THREE.MathUtils.damp(focusTarget.position.y, targetHoverY, 9, dt);

    if (focusSpotRef.current) {
      focusSpotRef.current.intensity = THREE.MathUtils.damp(
        focusSpotRef.current.intensity,
        hoverBoost * 8.5 * distWeight,
        9,
        dt
      );
    }
  });

  return (
    <group>
      <primitive object={mainTarget} />
      <primitive object={focusTarget} />
      <primitive object={wallTarget} />

      {/* Warm Studio Key Spotlight from upper-front casting soft shadows onto dark plaster wall & plinth */}
      <spotLight
        ref={keySpotRef}
        target={mainTarget}
        position={[capsule.alcoveX, 2.35, 2.45]}
        color="#FFF1DC"
        intensity={24.0}
        angle={0.62}
        penumbra={0.84}
        distance={14}
        decay={1.2}
        castShadow={q.enableShadows}
        shadow-mapSize-width={q.shadowMapSize}
        shadow-mapSize-height={q.shadowMapSize}
        shadow-camera-near={0.6}
        shadow-camera-far={9.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
      />

      {/* Cool Rear Rim Light carving shoulder/hem edges cleanly away from dark backdrop */}
      <spotLight
        ref={rimSpotRef}
        target={mainTarget}
        position={[capsule.alcoveX, 1.55, -0.96]}
        color="#D0E3F7"
        intensity={10.5}
        angle={0.9}
        penumbra={0.92}
        distance={9}
        decay={1.4}
      />

      {/* Hover / Selection Soft Studio Highlight Spot */}
      <spotLight
        ref={focusSpotRef}
        target={focusTarget}
        position={[capsule.alcoveX, 1.85, 2.1]}
        color="#FFF7EA"
        intensity={0}
        angle={0.34}
        penumbra={0.92}
        distance={8}
        decay={1.5}
      />

      {/* Wide diffuse grazing accent wash strictly on back architectural plaster wall */}
      <pointLight
        ref={backWallGlowRef}
        position={[capsule.alcoveX, 0.75, -0.78]}
        color={capsule.palette.accentColor}
        intensity={2.2}
        distance={4.8}
        decay={1.5}
      />
    </group>
  );
};

/**
 * Boutique Post-Processing Pipeline:
 * - High tier: GTAO, restrained bloom, vignette, and shallow peripheral softness.
 * - Medium / low tiers: render directly to avoid the extra full-screen passes.
 */
export const WardrobePostProcessing: React.FC = () => {
  const { gl, scene, camera, size } = useThree();
  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const reducedMotion = useWardrobeStore((s) => s.runtime.reducedMotion);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  const enableComposer = !reducedMotion && (q.enableAO || q.enableBloom);

  const pipeline = useMemo(() => {
    if (!enableComposer) return null;

    const composer = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    let gtaoPass: GTAOPass | null = null;
    if (q.enableAO) {
      gtaoPass = new GTAOPass(scene, camera, Math.max(256, size.width), Math.max(256, size.height));
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = qualityTier === 'high' ? 0.34 : 0.24;
      gtaoPass.updateGtaoMaterial({
        radius: 0.24,
        distanceExponent: 2.0,
        thickness: 1.0,
        samples: qualityTier === 'high' ? 12 : 8,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 8,
        depthPhi: 2,
        normalPhi: 3,
        radius: 3,
        rings: 1,
        samples: 6,
      });
      composer.addPass(gtaoPass);
    }

    let bloomPass: UnrealBloomPass | null = null;
    if (q.enableBloom) {
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(size.width, size.height),
        qualityTier === 'high' ? 0.045 : 0.03,
        0.18,
        2.25
      );
      composer.addPass(bloomPass);
    }

    const lensPass = new ShaderPass(AtelierLensShader);
    lensPass.uniforms.uResolution.value.set(size.width, size.height);
    lensPass.uniforms.uVignetteAmount.value = q.enableVignette ? 0.26 : 0;
    lensPass.uniforms.uDofAmount.value = q.enableDOF ? 0.22 : 0;
    composer.addPass(lensPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    return { composer, gtaoPass, bloomPass, lensPass };
    // Rebuild pipeline cleanly only when pass topology changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableComposer, gl, scene, camera, q.enableAO, q.enableBloom, q.enableDOF, q.enableVignette, qualityTier]);

  useEffect(() => {
    if (!pipeline) return;
    const pr = gl.getPixelRatio();
    pipeline.composer.setPixelRatio(pr);
    pipeline.composer.setSize(size.width, size.height);
    pipeline.gtaoPass?.setSize(
      Math.max(256, Math.ceil(size.width * pr * 0.5)),
      Math.max(256, Math.ceil(size.height * pr * 0.5))
    );
    pipeline.lensPass.uniforms.uResolution.value.set(size.width, size.height);
  }, [gl, pipeline, size.height, size.width]);

  useEffect(() => {
    return () => {
      if (pipeline) {
        pipeline.gtaoPass?.dispose();
        pipeline.bloomPass?.dispose();
        pipeline.composer.dispose();
      }
    };
  }, [pipeline]);

  // Update shallow DOF anchor subtly toward active/hovered rail center, then render composer at priority 1
  const dofTargetX = useRef(0.58);
  const dofTargetY = useRef(0.46);
  const previousScrollProgress = useRef(useWardrobeStore.getState().runtime.scrollProgress);
  const focusVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    if (!pipeline) return;
    const dt = Math.min(0.1, rawDelta);
    const rt = useWardrobeStore.getState().runtime;
    const scrolling = Math.abs(rt.scrollProgress - previousScrollProgress.current) > 0.0001 || rt.cameraSettling;
    previousScrollProgress.current = rt.scrollProgress;
    pipeline.lensPass.uniforms.uDofAmount.value = scrolling ? 0 : q.enableDOF ? 0.22 : 0;

    let wantU = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 0.62 : 0.5;
    let wantV = 0.48;

    if (rt.hoveredId) {
      const phys = rt.itemPhysics.get(rt.hoveredId);
      if (phys) {
        const capCfg = WARDROBE_CAPSULES.find((c) => c.id === phys.capsule);
        const ax = capCfg ? capCfg.alcoveX : 0;
        const tierKey = phys.placement === 'lower-rail' ? 'lower' : 'upper';
        const rail = rt.rails.get(`${phys.capsule}:${tierKey}`);
        const scrollOff = rail && phys.placement !== 'plinth' ? rail.scrollOffset : 0;
        const wy =
          phys.placement === 'upper-rail'
            ? ALCOVE_DIMENSIONS.upperRailY - 0.45
            : phys.placement === 'lower-rail'
            ? ALCOVE_DIMENSIONS.lowerRailY - 0.35
            : ALCOVE_DIMENSIONS.plinthY + 0.1;
        const wz =
          phys.placement === 'upper-rail'
            ? ALCOVE_DIMENSIONS.upperRailZ
            : phys.placement === 'lower-rail'
            ? ALCOVE_DIMENSIONS.lowerRailZ
            : ALCOVE_DIMENSIONS.plinthZ;

        focusVec.set(ax + phys.packedX + scrollOff, wy, wz).project(camera);
        wantU = THREE.MathUtils.clamp(focusVec.x * 0.5 + 0.5, 0.25, 0.85);
        wantV = THREE.MathUtils.clamp(focusVec.y * 0.5 + 0.5, 0.2, 0.8);
      }
    }

    dofTargetX.current = THREE.MathUtils.damp(dofTargetX.current, wantU, 6, dt);
    dofTargetY.current = THREE.MathUtils.damp(dofTargetY.current, wantV, 6, dt);
    pipeline.lensPass.uniforms.uFocusUv.value.set(dofTargetX.current, dofTargetY.current);

    pipeline.composer.render();
  }, enableComposer ? 1 : 0);

  return null;
};
