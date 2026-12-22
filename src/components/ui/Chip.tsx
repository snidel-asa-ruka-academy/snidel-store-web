import type { ButtonHTMLAttributes } from "react";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  dotColor?: string;
}

export function Chip({
  label,
  active = false,
  dotColor,
  onClick,
  className = "",
  type = "button",
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
        active
          ? "bg-[#1F1B1A] text-[#FAF7F2]"
          : "border border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
      } ${className}`}
      {...rest}
    >
      {dotColor ? (
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      ) : null}
      <span>{label}</span>
    </button>
  );
}
