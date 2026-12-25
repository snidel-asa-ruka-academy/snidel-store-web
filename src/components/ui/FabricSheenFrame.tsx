"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

const MAX_TILT_DEG = 3.5;
const PERSPECTIVE_PX = 900;
const SHEEN_RGB = "255, 250, 242";
const EASE = 0.16;

export interface FabricSheenFrameProps {
  children: ReactNode;
  className?: string;
}

interface TiltState {
  rx: number;
  ry: number;
  sx: number;
  sy: number;
  sheen: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function sheenGradient(sx: number, sy: number) {
  return `radial-gradient(circle at ${sx.toFixed(2)}% ${sy.toFixed(2)}%, rgba(${SHEEN_RGB}, 0.22) 0%, rgba(${SHEEN_RGB}, 0.08) 30%, transparent 64%)`;
}

/**
 * Wraps editorial photography with a subtle silk/tweed sheen highlight and a
 * GPU-composited micro-tilt that follows the pointer. Disables all motion under
 * `prefers-reduced-motion: reduce` and never triggers gyroscope permission prompts.
 */
export function FabricSheenFrame({ children, className }: FabricSheenFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const current = useRef<TiltState>({ rx: 0, ry: 0, sx: 50, sy: 50, sheen: 0 });
  const target = useRef<TiltState>({ rx: 0, ry: 0, sx: 50, sy: 50, sheen: 0 });
  const rafRef = useRef<number | null>(null);
  const pointerActive = useRef(false);
  const reducedMotion = useRef(false);

  function renderFrame() {
    const frame = frameRef.current;
    const sheen = sheenRef.current;
    const c = current.current;
    const t = target.current;

    c.rx += (t.rx - c.rx) * EASE;
    c.ry += (t.ry - c.ry) * EASE;
    c.sx += (t.sx - c.sx) * EASE;
    c.sy += (t.sy - c.sy) * EASE;
    c.sheen += (t.sheen - c.sheen) * EASE;

    const settled =
      Math.abs(t.rx - c.rx) < 0.01 &&
      Math.abs(t.ry - c.ry) < 0.01 &&
      Math.abs(t.sx - c.sx) < 0.05 &&
      Math.abs(t.sy - c.sy) < 0.05 &&
      Math.abs(t.sheen - c.sheen) < 0.005;

    if (settled) {
      c.rx = t.rx;
      c.ry = t.ry;
      c.sx = t.sx;
      c.sy = t.sy;
      c.sheen = t.sheen;
    }

    if (frame) {
      frame.style.transform = reducedMotion.current
        ? "none"
        : `perspective(${PERSPECTIVE_PX}px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg)`;
    }
    if (sheen) {
      sheen.style.opacity = c.sheen.toFixed(3);
      sheen.style.background = sheenGradient(c.sx, c.sy);
    }

    rafRef.current = settled ? null : requestAnimationFrame(renderFrame);
  }

  function scheduleRender() {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(renderFrame);
    }
  }

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotion.current = mq.matches;
      if (!mq.matches) return;
      pointerActive.current = false;
      const idle: TiltState = { rx: 0, ry: 0, sx: 50, sy: 50, sheen: 0 };
      target.current = { ...idle };
      current.current = { ...idle };
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (frameRef.current) frameRef.current.style.transform = "none";
      if (sheenRef.current) {
        sheenRef.current.style.opacity = "0";
        sheenRef.current.style.background = sheenGradient(50, 50);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (typeof DeviceOrientationEvent === "undefined") return;
    const ctor = DeviceOrientationEvent as unknown as { requestPermission?: unknown };
    // iOS gates deviceorientation behind a user-gesture permission prompt; never prompt automatically.
    if (typeof ctor.requestPermission === "function") return;

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (reducedMotion.current || pointerActive.current) return;
      if (typeof event.gamma !== "number" || typeof event.beta !== "number") return;
      const nx = clamp(event.gamma / 28, -1, 1);
      const ny = clamp((event.beta - 45) / 28, -1, 1);
      const t = target.current;
      t.rx = -ny * MAX_TILT_DEG;
      t.ry = nx * MAX_TILT_DEG;
      t.sx = 50 + nx * 32;
      t.sy = 50 + ny * 32;
      t.sheen = 0.9;
      scheduleRender();
    };

    window.addEventListener("deviceorientation", onOrientation);
    return () => window.removeEventListener("deviceorientation", onOrientation);
  }, []);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion.current) return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    pointerActive.current = true;
    const t = target.current;
    t.rx = -ny * MAX_TILT_DEG;
    t.ry = nx * MAX_TILT_DEG;
    t.sx = 50 + nx * 42;
    t.sy = 50 + ny * 42;
    t.sheen = 1;
    scheduleRender();
  }

  function handlePointerLeave() {
    pointerActive.current = false;
    const t = target.current;
    t.rx = 0;
    t.ry = 0;
    t.sx = 50;
    t.sy = 50;
    t.sheen = 0;
    scheduleRender();
  }

  return (
    <div
      ref={frameRef}
      className={["isolate will-change-transform", className].filter(Boolean).join(" ")}
      style={{ transform: `perspective(${PERSPECTIVE_PX}px) rotateX(0deg) rotateY(0deg)` }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background: sheenGradient(50, 50),
          mixBlendMode: "soft-light",
          opacity: 0,
          transition: "opacity 320ms ease-out",
        }}
      />
    </div>
  );
}
