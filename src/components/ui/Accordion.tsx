"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

export interface AccordionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export function Accordion({
  title,
  children,
  defaultOpen = false,
  className = "",
}: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const uid = useId().replace(/:/g, "");
  const buttonId = `acc-${uid}-btn`;
  const panelId = `acc-${uid}-panel`;

  return (
    <div className={`border-b border-[#D4C9BC]/70 ${className}`}>
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        <span className="text-sm font-medium tracking-[0.06em] text-[#1F1B1A] uppercase">
          {title}
        </span>
        <Plus
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#7A6658] transition-transform duration-200 ${open ? "rotate-45" : ""}`}
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="pb-5 text-sm leading-relaxed text-[#7A6658]">{children}</div>
        </div>
      </div>
    </div>
  );
}
