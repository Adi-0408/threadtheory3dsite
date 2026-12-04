import { useEffect } from 'react';
import type * as THREE from 'three';
import type { GarmentMaterialSet } from './garmentMaterials';

const pending = new WeakMap<GarmentMaterialSet, number>();

export function useGarmentMaterials(mats: GarmentMaterialSet | null): void {
  useEffect(() => {
    if (!mats) return;
    const previous = pending.get(mats);
    if (previous !== undefined) {
      window.clearTimeout(previous);
      pending.delete(mats);
    }
    return () => {
      // StrictMode replays effect cleanup without actually discarding the memoized set.
      const id = window.setTimeout(() => {
        for (const material of [
          mats.bodyMat,
          mats.ribMat,
          mats.pocketMat,
          mats.buttonMat,
          mats.cordMat,
        ] as THREE.Material[]) {
          material.dispose();
        }
        pending.delete(mats);
      }, 0);
      pending.set(mats, id);
    };
  }, [mats]);
}
