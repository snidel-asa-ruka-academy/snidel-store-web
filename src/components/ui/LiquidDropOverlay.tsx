"use client";

import { AnimatePresence, motion } from 'motion/react';

export interface DropOrigin {
  x: number;
  y: number;
}

export interface LiquidRippleEvent {
  id: number;
  x: number;
  y: number;
  radius: number;
  tintHex: string;
  fallbackWash?: boolean;
}

interface LiquidDropOverlayProps {
  event: LiquidRippleEvent | null;
}

/**
 * Renders a delicate water-drop meniscus ripple from the clicked edition tab,
 * pairing with the View Transitions circular reveal (or a soft circular wash
 * fallback when startViewTransition is unavailable).
 */
export function LiquidDropOverlay({ event }: LiquidDropOverlayProps) {
  const diameter = event ? event.radius * 2 : 0;

  return (
    <div
      aria-hidden="true"
      style={{ viewTransitionName: 'liquid-drop-overlay' }}
      className="pointer-events-none fixed inset-0 z-120 overflow-hidden"
    >
      <AnimatePresence>
        {event ? (
          <div key={event.id} className="pointer-events-none absolute inset-0">
            {event.fallbackWash ? (
              <motion.span
                initial={{ scale: 0, opacity: 0.42 }}
                animate={{ scale: 1, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  left: event.x,
                  top: event.y,
                  width: diameter,
                  height: diameter,
                  marginLeft: -event.radius,
                  marginTop: -event.radius,
                  background: `radial-gradient(circle, ${event.tintHex}55 0%, ${event.tintHex}24 52%, transparent 74%)`,
                }}
                className="pointer-events-none absolute rounded-full will-change-transform"
              />
            ) : null}

            {/* Primary water meniscus ring */}
            <motion.span
              initial={{ scale: 0.04, opacity: 0.72 }}
              animate={{ scale: 1, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: event.x,
                top: event.y,
                width: diameter,
                height: diameter,
                marginLeft: -event.radius,
                marginTop: -event.radius,
                borderColor: event.tintHex,
                boxShadow: `inset 0 0 28px ${event.tintHex}40, 0 0 18px rgba(250, 247, 242, 0.35)`,
              }}
              className="pointer-events-none animate-liquid-ring absolute rounded-full border-[1.5px] will-change-transform"
            />

            {/* Secondary trailing ripple */}
            <motion.span
              initial={{ scale: 0.04, opacity: 0.52 }}
              animate={{ scale: 0.92, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.86, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: event.x,
                top: event.y,
                width: diameter,
                height: diameter,
                marginLeft: -event.radius,
                marginTop: -event.radius,
                borderColor: 'rgba(250, 247, 242, 0.72)',
              }}
              className="pointer-events-none animate-liquid-ring absolute rounded-full border will-change-transform"
            />
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
