import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Perf } from 'r3f-perf';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getActiveListenerCount } from './debugListeners';

interface DebugSample {
  time: number;
  geometries: number;
  textures: number;
  programs: number;
  calls: number;
  triangles: number;
  heapBytes: number | null;
  scrollTriggers: number;
  gsapChildren: number;
  listeners: number;
  fps: number;
}

declare global {
  interface Window {
    __wardrobeDebugSamples?: DebugSample[];
  }
}

export function WardrobeDebug() {
  const { gl } = useThree();
  const frames = useRef(0);
  const lastFrameTime = useRef(performance.now());
  const fps = useRef(0);
  const calls = useRef(0);
  const triangles = useRef(0);

  useFrame(() => {
    frames.current++;
    calls.current = 0;
    triangles.current = 0;
    const now = performance.now();
    if (now - lastFrameTime.current >= 1000) {
      fps.current = (frames.current * 1000) / (now - lastFrameTime.current);
      frames.current = 0;
      lastFrameTime.current = now;
    }
  });

  useEffect(() => {
    const previousAutoReset = gl.info.autoReset;
    const originalRender = gl.render;
    gl.info.autoReset = false;
    gl.render = (scene, camera) => {
      originalRender.call(gl, scene, camera);
      calls.current += gl.info.render.calls;
      triangles.current += gl.info.render.triangles;
      gl.info.reset();
    };
    window.__wardrobeDebugSamples = [];
    const id = window.setInterval(() => {
      const perfMemory = performance as Performance & { memory?: { usedJSHeapSize: number } };
      const sample: DebugSample = {
        time: Math.round(performance.now()),
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        programs: gl.info.programs?.length ?? 0,
        calls: calls.current,
        triangles: triangles.current,
        heapBytes: perfMemory.memory?.usedJSHeapSize ?? null,
        scrollTriggers: ScrollTrigger.getAll().length,
        gsapChildren: gsap.globalTimeline.getChildren().length,
        listeners: getActiveListenerCount(),
        fps: Math.round(fps.current),
      };
      window.__wardrobeDebugSamples?.push(sample);
      gl.domElement.dataset.wardrobeDebug = JSON.stringify(sample);
      console.table(sample);
    }, 5000);
    return () => {
      window.clearInterval(id);
      gl.render = originalRender;
      gl.info.autoReset = previousAutoReset;
      delete gl.domElement.dataset.wardrobeDebug;
      delete window.__wardrobeDebugSamples;
    };
  }, [gl]);

  return <Perf position="top-left" />;
}
