export type BadgeTone = "blush" | "lavender" | "sky" | "mint" | "charcoal" | "cream";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

const TONE_BG: Record<BadgeTone, string> = {
  blush: "#EBC8CF",
  lavender: "#DDD4EC",
  sky: "#CBDCE8",
  mint: "#CDE0D5",
  charcoal: "#1F1B1A",
  cream: "#F3EDE4",
};

const TONE_TEXT: Record<BadgeTone, string> = {
  blush: "#1F1B1A",
  lavender: "#1F1B1A",
  sky: "#1F1B1A",
  mint: "#2D6A4F",
  charcoal: "#FAF7F2",
  cream: "#7A6658",
};

export function Badge({ label, tone = "cream", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-[#D4C9BC]/70 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] uppercase ${className}`}
      style={{ backgroundColor: TONE_BG[tone], color: TONE_TEXT[tone] }}
    >
      {label}
    </span>
  );
}
