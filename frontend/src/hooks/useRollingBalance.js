import { useEffect, useRef, useState } from 'react';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export default function useRollingBalance(targetBalance, { duration = 700, glowMs = 1100 } = {}) {
  const normalizedTarget = Number.isFinite(Number(targetBalance)) ? Number(targetBalance) : 0;

  const [displayValue, setDisplayValue] = useState(0);
  const [deltaDirection, setDeltaDirection] = useState(null); // 'up' | 'down' | null

  const hasMountedRef = useRef(false);
  const currentValueRef = useRef(0);
  const rafRef = useRef(0);
  const glowTimeoutRef = useRef(0);

  useEffect(() => {
    const startValue = hasMountedRef.current ? currentValueRef.current : 0;
    const endValue = normalizedTarget;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }

    if (hasMountedRef.current && endValue !== startValue) {
      const direction = endValue > startValue ? 'up' : 'down';
      setDeltaDirection(direction);

      if (glowTimeoutRef.current) {
        clearTimeout(glowTimeoutRef.current);
      }
      glowTimeoutRef.current = setTimeout(() => {
        setDeltaDirection(null);
      }, glowMs);
    }

    hasMountedRef.current = true;

    if (startValue === endValue) {
      setDisplayValue(endValue);
      currentValueRef.current = endValue;
      return undefined;
    }

    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOutCubic(progress);
      const nextVal = Math.round(startValue + (endValue - startValue) * eased);

      currentValueRef.current = nextVal;
      setDisplayValue(nextVal);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        currentValueRef.current = endValue;
        setDisplayValue(endValue);
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [normalizedTarget, duration, glowMs]);

  useEffect(() => {
    return () => {
      if (glowTimeoutRef.current) {
        clearTimeout(glowTimeoutRef.current);
      }
    };
  }, []);

  return {
    displayValue,
    deltaDirection,
    isAnimating: displayValue !== normalizedTarget,
  };
}
