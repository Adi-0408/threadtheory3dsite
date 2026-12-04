import React, { useEffect, useRef, useState } from 'react';
import { animate, useMotionValue, useMotionValueEvent } from 'framer-motion';
import { Product } from '../data/products';
import { Garment } from './Garment';

interface FlippableGarmentProps {
  product: Product;
  side: 'front' | 'back';
  className?: string;
  reducedMotion?: boolean;
  depthBrightness?: number;
  showShadow?: boolean;
}

/**
 * Performs physically grounded front-to-back rotation around the vertical Y axis
 * (including the hanger rotating together with the garment):
 * - 0deg -> 86.8deg displays the front face
 * - Midpoint (~90deg, scaleX ~ 0.055) swaps cleanly to the back face
 * - -86.8deg -> 0deg completes the turn with zero mirroring or excessive squash
 * - Studio brightness & drop-shadow respond dynamically to the turning angle
 */
export const FlippableGarment: React.FC<FlippableGarmentProps> = ({
  product,
  side,
  className = '',
  reducedMotion = false,
  depthBrightness = 1,
  showShadow = true,
}) => {
  const angle = useMotionValue(side === 'back' ? 180 : 0);
  const [displaySide, setDisplaySide] = useState<'front' | 'back'>(side);
  const flipBoxRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const displaySideRef = useRef<'front' | 'back'>(side);
  const prevDepthRef = useRef(depthBrightness);

  prevDepthRef.current = depthBrightness;

  const applyFrameStyles = (deg: number, depthBright: number) => {
    const isBack = deg >= 90;
    const nextSide: 'front' | 'back' = isBack ? 'back' : 'front';
    if (displaySideRef.current !== nextSide) {
      displaySideRef.current = nextSide;
      setDisplaySide(nextSide);
    }

    // Clamp angle slightly away from exact 90deg so edge-on scaleX stays ~0.055
    let localDeg = isBack ? deg - 180 : deg;
    if (localDeg > 86.8) localDeg = 86.8;
    if (localDeg < -86.8) localDeg = -86.8;

    const rad = (deg * Math.PI) / 180;
    const edgeShade = (1 - 0.22 * Math.sin(rad)) * depthBright;

    if (flipBoxRef.current) {
      flipBoxRef.current.style.transform = `perspective(1400px) rotateY(${localDeg.toFixed(2)}deg)`;
      flipBoxRef.current.style.filter = edgeShade < 0.995 ? `brightness(${edgeShade.toFixed(3)})` : '';
    }
    if (shadowRef.current) {
      const sx = Math.sin(rad) * 16;
      const sScale = Math.max(0.24, Math.abs(Math.cos(rad)));
      shadowRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, 0, 0) scaleX(${sScale.toFixed(3)})`;
    }
  };

  useMotionValueEvent(angle, 'change', (latest) => {
    applyFrameStyles(latest, prevDepthRef.current);
  });

  useEffect(() => {
    applyFrameStyles(angle.get(), depthBrightness);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depthBrightness]);

  useEffect(() => {
    const target = side === 'back' ? 180 : 0;
    const controls = animate(angle, target, {
      duration: reducedMotion ? 0.01 : 0.85,
      ease: [0.32, 0.08, 0.24, 1],
    });
    return () => controls.stop();
  }, [side, reducedMotion, angle]);

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <div
        ref={flipBoxRef}
        className="w-full h-full will-change-transform"
        style={{
          transform: `perspective(1400px) rotateY(0deg)`,
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 45%',
        }}
      >
        <Garment
          product={product}
          side={displaySide}
          showHanger
          showShadow={showShadow}
          className="w-full h-full"
        />
      </div>

      {/* Subtle studio ground ambient shadow responding to rotation */}
      {showShadow && (
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none mt-1 h-4 w-[56%] rounded-full blur-md"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(16,16,15,0.22) 0%, rgba(16,16,15,0) 72%)',
          }}
        />
      )}
    </div>
  );
};
