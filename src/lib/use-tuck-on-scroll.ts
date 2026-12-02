'use client';

import { useEffect, useState } from 'react';

/**
 * At phone width a floating button steps aside while the reader scrolls down and comes back on
 * the way up, near the top and at the end of the page (audit 2026-11-28, finding 22: the feedback
 * and AI buttons covered row arrows, diagram numbers and text). Pair it with a spacer of the
 * button's height at the page end so the last lines stay clear when it is back.
 */
export function useTuckOnScroll(): boolean {
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 96;
      if (window.innerWidth >= 640 || atEnd || y < 48) setTucked(false);
      else if (y > last + 8) setTucked(true);
      else if (y < last - 8) setTucked(false);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return tucked;
}

/** Inline style that slides a tucked floating button below the screen edge. */
export function tuckStyle(tucked: boolean) {
  return {
    transform: tucked ? 'translateY(calc(100% + 96px))' : undefined,
    opacity: tucked ? 0 : 1,
    pointerEvents: tucked ? ('none' as const) : undefined,
    transition: 'transform 0.2s ease, opacity 0.2s ease',
  };
}
