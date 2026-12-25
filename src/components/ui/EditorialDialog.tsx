"use client";

import { useEffect, useRef, type ReactNode } from "react";

export type EditorialDialogVariant = "sheet-right" | "modal-center" | "fullscreen";

export interface EditorialDialogProps {
  open: boolean;
  onClose: () => void;
  /** Element to return focus to when the dialog closes. */
  triggerRef?: React.RefObject<HTMLElement | null>;
  variant?: EditorialDialogVariant;
  label: string;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<EditorialDialogVariant, string> = {
  "sheet-right":
    "m-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l border-[#D4C9BC] bg-[#FAF7F2] p-0 text-[#1F1B1A] shadow-[0_0_40px_rgba(31,27,26,0.12)]",
  "modal-center":
    "m-auto w-[calc(100%-2rem)] max-w-lg rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-0 text-[#1F1B1A] shadow-[0_18px_50px_-20px_rgba(31,27,26,0.28)]",
  fullscreen:
    "m-0 h-dvh max-h-dvh w-full border-0 bg-[#FAF7F2] p-0 text-[#1F1B1A]",
};

/**
 * Shared native <dialog> shell for cart/filter/voice sheets, auth modal
 * and lightbox. Uses closedby="any" with a backdrop-click fallback and
 * returns focus to the trigger on close.
 */
export function EditorialDialog({
  open,
  onClose,
  triggerRef,
  variant = "modal-center",
  label,
  children,
  className = "",
}: EditorialDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current =
        triggerRef?.current ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    // triggerRef intentionally read at open time only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open) return;
    const target = returnFocusRef.current;
    if (target && document.contains(target)) {
      target.focus({ preventScroll: true });
    }
    returnFocusRef.current = null;
  }, [open]);

  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= e.clientY &&
      e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX &&
      e.clientX <= rect.left + rect.width;
    if (!inside) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-label={label}
      onClose={onClose}
      onClick={handleDialogClick}
      className={`editorial-dialog ${variantClasses[variant]} ${className}`}
    >
      {children}
    </dialog>
  );
}
