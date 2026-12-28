import { useEffect, useState } from "react";

/**
 * Anima un numero da 0 al valore finale una sola volta, al montaggio.
 * Il valore finale resta quello di riposo quando le animazioni sono disattivate.
 */
export function useCountUp(target, duration = 1100) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame;
    let start;
    setValue(0);

    const step = (timestamp) => {
      if (start === undefined) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}