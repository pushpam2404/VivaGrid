'use client';

import 'lenis/dist/lenis.css';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }
    const lenis = new Lenis({
      allowNestedScroll: true,
      anchors: true,
      autoRaf: true,
    });
    return () => lenis.destroy();
  }, []);

  return null;
}
