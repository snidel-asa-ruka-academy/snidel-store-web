"use client";

import { Link } from "@/lib/router-compat";
import { EDITIONS } from "@/data/capsule";
import { useEditionStore } from "@/features/catalog";
import { useProductsQuery } from "@/features/catalog";
import { DropSheet } from "@/components/home/DropSheet";
import { WeatherMoodStrip } from "@/components/home/WeatherMoodStrip";
import { DropCountdownBanner } from "@/components/home/DropCountdownBanner";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { StateView } from "@/components/ui/StateView";

export default function HomePage() {
  const editionCode = useEditionStore((state) => state.editionCode);
  const edition = EDITIONS[editionCode];
  const products = useProductsQuery({ editionCode, size: 8 });
  const looks = edition.looks;
  const hero = looks[0];

  return <div className="bg-[#FAF7F2] text-[#1F1B1A]">
    <DropCountdownBanner editionLabel={edition.shortLabel} />
    <section className="mx-auto max-w-7xl px-6 pb-12 pt-14 md:px-10 md:pb-16 md:pt-20 lg:px-14">
      <p className="text-[10px] tracking-[.22em] text-[#7A6658]">SNIDEL × BABYMONSTER · {edition.shortLabel}</p>
      <div className="mt-5 overflow-hidden"><h1 className="font-display text-[clamp(3.5rem,9vw,8rem)] italic leading-[.9]">{edition.name}</h1></div>
      <p className="mt-5 max-w-xl text-sm leading-7 text-[#7A6658]">Một lát cắt Tokyo, nơi những phom dáng mềm mại gặp nét may đo sắc gọn.</p>
      <nav className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-10" aria-label="Khám phá">
        <Link className="border-b border-[#1F1B1A] pb-1 text-sm" to={`/shop?editionCode=${editionCode}`}>Khám phá bộ sưu tập ↗</Link>
        <Link className="border-b border-[#1F1B1A] pb-1 text-sm" to="/lookbook">Xem lookbook ↗</Link>
      </nav>
    </section>
    <section className="relative min-h-[58vh] overflow-hidden md:min-h-[76vh]" aria-label={hero.eyebrow}>
      <img src={hero.image} alt={hero.imageAlt} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: hero.objectPosition }} />
      <div className="absolute inset-0 bg-[#1F1B1A]/25" />
      <div className="absolute bottom-8 left-6 text-white md:bottom-14 md:left-14"><p className="text-[10px] tracking-[.2em]">{hero.eyebrow}</p><p className="mt-2 font-display text-4xl italic md:text-6xl">{hero.titleLine1} {hero.titleLine2}</p><Link className="mt-5 inline-block border-b border-white pb-1 text-xs" to={`/shop?editionCode=${editionCode}`}>Mua bộ sưu tập</Link></div>
    </section>
    <WeatherMoodStrip />
    <div className="overflow-hidden border-y border-[#D4C9BC]/70 py-3" aria-label="Campaign"><div className="animate-marquee flex min-w-max gap-12 text-[10px] tracking-[.2em] text-[#7A6658]">{[...edition.marqueeItems, ...edition.marqueeItems].map((item, i) => <span key={`${item.text}-${i}`}>{item.text}</span>)}</div></div>
    <DropSheet looks={looks} subtitle={edition.dropSubtitle} editionId={editionCode} products={products.data?.items} />
    <section className="cv-auto border-y border-[#D4C9BC]/70" id="editorial"><div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16 lg:px-14"><div className="mb-6 flex items-end justify-between"><div><p className="text-[10px] tracking-[.2em] text-[#7A6658]">SHOPPING LIST</p><h2 className="mt-2 font-display text-4xl italic">In this edition</h2></div><Link to="/lookbook" className="text-xs underline underline-offset-4">Tất cả looks</Link></div><div className="grid grid-cols-2 gap-x-4 md:grid-cols-4">{looks.slice(0, 4).map((look) => <Link className="border-t border-[#D4C9BC] pt-3" key={look.id} to="/lookbook"><img className="aspect-[4/5] w-full object-cover" src={look.stripImage} alt={look.imageAlt} loading="lazy" /><p className="mt-2 text-xs">{look.editLabel} · {look.titleLine1}</p></Link>)}</div></div></section>
    <section className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24 lg:px-14"><div className="mb-8 flex items-end justify-between"><div><p className="text-[10px] tracking-[.2em] text-[#7A6658]">THE EDIT</p><h2 className="mt-2 font-display text-4xl italic">Selected pieces</h2></div><Link to={`/shop?editionCode=${editionCode}`} className="text-xs underline underline-offset-4">Xem tất cả</Link></div>{products.isPending ? <ProductGridSkeleton count={8} /> : products.isError ? <StateView kind="error" title="Không lấy được sản phẩm nổi bật" actionLabel="Thử lại" onAction={() => void products.refetch()} /> : products.data.items.length === 0 ? <StateView kind="empty" title="Chưa có sản phẩm trong bộ sưu tập này" message="Hãy xem toàn bộ cửa hàng để khám phá thêm." /> : <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{products.data.items.map((product) => <ProductCard key={product.id} product={product} />)}</div>}</section>
  </div>;
}
