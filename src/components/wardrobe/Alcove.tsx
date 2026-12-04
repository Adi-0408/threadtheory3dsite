import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  ALCOVE_DIMENSIONS,
  QUALITY_TIER_SETTINGS,
  WardrobeCapsuleConfig,
} from '../../config/wardrobeConfig';
import { getWardrobeItemsForRail } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { getWallPlasterMaps } from './garmentMaterials';
import { HangingShirt } from './HangingShirt';
import { AlcoveLights } from './LightingRig';
import { PlinthShowcase } from './PlinthShowcase';
import { Rail } from './Rail';
import { useWardrobeStore } from './wardrobeStore';
import { useDisposeOnUnmount } from './useDisposeOnUnmount';

function createSoftArchitecturalWordTexture(word: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fontSize = word.length > 5 ? 290 : 380;
    ctx.font = `700 ${fontSize}px "Archivo", "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Subtle soft atmospheric blur so architectural word sits seamlessly behind clothes at 4-6% opacity
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = color;
    ctx.fillText(word, canvas.width / 2, canvas.height / 2 + 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBakedContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0,0,0,0.88)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface AlcoveProps {
  capsule: WardrobeCapsuleConfig;
  capsuleIndex: number;
  onCursorMode: (mode: CursorMode) => void;
}

export const Alcove: React.FC<AlcoveProps> = ({
  capsule,
  capsuleIndex,
  onCursorMode,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const wordMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  const plasterMaps = useMemo(() => getWallPlasterMaps(), []);
  const wordTexture = useMemo(
    () => createSoftArchitecturalWordTexture(capsule.word, capsule.palette.wordColor),
    [capsule.word, capsule.palette.wordColor]
  );
  const contactShadowTex = useMemo(() => createBakedContactShadowTexture(), []);
  useDisposeOnUnmount(wordTexture);
  useDisposeOnUnmount(contactShadowTex);

  const { upperItems, lowerItems, plinthItems } = useMemo(
    () => ({
      upperItems: getWardrobeItemsForRail(capsule.id, 'upper-rail'),
      lowerItems: getWardrobeItemsForRail(capsule.id, 'lower-rail'),
      plinthItems: getWardrobeItemsForRail(capsule.id, 'plinth'),
    }),
    [capsule.id]
  );

  // Unified alcove +-1 render culling & gentle architectural word fade
  useFrame((_, rawDelta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(0.1, rawDelta);
    const rt = useWardrobeStore.getState().runtime;

    const isVisible =
      Math.abs(capsuleIndex - rt.activeAlcoveIndex) <= 1 || rt.scrollProgress >= 0.84;

    g.visible = isVisible;
    if (!isVisible) return;

    const distWeight =
      1 - THREE.MathUtils.clamp(Math.abs(rt.cameraX - capsule.alcoveX) / 10, 0, 0.65);

    if (wordMatRef.current) {
      // Strictly subtle 4-6% architectural stencil opacity so it never competes with garments
      wordMatRef.current.opacity = THREE.MathUtils.damp(
        wordMatRef.current.opacity,
        0.055 * distWeight,
        5,
        dt
      );
    }
  });

  const { width, depth, floorY, ceilingY, ledStripY } = ALCOVE_DIMENSIONS;
  const wallHeight = ceilingY - floorY;
  const wallCenterY = (ceilingY + floorY) * 0.5;
  const halfW = width * 0.5;

  return (
    <group ref={groupRef} name={`alcove-${capsule.id}`}>
      {/* Boutique 3-point key, cool rim & isolated background cove glow */}
      <AlcoveLights capsule={capsule} capsuleIndex={capsuleIndex} />

      {/* Micro-textured dark architectural plaster back wall receiving garment soft shadows */}
      <mesh
        position={[capsule.alcoveX, wallCenterY, -depth * 0.5]}
        receiveShadow={q.enableShadows}
      >
        <planeGeometry args={[width, wallHeight]} />
        <meshStandardMaterial
          color={capsule.palette.wallTint}
          normalMap={plasterMaps.normalMap}
          normalScale={new THREE.Vector2(0.28, 0.28)}
          roughnessMap={plasterMaps.roughnessMap}
          roughness={0.92}
          metalness={0.04}
        />
      </mesh>

      {/* Architectural slatted acoustic panel pilasters along left/right back wall edges */}
      {[-halfW + 0.18, halfW - 0.18].map((px, i) => (
        <mesh
          key={`pilaster-${i}`}
          position={[capsule.alcoveX + px, wallCenterY, -depth * 0.5 + 0.025]}
          receiveShadow={q.enableShadows}
        >
          <boxGeometry args={[0.14, wallHeight, 0.04]} />
          <meshStandardMaterial color="#0A0A0C" roughness={0.86} metalness={0.12} />
        </mesh>
      ))}

      {/* Left & Right dark matte side walls + front chrome frame blades */}
      {[-halfW, halfW].map((wx, idx) => (
        <group key={idx} position={[capsule.alcoveX + wx, wallCenterY, 0]}>
          <mesh rotation={[0, idx === 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0]} receiveShadow={q.enableShadows}>
            <planeGeometry args={[depth, wallHeight]} />
            <meshStandardMaterial
              color="#0A0A0D"
              normalMap={plasterMaps.normalMap}
              normalScale={new THREE.Vector2(0.2, 0.2)}
              roughness={0.9}
              metalness={0.08}
            />
          </mesh>
          <mesh position={[0, 0, depth * 0.5]}>
            <boxGeometry args={[0.018, wallHeight, 0.018]} />
            <meshStandardMaterial color="#9E9B93" metalness={0.94} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Slim architectural warm LED grazing strip above the rail */}
      <group position={[capsule.alcoveX, ledStripY, -depth * 0.5 + 0.12]}>
        <mesh>
          <boxGeometry args={[width * 0.86, 0.024, 0.045]} />
          <meshStandardMaterial color="#151518" roughness={0.5} metalness={0.6} />
        </mesh>
        <mesh position={[0, -0.013, 0]}>
          <boxGeometry args={[width * 0.84, 0.008, 0.018]} />
          <meshBasicMaterial color="#FFEAD0" toneMapped={false} />
        </mesh>
      </group>

      {/* Ceiling & dark satin gallery floor receiving plinth/garment shadows */}
      <mesh position={[capsule.alcoveX, ceilingY, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#08080A" roughness={0.92} />
      </mesh>
      <mesh
        position={[capsule.alcoveX, floorY, 0.25]}
        rotation={[-Math.PI * 0.5, 0, 0]}
        receiveShadow={q.enableShadows}
      >
        <planeGeometry args={[width, depth + 1.4]} />
        <meshStandardMaterial color="#070709" metalness={0.16} roughness={0.54} />
      </mesh>

      <mesh
        position={[capsule.alcoveX, floorY + 0.005, ALCOVE_DIMENSIONS.plinthZ]}
        rotation={[-Math.PI * 0.5, 0, 0]}
      >
        <planeGeometry args={[4.4, 1.8]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.82} depthWrite={false} />
      </mesh>

      {/* Softly blurred capsule wordmark etched into back plaster wall at ~5% opacity */}
      <mesh position={[capsule.alcoveX, 0.22, -depth * 0.5 + 0.03]}>
        <planeGeometry args={[width * 0.82, width * 0.2]} />
        <meshBasicMaterial
          ref={wordMatRef}
          map={wordTexture}
          transparent
          opacity={0.055}
          depthWrite={false}
        />
      </mesh>

      <Rail capsuleId={capsule.id} tier="upper" alcoveX={capsule.alcoveX} onCursorMode={onCursorMode} />
      {upperItems.map((item) => (
        <HangingShirt key={item.id} item={item} alcoveX={capsule.alcoveX} onCursorMode={onCursorMode} />
      ))}

      <Rail capsuleId={capsule.id} tier="lower" alcoveX={capsule.alcoveX} onCursorMode={onCursorMode} />
      {lowerItems.map((item) => (
        <HangingShirt key={item.id} item={item} alcoveX={capsule.alcoveX} onCursorMode={onCursorMode} />
      ))}

      <PlinthShowcase
        alcoveX={capsule.alcoveX}
        capsuleId={capsule.id}
        items={plinthItems}
        onCursorMode={onCursorMode}
      />
    </group>
  );
};
