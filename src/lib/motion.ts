import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { Transition } from 'motion/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const GSAP_EDITORIAL_EASE = 'power3.out';
export const EDITORIAL_TRANSITION: Transition = { duration: 0.65, ease: EDITORIAL_EASE };
export const EDITORIAL_SPRING: Transition = { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 };
export const VIEWPORT_ONCE = { once: true, amount: 0.2 } as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { gsap, ScrollTrigger, useGSAP };
