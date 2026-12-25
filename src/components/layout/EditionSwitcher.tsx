"use client";

import { useId, type MouseEvent } from "react";
import { motion } from "motion/react";
import { EDITION_LIST, type EditionId } from "@/data/capsule";
import type { DropOrigin } from "@/components/ui/LiquidDropOverlay";
import { useEditionStore } from "@/features/catalog/editionStore";
import { switchEditionWithWaterDrop } from "@/features/catalog/editionRippleStore";

interface EditionSwitcherProps {
  editionId?: EditionId;
  onChange?: (id: EditionId, origin?: DropOrigin) => void;
  variant?: "nav" | "section";
  className?: string;
}

const NAV_SHORT_LABELS: Record<EditionId, string> = {
  "1023": "1023 · SELECT",
  "1201": "1201 · HOLIDAY",
};

export function EditionSwitcher({
  editionId,
  onChange,
  variant = "section",
  className = "",
}: EditionSwitcherProps) {
  const uid = useId();
  const isNav = variant === "nav";
  const storedEdition = useEditionStore((s) => s.editionCode);
  const activeEdition = editionId ?? (storedEdition as EditionId);

  const handleSelect = (e: MouseEvent<HTMLButtonElement>, id: EditionId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointer = e.clientX !== 0 || e.clientY !== 0;
    const origin: DropOrigin = hasPointer
      ? { x: e.clientX, y: e.clientY }
      : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    switchEditionWithWaterDrop(id, origin, () => onChange?.(id, origin));
  };

  return (
    <div
      role="group"
      aria-label="Chuyển bộ sưu tập SNIDEL"
      className={`inline-flex shrink-0 items-center rounded-full border border-[#D4C9BC] bg-[#FAF7F2]/88 p-1 backdrop-blur-xs ${className}`}
    >
      {EDITION_LIST.map((ed) => {
        const active = ed.id === activeEdition;
        const label = isNav ? NAV_SHORT_LABELS[ed.id] : ed.shortLabel;
        return (
          <button
            key={ed.id}
            type="button"
            aria-pressed={active}
            onClick={(e) => handleSelect(e, ed.id)}
            className={`relative isolate cursor-pointer whitespace-nowrap rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
              isNav
                ? "px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase"
                : "px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase sm:px-4"
            } ${active ? "text-[#FAF7F2]" : "text-[#4A4340] hover:text-[#1F1B1A]"}`}
          >
            {active ? (
              <motion.span
                layoutId={`edition-drop-pill-${uid}`}
                transition={{ type: "spring", stiffness: 340, damping: 27, mass: 0.85 }}
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-[#1F1B1A]"
              />
            ) : null}
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
