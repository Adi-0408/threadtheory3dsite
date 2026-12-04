import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Minus, Plus, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { GarmentSize, Product } from '../../data/products';
import type { WardrobeItem } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { getGarmentMeshBundle } from './garmentGeometry';
import {
  createGarmentMaterialSet,
  getWalnutWoodTextures,
  getWovenBrandLabelTexture,
} from './garmentMaterials';
import { loadCachedTexture, resolveAtlasUrlForTier } from './shirtTextures';
import { useWardrobeStore } from './wardrobeStore';
import { useGarmentMaterials } from './useGarmentMaterials';
import { useDisposeOnUnmount } from './useDisposeOnUnmount';

interface InspectionOverlayProps {
  item: WardrobeItem;
  onClose: () => void;
  onAddToBag: (product: Product, size: GarmentSize, quantity: number) => void;
  onCursorMode: (mode: CursorMode) => void;
}

const TurntableStageItem: React.FC<{
  item: WardrobeItem;
  rotYRef: React.MutableRefObject<number>;
  rotVelRef: React.MutableRefObject<number>;
  zoomRef: React.MutableRefObject<number>;
  draggingRef: React.MutableRefObject<boolean>;
}> = ({ item, rotYRef, rotVelRef, zoomRef, draggingRef }) => {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const foldedStackRef = useRef<THREE.Group>(null);
  const garmentGroupRef = useRef<THREE.Group>(null);
  const prevRotYRef = useRef(0);

  const isFoldedTee = item.type === 'folded-tee';
  const atlasTier = useWardrobeStore((s) => s.atlasTier);

  const bundle = useMemo(
    () => getGarmentMeshBundle(isFoldedTee ? 'tee' : item.type),
    [isFoldedTee, item.type]
  );
  const foldedBundle = useMemo(
    () => (isFoldedTee ? getGarmentMeshBundle('folded-tee') : null),
    [isFoldedTee]
  );

  const neckLabelTex = useMemo(() => getWovenBrandLabelTexture(), []);
  const walnutTex = useMemo(() => getWalnutWoodTextures(), []);

  const atlasUrl = useMemo(
    () => resolveAtlasUrlForTier(item.id, atlasTier),
    [item.id, atlasTier]
  );
  const atlasTex = useMemo(
    () => loadCachedTexture(atlasUrl, item, 'front', gl),
    [atlasUrl, item, gl]
  );

  const mats = useMemo(
    () => createGarmentMaterialSet(item, atlasTex, 0.35, bundle.hangOriginY),
    [item, atlasTex, bundle.hangOriginY]
  );
  const foldedMats = useMemo(
    () =>
      isFoldedTee && foldedBundle
        ? createGarmentMaterialSet(item, atlasTex, 0, foldedBundle.hangOriginY)
        : null,
    [isFoldedTee, foldedBundle, item, atlasTex]
  );
  useGarmentMaterials(mats);
  useGarmentMaterials(foldedMats);

  const grommetGeo = useMemo(() => new THREE.TorusGeometry(0.0052, 0.0018, 6, 12), []);
  const buttonGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 0.38, 14);
    g.rotateX(Math.PI * 0.5);
    return g;
  }, []);

  const { hangerBarGeo, hookGeo } = useMemo(() => {
    const barCurve =
      item.hanger === 'clip'
        ? new THREE.LineCurve3(new THREE.Vector3(-0.18, -0.075, 0), new THREE.Vector3(0.18, -0.075, 0))
        : new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.215, -0.158, 0),
            new THREE.Vector3(-0.115, -0.122, 0.004),
            new THREE.Vector3(0, -0.102, 0.006),
            new THREE.Vector3(0.115, -0.122, 0.004),
            new THREE.Vector3(0.215, -0.158, 0),
          ]);
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.022, -0.008, 0),
      new THREE.Vector3(-0.012, 0.028, 0),
      new THREE.Vector3(0.02, 0.024, 0),
      new THREE.Vector3(0.023, -0.006, 0),
      new THREE.Vector3(0.002, -0.044, 0),
      new THREE.Vector3(0, -0.098, 0),
    ]);
    return {
      hangerBarGeo: new THREE.TubeGeometry(barCurve, 22, item.hanger === 'clip' ? 0.007 : 0.0115, 10, false),
      hookGeo: new THREE.TubeGeometry(hookCurve, 18, 0.0046, 8, false),
    };
  }, [item.hanger]);
  useDisposeOnUnmount(grommetGeo);
  useDisposeOnUnmount(buttonGeo);
  useDisposeOnUnmount(hangerBarGeo);
  useDisposeOnUnmount(hookGeo);

  const unfoldProgressRef = useRef(isFoldedTee ? 0 : 1);

  useEffect(() => {
    if (!isFoldedTee) {
      unfoldProgressRef.current = 1;
      return;
    }
    unfoldProgressRef.current = 0;
    const proxy = { u: 0 };
    const tween = gsap.to(proxy, {
      u: 1,
      duration: 0.72,
      ease: 'expo.out',
      onUpdate: () => {
        unfoldProgressRef.current = proxy.u;
      },
    });
    return () => {
      tween.kill();
    };
  }, [isFoldedTee, item.id]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(1 / 30, rawDelta);
    const g = groupRef.current;
    if (!g) return;

    if (!draggingRef.current) {
      rotYRef.current += rotVelRef.current * dt;
      rotVelRef.current *= Math.exp(-4.5 * dt);
    }

    const angVel = (rotYRef.current - prevRotYRef.current) / Math.max(0.008, dt);
    prevRotYRef.current = rotYRef.current;

    mats.uniforms.uTime.value = state.clock.elapsedTime;
    mats.uniforms.uRotLag.value = THREE.MathUtils.clamp(-angVel * 0.04, -0.35, 0.35);

    g.rotation.y = rotYRef.current;
    const baseFitScale = item.type === 'cap' ? 2.4 : item.type === 'tote' ? 2.0 : 1.05;
    const s = THREE.MathUtils.damp(g.scale.x, zoomRef.current * baseFitScale, 10, dt);
    g.scale.setScalar(s);

    if (isFoldedTee && foldedStackRef.current && garmentGroupRef.current) {
      const u = unfoldProgressRef.current;
      foldedStackRef.current.visible = u < 0.75;
      foldedStackRef.current.scale.setScalar(1 + u * 0.2);
      foldedStackRef.current.rotation.x = -Math.PI * 0.3 * (1 - u);
      if (foldedMats) foldedMats.uniforms.uEdgeFade.value = Math.max(0, 1 - u * 1.45);

      const gScaleY = THREE.MathUtils.lerp(0.28, 1, u);
      const gScaleX = THREE.MathUtils.lerp(0.62, 1, u);
      garmentGroupRef.current.scale.set(gScaleX, gScaleY, 1);
      garmentGroupRef.current.position.y = THREE.MathUtils.lerp(-0.12, 0, u);
    }
  });

  const centerY = item.type === 'cap' || item.type === 'tote' ? 0 : -bundle.inspectCenterY;

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {isFoldedTee && foldedBundle && foldedMats && (
        <group ref={foldedStackRef} position={[0, -0.05, 0]} scale={1.4}>
          <mesh geometry={foldedBundle.bodyGeo} material={foldedMats.bodyMat} />
          <mesh geometry={foldedBundle.ribGeo} material={foldedMats.ribMat} />
        </group>
      )}

      <group ref={garmentGroupRef} position={[0, centerY, 0]}>
        {item.hanger !== 'folded' && (
          <>
            <mesh geometry={hangerBarGeo}>
              <meshStandardMaterial
                map={item.hanger === 'clip' ? null : walnutTex.map}
                normalMap={item.hanger === 'clip' ? null : walnutTex.normalMap}
                color={item.hanger === 'clip' ? '#18181B' : '#FFFFFF'}
                roughness={0.42}
                metalness={item.hanger === 'clip' ? 0.25 : 0.05}
              />
            </mesh>
            <mesh geometry={hookGeo}>
              <meshPhysicalMaterial color="#F3F1EC" metalness={0.98} roughness={0.08} />
            </mesh>
          </>
        )}

        <mesh geometry={bundle.bodyGeo} material={mats.bodyMat} />

        {bundle.ribGeo.getAttribute('position')?.count > 0 && (
          <mesh geometry={bundle.ribGeo} material={mats.ribMat} />
        )}

        {bundle.pocketGeo.getAttribute('position')?.count > 0 && (
          <mesh geometry={bundle.pocketGeo} material={mats.pocketMat} />
        )}

        {bundle.cordGeo && (
          <mesh geometry={bundle.cordGeo} material={mats.cordMat} />
        )}

        {bundle.buttons.map((b, bi) => (
          <mesh
            key={`insp-btn-${bi}`}
            geometry={buttonGeo}
            material={mats.buttonMat}
            position={b.pos}
            scale={b.radius}
          />
        ))}

        {bundle.grommets.map((gr, gi) => (
          <mesh key={`insp-grom-${gi}`} geometry={grommetGeo} position={gr.pos} rotation={gr.rot}>
            <meshStandardMaterial color="#DCDAD4" metalness={0.95} roughness={0.18} />
          </mesh>
        ))}

        {item.type !== 'cap' && item.type !== 'tote' && (
          <mesh position={bundle.neckLabelPos}>
            <planeGeometry args={[0.048, 0.014]} />
            <meshStandardMaterial map={neckLabelTex} roughness={0.62} />
          </mesh>
        )}
      </group>
    </group>
  );
};

export const InspectionOverlay: React.FC<InspectionOverlayProps> = ({
  item,
  onClose,
  onAddToBag,
  onCursorMode,
}) => {
  const { product } = item;
  const [selectedSize, setSelectedSize] = useState<GarmentSize | null>(
    item.sizes.length === 1 ? item.sizes[0] : null
  );
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const rotYRef = useRef(0);
  const rotVelRef = useRef(0.32);
  const zoomRef = useRef(1);
  const draggingRef = useRef(false);
  const feedbackTimers = useRef<number[]>([]);

  useEffect(() => () => {
    for (const timer of feedbackTimers.current) window.clearTimeout(timer);
    feedbackTimers.current = [];
  }, []);

  // Unified multi-pointer tracking: 1-pointer 360 rotate, 2-pointer pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDistRef = useRef<number | null>(null);
  const dragLastXRef = useRef(0);
  const dragLastTimeRef = useRef(0);

  // Desktop wheel zoom + trackpad pinch mapped cleanly into [0.85..2.15]
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setZoomLevel((z) =>
        Math.max(0.85, Math.min(2.15, Number((z - e.deltaY * 0.0014).toFixed(2))))
      );
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    zoomRef.current = zoomLevel;
  }, [zoomLevel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      draggingRef.current = true;
      dragLastXRef.current = e.clientX;
      dragLastTimeRef.current = performance.now();
      rotVelRef.current = 0;
      prevPinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      draggingRef.current = false;
      const pts = Array.from(pointersRef.current.values());
      prevPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (prevPinchDistRef.current !== null && prevPinchDistRef.current > 0) {
        const ratio = dist / prevPinchDistRef.current;
        setZoomLevel((z) =>
          Math.max(0.85, Math.min(2.15, Number((z * ratio).toFixed(2))))
        );
      }
      prevPinchDistRef.current = dist;
    } else if (pointersRef.current.size === 1 && draggingRef.current) {
      const now = performance.now();
      const dt = Math.max(8, now - dragLastTimeRef.current) / 1000;
      const dx = e.clientX - dragLastXRef.current;
      const dAngle = dx * 0.012;
      rotYRef.current += dAngle;
      rotVelRef.current = dAngle / dt;
      dragLastXRef.current = e.clientX;
      dragLastTimeRef.current = now;
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (pointersRef.current.size < 2) {
      prevPinchDistRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      draggingRef.current = false;
    } else if (pointersRef.current.size === 1) {
      const [pt] = Array.from(pointersRef.current.values());
      dragLastXRef.current = pt.x;
      dragLastTimeRef.current = performance.now();
      draggingRef.current = true;
    }
  };

  const handleAdd = () => {
    const size = selectedSize ?? (item.sizes.length === 1 ? item.sizes[0] : null);
    if (!size) {
      setSizeError(true);
      feedbackTimers.current.push(window.setTimeout(() => setSizeError(false), 600));
      return;
    }
    onAddToBag(product, size, quantity);
    setAddedFeedback(true);
    feedbackTimers.current.push(window.setTimeout(() => setAddedFeedback(false), 1400));
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full max-w-5xl max-h-[94svh] lg:max-h-[90svh] rounded-t-3xl lg:rounded-3xl border border-white/14 bg-[#101014]/95 overflow-hidden shadow-2xl flex flex-col lg:grid lg:grid-cols-12"
    >
      <button
        type="button"
        onClick={onClose}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') onCursorMode('pointer');
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') onCursorMode('default');
        }}
        aria-label="Return piece to wardrobe"
        className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 min-w-[44px] min-h-[44px] rounded-full border border-white/18 bg-black/55 backdrop-blur-md flex items-center justify-center hover:bg-[#F4F1EA] hover:text-[#141414] transition-colors"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Top/Left: 360 Turntable Stage with 1-finger rotate & 2-finger pinch / mouse wheel zoom */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') onCursorMode('grab');
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') onCursorMode('default');
        }}
        className="lg:col-span-7 relative h-[40svh] min-h-[250px] lg:h-[620px] shrink-0 bg-gradient-to-b from-[#16161C] via-[#0D0D11] to-[#08080A] border-b lg:border-b-0 lg:border-r border-white/10 touch-none"
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 1.85], fov: 36 }}
          gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
        >
          <ambientLight intensity={0.45} color="#EFECE6" />
          <spotLight position={[1.4, 2.2, 2.5]} intensity={14} angle={0.62} penumbra={0.85} color="#FFF2DF" />
          <spotLight position={[-1.4, 1.2, -2.0]} intensity={7} angle={0.8} penumbra={0.9} color="#D2E4F5" />
          <Environment resolution={64}>
            <Lightformer form="rect" intensity={2.2} scale={[10, 2, 1]} position={[0, 4, 2]} color="#FFF8EF" />
            <Lightformer form="rect" intensity={1.3} scale={[8, 2, 1]} position={[0, 1, -3]} color="#D2E4F6" />
          </Environment>
          <TurntableStageItem
            item={item}
            rotYRef={rotYRef}
            rotVelRef={rotVelRef}
            zoomRef={zoomRef}
            draggingRef={draggingRef}
          />
        </Canvas>

        <div className="pointer-events-none absolute inset-x-3 sm:inset-x-4 bottom-3 sm:bottom-4 flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-black/60 border border-white/15 font-mono-tech text-[9px] sm:text-[9.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
            {item.type === 'folded-tee'
              ? 'Unfolded 360° · Pinch / Scroll Zoom'
              : 'Drag 360° · Pinch / Scroll Zoom'}
          </span>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                rotYRef.current += Math.PI;
                rotVelRef.current = 0;
              }}
              aria-label="Flip 180 degrees"
              className="min-h-[44px] px-3 py-1.5 rounded-full bg-black/65 border border-white/18 font-mono-tech text-[9.5px] uppercase tracking-[0.14em] inline-flex items-center gap-1 hover:bg-[#F4F1EA] hover:text-[#141414] transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>180°</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomLevel((z) => (z > 1.3 ? 1 : 1.9));
              }}
              aria-label="Toggle fabric zoom"
              className="min-h-[44px] px-3 py-1.5 rounded-full bg-black/65 border border-white/18 font-mono-tech text-[9.5px] uppercase tracking-[0.14em] inline-flex items-center gap-1 hover:bg-[#F4F1EA] hover:text-[#141414] transition-colors"
            >
              {zoomLevel > 1.3 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
              <span>{zoomLevel.toFixed(1)}×</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Sheet (mobile/tablet <lg) / Right Details Column (desktop >=lg) */}
      <div className="lg:col-span-5 p-5 sm:p-7 lg:p-8 flex-1 flex flex-col justify-between overflow-y-auto subtle-scroll max-h-[54svh] lg:max-h-[620px]">
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#F4F1EA]/55">
            {product.collection} · {item.type.toUpperCase()} · {product.sku}
          </p>
          <h2 className="mt-1.5 font-expanded text-xl sm:text-3xl font-semibold tracking-tight">
            {item.name}
          </h2>
          <div className="mt-1.5 flex items-center gap-3">
            <span className="font-mono-tech text-lg sm:text-xl font-medium">${item.price}</span>
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#F4F1EA]/65">
              {item.colorway}
            </span>
          </div>

          <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-[#F4F1EA]/75">
            {item.description}
          </p>

          <ul className="mt-3.5 pt-3 border-t border-white/12 space-y-1 text-xs text-[#F4F1EA]/80">
            {item.fabricDetails.slice(0, 4).map((d, i) => (
              <li key={i}>— {d}</li>
            ))}
          </ul>

          <div className="mt-4 pt-4 border-t border-white/12">
            <span
              className={`block font-mono-tech text-[10px] uppercase tracking-[0.2em] mb-2 ${
                sizeError ? 'text-red-400 font-semibold' : 'text-[#F4F1EA]/75'
              }`}
            >
              {sizeError
                ? 'Please select a size'
                : `Select Size ${selectedSize ? `· ${selectedSize}` : ''}`}
            </span>
            <div className={`grid grid-cols-5 gap-2 ${sizeError ? 'animate-shake' : ''}`}>
              {item.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError(false);
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') onCursorMode('pointer');
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== 'touch') onCursorMode('default');
                    }}
                    className={`min-h-[44px] py-2 rounded-lg border font-mono-tech text-xs font-medium transition-all ${
                      active
                        ? 'bg-[#F4F1EA] text-[#141414] border-[#F4F1EA]'
                        : 'border-white/18 hover:border-white/45'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/12 flex items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-white/18 bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:opacity-70"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-7 text-center font-mono-tech text-xs">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              aria-label="Increase quantity"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:opacity-70"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') onCursorMode('pointer');
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') onCursorMode('default');
            }}
            className={`flex-1 min-h-[44px] py-3 px-5 rounded-full font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${
              addedFeedback
                ? 'bg-emerald-600 text-white'
                : 'bg-[#F4F1EA] text-[#141414] hover:bg-white'
            }`}
          >
            {addedFeedback ? 'ADDED TO BAG ✓' : `ADD TO BAG — $${item.price * quantity}`}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default InspectionOverlay;
