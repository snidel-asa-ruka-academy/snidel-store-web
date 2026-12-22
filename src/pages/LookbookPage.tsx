import { useRef, useState } from "react";
import { Link } from "react-router";
import { EDITIONS } from "@/data/capsule";
import { useEditionStore, useProductsQuery } from "@/features/catalog";
import { switchEditionWithWaterDrop } from "@/features/catalog/editionRippleStore";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { StateView } from "@/components/ui/StateView";
import { Badge } from "@/components/ui/Badge";
import { resolveProductImage } from "@/features/catalog";
import { formatVnd } from "@/lib/format";

export default function LookbookPage() {
  const editionCode = useEditionStore((s) => s.editionCode);
  const edition = EDITIONS[editionCode];
  const looks = edition.looks;
  const products = useProductsQuery({ editionCode, size: 8 });
  const [activeLook, setActiveLook] = useState(0);
  const [productOpen, setProductOpen] = useState(false);
  const hotspotRef = useRef<HTMLButtonElement>(null);
  const look = looks[activeLook] ?? looks[0];
  const product = products.data?.items.find((item) => item.editLabel === look.editLabel.replaceAll(" ", "_")) ?? products.data?.items[activeLook % (products.data.items.length || 1)];

  return <div className="bg-[#FAF7F2] text-[#1F1B1A]">
    <header className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-5 px-6 py-10 md:px-10 md:py-14 lg:px-14"><div><p className="text-[10px] tracking-[.2em] text-[#7A6658]">SNIDEL × BABYMONSTER</p><h1 className="mt-2 font-display text-5xl italic">Lookbook</h1></div><div className="flex gap-2">{(["1023", "1201"] as const).map((code) => <button type="button" key={code} aria-pressed={editionCode === code} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); switchEditionWithWaterDrop(code, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, () => { setActiveLook(0); setActiveProduct(0); }); }} className={`border px-4 py-2 text-xs ${editionCode === code ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]" : "border-[#D4C9BC]"}`}>{code} · {code === "1023" ? "MY SELECT" : "HOLIDAY"}</button>)}</div></header>
    <section className="relative mx-auto grid min-h-[70vh] max-w-[1600px] bg-[#F3EDE4] md:grid-cols-[1fr_36%]" aria-label={`Look ${look.index}: ${look.titleLine1} ${look.titleLine2}`}>
      <div className="relative min-h-[65vh] overflow-hidden"><img key={look.image} src={look.image} alt={look.imageAlt} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: look.objectPosition }} />{products.isPending ? <span className="absolute right-4 bottom-4 bg-[#FAF7F2]/90 px-3 py-2 text-xs">Đang tải sản phẩm…</span> : product ? <button ref={hotspotRef} type="button" aria-label={`Xem sản phẩm trong ${look.titleLine1} ${look.titleLine2}`} onClick={() => setProductOpen(true)} className="absolute left-[58%] top-[54%] flex h-8 w-8 items-center justify-center rounded-full border border-white bg-[#FAF7F2]/90 text-lg shadow-sm">+</button> : null}</div>
      <div className="flex flex-col justify-between px-7 py-8 md:px-10 md:py-12"><div><p className="text-[10px] tracking-[.2em] text-[#7A6658]">{look.index} / {String(looks.length).padStart(2, "0")} · {look.editLabel}</p><h2 className="mt-5 font-display text-5xl italic leading-[.95]">{look.titleLine1}<br />{look.titleLine2}</h2><p className="mt-5 text-sm leading-6 text-[#7A6658]">{look.stylingNote}</p><Link to={`/shop?editionCode=${editionCode}&editLabel=${look.editLabel.replaceAll(" ", "_")}`} className="mt-7 inline-block border-b border-[#1F1B1A] pb-1 text-xs">Khám phá edit ↗</Link></div><div className="mt-12"><div className="mb-4 flex items-center justify-between text-xs"><span>LOOKS</span><span>{look.index} / {String(looks.length).padStart(2, "0")}</span></div><div className="grid grid-cols-4 gap-2">{looks.map((item, index) => <button key={item.id} type="button" aria-label={`Look ${item.index}: ${item.titleLine1}`} onClick={() => setActiveLook(index)} className="text-left"><span className="mb-2 block h-px origin-left bg-[#D4C9BC]" style={{ transform: `scaleX(${index === activeLook ? 1 : 0.38})`, backgroundColor: index === activeLook ? "#1F1B1A" : undefined }} /><span className="text-[10px] text-[#7A6658]">{item.index}</span></button>)}</div></div></div>
    </section>
    <section className="mx-auto max-w-7xl px-6 py-14 md:px-10 lg:px-14"><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{edition.archive.slice(0, 8).map((photo) => <figure key={photo.id} className="border-t border-[#D4C9BC] pt-3"><img src={photo.src} alt={photo.caption} loading="lazy" className="aspect-[3/4] w-full object-cover" /><figcaption className="mt-2 text-xs text-[#7A6658]">{photo.tag} · {photo.caption}</figcaption></figure>)}</div></section>
    <EditorialDialog open={productOpen} onClose={() => setProductOpen(false)} triggerRef={hotspotRef} variant="modal-center" label={`Sản phẩm trong ${look.titleLine1} ${look.titleLine2}`}><div className="p-6"><p className="text-[10px] tracking-[.18em] text-[#7A6658]">{look.editLabel} · LOOK {look.index}</p><h2 className="mt-2 font-display text-3xl italic">{look.titleLine1} {look.titleLine2}</h2>{product ? <Link to={`/products/${product.slug}`} className="mt-5 flex items-center gap-4 border border-[#D4C9BC] p-3"><img src={resolveProductImage(product.slug, product.primaryImageUrl, product.editionCode)} alt="" className="h-24 w-20 object-cover"/><span className="flex-1"><span className="block text-sm">{product.name}</span><span className="mt-1 block text-sm font-semibold">{formatVnd(product.basePrice)}</span><span className="mt-2 block"><Badge label={product.inStock ? "Còn hàng" : "Hết hàng"} tone={product.inStock ? "mint" : "cream"}/></span></span></Link> : <p className="mt-3 text-sm text-[#7A6658]">Chưa có sản phẩm thuộc edit này.</p>}<Link className="mt-5 inline-block border-b border-[#1F1B1A] pb-1 text-xs" to={`/shop?editionCode=${editionCode}&editLabel=${look.editLabel.replaceAll(" ", "_")}`}>Khám phá sản phẩm ↗</Link></div></EditorialDialog>
    {products.isError && <div className="mx-auto max-w-7xl px-6 pb-8"><StateView kind="error" title="Không lấy được sản phẩm để mua từ lookbook" actionLabel="Thử lại" onAction={() => void products.refetch()} /></div>}
    {products.isPending && <div className="sr-only"><ProductGridSkeleton count={1} /></div>}
  </div>;
}
