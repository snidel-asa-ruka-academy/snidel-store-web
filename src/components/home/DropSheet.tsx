"use client";

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from '@/lib/router-compat';
import type { CapsuleLook, EditFilter, EditionId } from '@/data/capsule';
import type { ProductSummary } from '@/types/api';
import { EDITORIAL_EASE, gsap, GSAP_EDITORIAL_EASE, prefersReducedMotion, useGSAP } from '@/lib/motion';
import { DropMorphCard } from './DropMorphCard';
import { EditionSwitcher } from '@/components/layout/EditionSwitcher';

interface DropSheetProps {
  looks: CapsuleLook[];
  subtitle: string;
  editionId: EditionId;
  products?: ProductSummary[];
}

const FILTERS: EditFilter[] = ['ALL', 'ASA EDIT', 'RUKA EDIT', 'DUO EDIT'];
const apiEditLabel = (label: string) => label.replaceAll(' ', '_');

export function DropSheet({ looks, subtitle, editionId, products = [] }: DropSheetProps) {
  const [activeFilter, setActiveFilter] = useState<EditFilter>('ALL');
  const sectionRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const visibleLooks = activeFilter === 'ALL' ? looks : looks.filter((item) => item.editLabel === activeFilter);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.from('.drop-header-reveal', { y: 36, opacity: 0, duration: 0.72, stagger: 0.08, ease: GSAP_EDITORIAL_EASE, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.drop-header', start: 'top 84%', once: true } });
    gsap.from('.drop-card', { y: 44, opacity: 0, duration: 0.72, stagger: 0.09, ease: GSAP_EDITORIAL_EASE, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.drop-grid', start: 'top 82%', once: true } });
    gsap.from('.drop-footer', { y: 24, opacity: 0, duration: 0.6, ease: GSAP_EDITORIAL_EASE, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.drop-footer', start: 'top 92%', once: true } });
  }, { scope: sectionRef, dependencies: [editionId] });

  const openLook = (look: CapsuleLook) => {
    const editLabel = apiEditLabel(look.editLabel);
    const match = products.find((product) => product.editionCode === editionId && product.editLabel === editLabel);
    if (match?.slug) {
      navigate(`/products/${match.slug}`);
      return;
    }
    navigate(`/shop?editionCode=${editionId}&editLabel=${editLabel}`);
  };

  return (
    <section ref={sectionRef} id="collections" className="bg-[#FAF7F2] pt-16 pb-14 md:pt-24 md:pb-20">
      <div className="drop-header grid grid-cols-1 items-end gap-6 px-[5vw] pb-10 md:grid-cols-[1fr_1.35fr_1.15fr] md:pb-14">
        <div className="drop-header-reveal">
          <span className="block text-[11px] font-medium tracking-[0.26em] text-[#7A6658] uppercase">AW26 · Look Index · Issue {editionId}</span>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#4A4340]">{subtitle}</p>
        </div>
        <h2 className="drop-header-reveal font-display font-normal leading-[0.88] tracking-[0.02em] text-[#1F1B1A] uppercase md:text-center" style={{ fontSize: 'clamp(3.3rem, 6.2vw, 5.8rem)' }}>The <br className="hidden md:inline" /><span className="font-light italic text-[#7A6658]">Drop</span> Sheet</h2>
        <div className="drop-header-reveal flex flex-col items-start gap-3.5 md:items-end">
          <div className="flex items-baseline gap-3"><span className="font-display text-5xl font-normal leading-none text-[#9E5A69] tabular-nums">{String(visibleLooks.length).padStart(2, '0')}</span><span className="text-[11px] font-medium tracking-[0.2em] text-[#7A6658] uppercase leading-tight">Looks chọn lọc<br />trong bộ sưu tập</span></div>
          <EditionSwitcher variant="section" editionId={editionId} onChange={() => undefined} />
          <div role="tablist" aria-label="Lọc thiết kế theo edit" className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => <button key={filter} type="button" role="tab" aria-selected={activeFilter === filter} onClick={() => setActiveFilter(filter)} className={`cursor-pointer rounded-full border px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase transition-colors duration-200 ${activeFilter === filter ? 'border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]' : 'border-[#D4C9BC] bg-white/70 text-[#4A4340] hover:border-[#1F1B1A] hover:text-[#1F1B1A]'}`}>{filter}</button>)}
          </div>
        </div>
      </div>
      {visibleLooks.length === 0 ? <div className="mx-[5vw] border border-[#E5DDD3] bg-white p-12 text-center"><p className="font-display text-3xl tracking-wide text-[#1F1B1A]">Không có thiết kế phù hợp.</p><button type="button" onClick={() => setActiveFilter('ALL')} className="mt-6 rounded-full border border-[#1F1B1A] px-6 py-2.5 text-xs font-semibold tracking-[0.2em] text-[#1F1B1A]">Xem tất cả thiết kế</button></div> : <div className="drop-grid grid grid-cols-1 gap-6 px-[5vw] sm:grid-cols-2 xl:grid-cols-4"><AnimatePresence mode="popLayout">{visibleLooks.map((look) => <motion.div key={look.id} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4, ease: EDITORIAL_EASE }} className="drop-card"><DropMorphCard look={look} onQuickView={openLook} /></motion.div>)}</AnimatePresence></div>}
      <div className="drop-footer flex flex-wrap items-center justify-between gap-4 px-[5vw] pt-10 text-xs tracking-[0.16em] uppercase"><span className="text-[#7A6658]">{looks.length} thiết kế · ASA EDIT · RUKA EDIT · DUO EDIT</span><a href="/lookbook" className="inline-flex items-center gap-3 font-semibold text-[#1F1B1A] transition-[gap,color] duration-300 hover:gap-6 hover:text-[#9E5A69]">Xem lookbook đầy đủ <span aria-hidden="true">→</span></a></div>
    </section>
  );
}
