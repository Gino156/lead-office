import { useEffect, useRef, useState } from 'react';

/** Counts smoothly to the new value so KPI jumps read as growth rather than flicker. */
export default function AnimatedNumber({ value, prefix = '' }: { value: number; prefix?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 700);
      const e = 1 - Math.pow(1 - k, 3);
      from.current = a + (value - a) * e;
      setShown(from.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{prefix}{Math.round(shown).toLocaleString('en-US')}</>;
}
