import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useDisposeOnUnmount } from './useDisposeOnUnmount';
import { useFrame } from '@react-three/fiber';
import {
  ALCOVE_DIMENSIONS,
  PENDULUM_PHYSICS,
  QUALITY_TIER_SETTINGS,
  WARDROBE_CAPSULES,
} from '../../config/wardrobeConfig';
import { WARDROBE_ITEMS } from '../../data/wardrobe';
import { getBrushedSteelMaps, getWalnutWoodTextures } from './garmentMaterials';
import { useWardrobeStore } from './wardrobeStore';

/**
 * Instanced atelier hardware across all 3 alcoves:
 * - Sculpted curved walnut PBR wood hangers matching exact garment shoulder slopes (0mm gap)
 * - Matte-black powder-coated clip hanger bars with chrome pinch jaws straddling trouser waistbands
 * - Polished chrome swivel hooks aligned at uniform rail height
 * - Brushed stainless-steel machined rail end brackets
 */
export const InstancedHangers: React.FC = () => {
  const woodRef = useRef<THREE.InstancedMesh>(null);
  const clipBarRef = useRef<THREE.InstancedMesh>(null);
  const clipJawRef = useRef<THREE.InstancedMesh>(null);
  const hookRef = useRef<THREE.InstancedMesh>(null);
  const bracketRef = useRef<THREE.InstancedMesh>(null);
  const bracketAppliedRef = useRef(false);

  const qualityTier = useWardrobeStore((s) => s.qualityTier);
  const q = QUALITY_TIER_SETTINGS[qualityTier];

  const walnutTex = useMemo(() => getWalnutWoodTextures(), []);
  const steelMaps = useMemo(() => getBrushedSteelMaps(), []);

  const { woodItems, clipItems, hookItems, bracketPositions } = useMemo(() => {
    const wood = WARDROBE_ITEMS.filter((i) => i.hanger === 'wood');
    const clip = WARDROBE_ITEMS.filter((i) => i.hanger === 'clip');
    const hooks = [...wood, ...clip];

    const brackets: Array<{ x: number; y: number; z: number }> = [];
    const span = ALCOVE_DIMENSIONS.railVisibleHalfSpan + 0.055;
    for (const cap of WARDROBE_CAPSULES) {
      for (const bx of [-span, span]) {
        brackets.push({
          x: cap.alcoveX + bx,
          y: ALCOVE_DIMENSIONS.upperRailY,
          z: ALCOVE_DIMENSIONS.upperRailZ,
        });
        brackets.push({
          x: cap.alcoveX + bx * 0.96,
          y: ALCOVE_DIMENSIONS.lowerRailY,
          z: ALCOVE_DIMENSIONS.lowerRailZ,
        });
      }
    }

    return { woodItems: wood, clipItems: clip, hookItems: hooks, bracketPositions: brackets };
  }, []);

  const { woodGeo, clipBarGeo, clipJawGeo, hookGeo, bracketGeo } = useMemo(() => {
    // Carved walnut arched shoulder paddle bar matching exact upper-shoulder slope (-0.102m -> -0.158m)
    const woodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.215, -0.158, 0),
      new THREE.Vector3(-0.115, -0.122, 0.004),
      new THREE.Vector3(0, -0.102, 0.006),
      new THREE.Vector3(0.115, -0.122, 0.004),
      new THREE.Vector3(0.215, -0.158, 0),
    ]);
    const wGeo = new THREE.TubeGeometry(woodCurve, 22, 0.0115, 10, false);
    // Flatten slightly front-to-back & flare slightly vertically into beveled garment hanger paddles
    const wPos = wGeo.getAttribute('position');
    for (let i = 0; i < wPos.count; i++) {
      const px = wPos.getX(i);
      const flare = 0.85 + Math.pow(Math.abs(px) / 0.22, 1.4) * 0.55;
      wPos.setZ(i, wPos.getZ(i) * (0.72 + flare * 0.3));
    }
    wGeo.computeVertexNormals();

    // Matte black clip bar at y = -0.075m
    const cBarGeo = new THREE.BoxGeometry(0.35, 0.014, 0.018);
    cBarGeo.translate(0, -0.075, 0);

    // Chrome dual-sided pinch jaw straddling trouser waistband at y = -0.095..-0.118m
    const jawFront = new THREE.BoxGeometry(0.022, 0.044, 0.006);
    jawFront.translate(0, -0.096, 0.013);
    const jawBack = new THREE.BoxGeometry(0.022, 0.044, 0.006);
    jawBack.translate(0, -0.096, -0.013);
    // Merge front + back clamp jaws cleanly
    const cJawGeo = new THREE.BufferGeometry();
    const fPos = jawFront.getAttribute('position');
    const bPos = jawBack.getAttribute('position');
    const fIdx = jawFront.index!;
    const bIdx = jawBack.index!;
    const vCount = fPos.count + bPos.count;
    const mergedPos = new Float32Array(vCount * 3);
    const mergedNorm = new Float32Array(vCount * 3);
    const fNorm = jawFront.getAttribute('normal');
    const bNorm = jawBack.getAttribute('normal');
    for (let i = 0; i < fPos.count; i++) {
      mergedPos.set([fPos.getX(i), fPos.getY(i), fPos.getZ(i)], i * 3);
      mergedNorm.set([fNorm.getX(i), fNorm.getY(i), fNorm.getZ(i)], i * 3);
    }
    for (let i = 0; i < bPos.count; i++) {
      mergedPos.set([bPos.getX(i), bPos.getY(i), bPos.getZ(i)], (fPos.count + i) * 3);
      mergedNorm.set([bNorm.getX(i), bNorm.getY(i), bNorm.getZ(i)], (fPos.count + i) * 3);
    }
    const mergedIndices = new Uint16Array(fIdx.count + bIdx.count);
    for (let i = 0; i < fIdx.count; i++) mergedIndices[i] = fIdx.getX(i);
    for (let i = 0; i < bIdx.count; i++) mergedIndices[fIdx.count + i] = bIdx.getX(i) + fPos.count;
    cJawGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    cJawGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
    cJawGeo.setIndex(new THREE.BufferAttribute(mergedIndices, 1));

    // Uniform height chrome swivel hook seating smoothly over the steel rail (y=0 center!)
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.022, -0.008, 0),
      new THREE.Vector3(-0.012, 0.028, 0),
      new THREE.Vector3(0.02, 0.024, 0),
      new THREE.Vector3(0.023, -0.006, 0),
      new THREE.Vector3(0.002, -0.044, 0),
      new THREE.Vector3(0, -0.098, 0),
    ]);
    const hkGeo = new THREE.TubeGeometry(hCurve, 20, 0.0046, 8, false);

    // Machined brushed-steel end collars
    const brGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.078, 16);
    brGeo.rotateZ(Math.PI * 0.5);

    return { woodGeo: wGeo, clipBarGeo: cBarGeo, clipJawGeo: cJawGeo, hookGeo: hkGeo, bracketGeo: brGeo };
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const jawDummy = useMemo(() => new THREE.Object3D(), []);
  const offsetVec = useMemo(() => new THREE.Vector3(), []);
  useDisposeOnUnmount(woodGeo);
  useDisposeOnUnmount(clipBarGeo);
  useDisposeOnUnmount(clipJawGeo);
  useDisposeOnUnmount(hookGeo);
  useDisposeOnUnmount(bracketGeo);
  const alcoveXMap = useMemo(() => {
    const m = new Map<string, number>();
    WARDROBE_CAPSULES.forEach((c) => m.set(c.id, c.alcoveX));
    return m;
  }, []);

  useFrame((state) => {
    const woodMesh = woodRef.current;
    const clipBarMesh = clipBarRef.current;
    const clipJawMesh = clipJawRef.current;
    const hookMesh = hookRef.current;
    const bracketMesh = bracketRef.current;
    if (!woodMesh || !clipBarMesh || !clipJawMesh || !hookMesh) return;

    if (bracketMesh && !bracketAppliedRef.current) {
      bracketPositions.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bracketMesh.setMatrixAt(i, dummy.matrix);
      });
      bracketMesh.instanceMatrix.needsUpdate = true;
      bracketAppliedRef.current = true;
    }

    const rt = useWardrobeStore.getState().runtime;
    const elapsed = state.clock.elapsedTime;
    const visibleSpan = ALCOVE_DIMENSIONS.railVisibleHalfSpan + 0.04;

    const computeItemTransform = (item: (typeof WARDROBE_ITEMS)[number]) => {
      const phys = rt.itemPhysics.get(item.id);
      const alcoveIdx = item.capsule === 'nocturne' ? 0 : item.capsule === 'cote' ? 1 : 2;
      const inAlcoveRange =
        Math.abs(alcoveIdx - rt.activeAlcoveIndex) <= 1 || rt.scrollProgress >= 0.84;

      if (!phys || phys.detached || !inAlcoveRange || phys.filterOpacity < 0.04) {
        return null;
      }

      const tier = phys.placement === 'upper-rail' ? 'upper' : 'lower';
      const rail = rt.rails.get(`${item.capsule}:${tier}`);
      const scrollOff = rail ? rail.scrollOffset : 0;
      const localX = phys.packedX + phys.collisionOffsetX + scrollOff;

      if (Math.abs(localX) > visibleSpan) {
        return null;
      }

      const alcoveX = alcoveXMap.get(item.capsule) ?? 0;
      const railY =
        phys.placement === 'upper-rail'
          ? ALCOVE_DIMENSIONS.upperRailY
          : ALCOVE_DIMENSIONS.lowerRailY;
      const railZ =
        phys.placement === 'upper-rail'
          ? ALCOVE_DIMENSIONS.upperRailZ
          : ALCOVE_DIMENSIONS.lowerRailZ;

      const idleSway = rt.reducedMotion
        ? 0
        : Math.sin(elapsed * PENDULUM_PHYSICS.idleSwayFreq + phys.idlePhase) *
          PENDULUM_PHYSICS.idleSwayAmplitude;

      return {
        x: alcoveX + localX,
        y: railY - phys.pullY + phys.hoverLiftY + phys.filterY,
        z: railZ + phys.pullZ,
        rotX: phys.pullTiltX,
        rotY: phys.flipAngle + phys.hoverTurnY,
        rotZ: phys.angle + phys.neighborLeanZ + idleSway,
        scale: phys.hoverScale * Math.min(1, phys.filterOpacity),
      };
    };

    woodItems.forEach((it, idx) => {
      const t = computeItemTransform(it);
      if (!t) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -99, 0);
      } else {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.rotX, t.rotY, t.rotZ);
        dummy.scale.setScalar(t.scale);
      }
      dummy.updateMatrix();
      woodMesh.setMatrixAt(idx, dummy.matrix);
    });

    clipItems.forEach((it, idx) => {
      const t = computeItemTransform(it);
      if (!t) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -99, 0);
        dummy.updateMatrix();
        clipBarMesh.setMatrixAt(idx, dummy.matrix);
        clipJawMesh.setMatrixAt(idx * 2, dummy.matrix);
        clipJawMesh.setMatrixAt(idx * 2 + 1, dummy.matrix);
      } else {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.rotX, t.rotY, t.rotZ);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        clipBarMesh.setMatrixAt(idx, dummy.matrix);

        // Position twin chrome pinch jaws onto +/-0.135m clip points in garment local space
        for (const [ji, clipOffX] of [-0.135, 0.135].entries()) {
          offsetVec.set(clipOffX, 0, 0).applyEuler(dummy.rotation).multiplyScalar(t.scale);
          jawDummy.position.copy(dummy.position);
          jawDummy.rotation.copy(dummy.rotation);
          jawDummy.scale.copy(dummy.scale);
          jawDummy.position.add(offsetVec);
          jawDummy.updateMatrix();
          clipJawMesh.setMatrixAt(idx * 2 + ji, jawDummy.matrix);
        }
      }
    });

    hookItems.forEach((it, idx) => {
      const t = computeItemTransform(it);
      if (!t) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -99, 0);
      } else {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.rotX * 0.3, t.rotY, t.rotZ * 0.35);
        dummy.scale.setScalar(t.scale);
      }
      dummy.updateMatrix();
      hookMesh.setMatrixAt(idx, dummy.matrix);
    });

    woodMesh.instanceMatrix.needsUpdate = true;
    clipBarMesh.instanceMatrix.needsUpdate = true;
    clipJawMesh.instanceMatrix.needsUpdate = true;
    hookMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="instanced-wardrobe-hardware">
      {/* Walnut PBR wood curved upper hangers */}
      <instancedMesh
        ref={woodRef}
        args={[woodGeo, undefined, woodItems.length]}
        frustumCulled={false}
        castShadow={qualityTier === 'high' && q.enableShadows}
      >
        <meshStandardMaterial
          map={walnutTex.map}
          normalMap={walnutTex.normalMap}
          normalScale={new THREE.Vector2(0.42, 0.42)}
          roughness={0.4}
          metalness={0.05}
        />
      </instancedMesh>

      {/* Matte black clip hanger bars */}
      <instancedMesh
        ref={clipBarRef}
        args={[clipBarGeo, undefined, clipItems.length]}
        frustumCulled={false}
        castShadow={qualityTier === 'high' && q.enableShadows}
      >
        <meshStandardMaterial color="#18181B" roughness={0.44} metalness={0.28} />
      </instancedMesh>

      {/* Chrome pinch jaws straddling bottoms waistbands */}
      <instancedMesh
        ref={clipJawRef}
        args={[clipJawGeo, undefined, clipItems.length * 2]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial
          color="#EAE8E2"
          metalness={0.96}
          roughness={0.14}
          clearcoat={0.25}
        />
      </instancedMesh>

      {/* Polished chrome swivel hooks */}
      <instancedMesh ref={hookRef} args={[hookGeo, undefined, hookItems.length]} frustumCulled={false}>
        <meshPhysicalMaterial
          color="#F3F1EC"
          metalness={0.98}
          roughness={0.08}
          clearcoat={0.35}
        />
      </instancedMesh>

      {/* Brushed stainless-steel machined rail brackets */}
      <instancedMesh
        ref={bracketRef}
        args={[bracketGeo, undefined, bracketPositions.length]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial
          color="#D8D6D0"
          normalMap={steelMaps.normalMap}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughnessMap={steelMaps.roughnessMap}
          metalness={0.94}
          roughness={0.2}
          anisotropy={0.85}
        />
      </instancedMesh>
    </group>
  );
};
