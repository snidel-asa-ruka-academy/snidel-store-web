import { Sparkles } from "lucide-react";
import { getCareGuide, type CareGuide } from "@/features/aftersales";

export interface CareGuideCardProps {
  items: { productName: string }[];
  className?: string;
}

/** Dedupe by material so identical materials share one care block. */
function collectGuides(items: { productName: string }[]): { guide: CareGuide; products: string[] }[] {
  const byLabel = new Map<string, { guide: CareGuide; products: string[] }>();
  for (const item of items) {
    const guide = getCareGuide(item.productName);
    const existing = byLabel.get(guide.materialLabel);
    if (existing) {
      if (!existing.products.includes(item.productName)) existing.products.push(item.productName);
    } else {
      byLabel.set(guide.materialLabel, { guide, products: [item.productName] });
    }
  }
  return [...byLabel.values()];
}

export function CareGuideCard({ items, className = "" }: CareGuideCardProps) {
  if (items.length === 0) return null;
  const guides = collectGuides(items);

  return (
    <section
      aria-label="Hướng dẫn bảo quản"
      className={`border border-[#D4C9BC] bg-[#FAF7F2] px-5 py-5 ${className}`}
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#7A6658]" aria-hidden="true" />
        <h3 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Hướng dẫn bảo quản
        </h3>
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
        Gợi ý chăm sóc theo chất liệu để món đồ giữ phom và màu lâu hơn.
      </p>
      <div className="mt-4 flex flex-col gap-4">
        {guides.map(({ guide, products }) => (
          <div key={guide.materialLabel}>
            <p className="text-sm font-semibold text-[#1F1B1A]">{guide.materialLabel}</p>
            <p className="mt-0.5 text-xs text-[#7A6658]">{products.join(" · ")}</p>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[13px] leading-relaxed text-[#1F1B1A] marker:text-[#7A6658]">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
