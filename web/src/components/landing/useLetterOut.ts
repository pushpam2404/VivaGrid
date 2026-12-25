import { useEffect } from 'react';
import type { RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

const WIDE = '(min-width: 1100px) and (min-height: 760px)';

/** As the page scrolls, the card leaves the booking it is about and lands in its own section. */
export function useLetterOut(cardRef: RefObject<HTMLElement | null>, bookingId: string) {
  useEffect(() => {
    const card = cardRef.current;
    const section = card?.parentElement;
    if (!card || !section || prefersReducedMotion()) {
      return;
    }
    const wide = matchMedia(WIDE);
    let frame = 0;

    const place = () => {
      frame = 0;
      const block = document.querySelector(`[data-block="${bookingId}"]`);
      const from = block?.getBoundingClientRect();
      const progress = Math.min(1, scrollY / (innerHeight * 0.72));
      if (!from || !wide.matches || progress === 1) {
        card.style.transform = '';
        card.style.opacity = '';
        return;
      }
      const box = section.getBoundingClientRect();
      const eased = progress * progress * (3 - 2 * progress);
      const left = box.left + card.offsetLeft;
      const top = box.top + card.offsetTop;
      const x = (from.left - left) * (1 - progress) ** 2;
      const lift = Math.sin(progress * Math.PI) * innerHeight * 0.36;
      const y = (from.top - top) * (1 - eased) - lift;
      const small = from.width / card.offsetWidth;
      card.style.transform = `translate(${x}px, ${y}px) scale(${small + (1 - small) * eased})`;
      card.style.opacity = `${Math.min(1, progress / 0.08)}`;
    };
    const ask = () => {
      frame ||= requestAnimationFrame(place);
    };

    place();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [cardRef, bookingId]);
}
