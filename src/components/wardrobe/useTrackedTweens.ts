import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';

export function useTrackedTweens() {
  const tweens = useRef<Set<gsap.core.Tween>>(new Set());
  useEffect(() => () => {
    for (const tween of tweens.current) tween.kill();
    tweens.current.clear();
  }, []);
  return useCallback((tween: gsap.core.Tween) => {
    tweens.current.add(tween);
    tween.eventCallback('onComplete', (() => {
      tweens.current.delete(tween);
      const original = tween.vars.onComplete;
      if (typeof original === 'function') original();
    }) as gsap.Callback);
  }, []);
}
