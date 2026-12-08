import { useEffect, useRef } from 'react';

export default function HeroSphere() {
  const stage = useRef(null);

  useEffect(() => {
    const root = stage.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dispose;
    let cancelled = false;
    let version = 0;

    function update() {
      const request = ++version;
      dispose?.();
      dispose = undefined;
      if (reducedMotion.matches) return;
      import('../hero/sculpture.js').then(({ mountSculpture }) => {
        if (!cancelled && request === version) dispose = mountSculpture(root);
      }).catch(() => { /* The still is already visible. */ });
    }

    // Let the headline and still establish the first paint before doing GPU work.
    const defer = window.setTimeout(update, 120);
    reducedMotion.addEventListener('change', update);
    return () => {
      cancelled = true;
      window.clearTimeout(defer);
      reducedMotion.removeEventListener('change', update);
      dispose?.();
    };
  }, []);

  return <div ref={stage} className="opening-sculpture" aria-hidden="true">
    <div className="sculpture-shadow"/>
    <div className="sculpture-viewport">
      <div className="sculpture-still"/>
    </div>
  </div>;
}
