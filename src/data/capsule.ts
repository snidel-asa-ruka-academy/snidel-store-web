import gsap from 'gsap';

export const SNIDEL_LINKS = {
  officialHome: 'https://snidel.com/',
  mySelectFeature: 'https://snidel.com/Page/feature/2026/1023/',
  holidayEdition1201: 'https://snidel.com/Page/feature/2026/1201/?plan=SN261201babymonster&advc=SN261201babymonster',
  usagiOnline: 'https://usagi-online.com/brand/snidel/',
  instagram: 'https://www.instagram.com/snidel_official/',
  tiktok: 'https://www.tiktok.com/@snidel_official',
} as const;

export type EditionId = '1023' | '1201';
export type AccentKey = 'blush' | 'mocha' | 'lavender' | 'sky';
export type EditFilter = 'ALL' | 'ASA EDIT' | 'RUKA EDIT' | 'DUO EDIT';

export interface PhotoBrief {
  fileName: string;
  aspectRatio: string;
  subject: string;
  outfit: string;
  lightingAndBackdrop: string;
  framingNote: string;
}

export interface CapsuleLook {
  id: string;
  index: string;
  railCode: string;
  editLabel: 'ASA EDIT' | 'RUKA EDIT' | 'DUO EDIT';
  badge: string;
  titleLine1: string;
  titleLine2: string;
  taglineLine1: string;
  taglineLine2: string;
  eyebrow: string;
  accentKey: AccentKey;
  accentHex: string;
  accentInkHex: string;
  heroBgHex: string;
  heroInkClass: 'dark' | 'light';
  seasonTag: string;
  officialUrl: string;
  image: string;
  stripImage: string;
  productImages: { src: string; label: string }[];
  objectPosition: string;
  stripObjectPosition: string;
  imageAlt: string;
  photoBrief: PhotoBrief;
  specs: { label: string; value: string }[];
  description: string;
  stylingNote: string;
}

export interface CraftStage {
  id: string;
  index: string;
  total: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  tag: string;
  accentHex: string;
  surfaceTintHex: string;
  stageBgHex: string;
  visualType: 'weave' | 'gauge' | 'weights';
  gaugeValue?: string;
  gaugeUnit?: string;
  weights?: { label: string; value: string; highlight?: boolean }[];
}

export interface LookbookPhoto {
  id: string;
  src: string;
  caption: string;
  tag: 'DUO' | 'ASA' | 'RUKA';
}

export interface EditionConfig {
  id: EditionId;
  code: string;
  name: string;
  shortLabel: string;
  eyebrow: string;
  dropSubtitle: string;
  archiveSubtitle: string;
  officialUrl: string;
  looks: CapsuleLook[];
  heroLooks: CapsuleLook[];
  archive: LookbookPhoto[];
  marqueeItems: { text: string; color: string }[];
}

export const CAPSULE_LOOKS: CapsuleLook[] = [
  {
    id: 'napoleon-gobelin',
    index: '01',
    railCode: 'SNIDEL × BM · LOOK 01 · MY SELECT',
    editLabel: 'DUO EDIT',
    badge: 'Hero',
    titleLine1: 'Napoleon &',
    titleLine2: 'Gobelin Duo',
    taglineLine1: 'Street Meets',
    taglineLine2: 'Formal',
    eyebrow: 'My Select — Starring BABYMONSTER RUKA & ASA',
    accentKey: 'blush',
    accentHex: '#EBC8CF',
    accentInkHex: '#9E5A69',
    heroBgHex: '#F6F1EA',
    heroInkClass: 'dark',
    seasonTag: 'AW26',
    officialUrl: SNIDEL_LINKS.mySelectFeature,
    image: '/images/snidel-1023/pc-rail-01.webp',
    stripImage: '/images/snidel-1023/pc-rail-02.webp',
    productImages: [
      { src: '/images/snidel-1023/product/stack-b-01.webp_641e6565.png', label: 'Napoleon Jacket' },
      { src: '/images/snidel-1023/product/stack-c-02.webp_a9cef670.png', label: 'Gobelin Dress' },
    ],
    objectPosition: '50% 18%',
    stripObjectPosition: '50% 16%',
    imageAlt: 'RUKA in Gobelin floral tapestry dress and ASA in gold-button Napoleon jacket with matching vanity bag',
    photoBrief: {
      fileName: 'public/images/snidel-1023/pc-rail-01.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'RUKA & ASA — Iconic Duo Seated Portrait',
      outfit: 'Gold-button black Napoleon cropped jacket, white ruffle cuffs, Gobelin floral jacquard mini dress & vanity bag',
      lightingAndBackdrop: 'Clean Parisian white wainscoting studio with crisp editorial contrast',
      framingNote: 'Anchored right for balanced poster typography on warm ivory canvas',
    },
    specs: [
      { label: 'FABRIC', value: 'Wool Blend + Floral Gobelin Jacquard' },
      { label: 'FIT', value: 'Cropped Napoleon + A-Line Mini' },
      { label: 'DETAIL', value: 'Gold Crest Buttons & Matching Vanity Bag' },
    ],
    description:
      'Signature SNIDEL Street × Formal pairing: ASA in a structured gold-button Napoleon jacket layered over ruffled ivory poplin, paired with RUKA in vintage floral Gobelin tapestry.',
    stylingNote: 'Finish with lace-trimmed knee socks, sleek tall leather boots, and the matching Gobelin chain vanity bag.',
  },
  {
    id: 'asa-blush-fur',
    index: '02',
    railCode: 'SNIDEL × BM · LOOK 02 · ASA EDIT',
    editLabel: 'ASA EDIT',
    badge: 'Hot',
    titleLine1: 'Blush Fur &',
    titleLine2: 'Lace Mini',
    taglineLine1: 'Soft Edge',
    taglineLine2: 'Sharp Silhouette',
    eyebrow: 'My Select — Starring ASA · Tokyo Edit',
    accentKey: 'blush',
    accentHex: '#EBC8CF',
    accentInkHex: '#9E5A69',
    heroBgHex: '#F7ECEE',
    heroInkClass: 'dark',
    seasonTag: 'AW26',
    officialUrl: SNIDEL_LINKS.mySelectFeature,
    image: '/images/snidel-1023/pc-rail-04.webp',
    stripImage: '/images/snidel-1023/meets-05.webp',
    productImages: [
      { src: '/images/snidel-1023/product/meets-05.webp_d32b3070.png', label: 'Blush Fur & Lace Set' },
    ],
    objectPosition: '50% 14%',
    stripObjectPosition: '50% 15%',
    imageAlt: 'ASA wearing SNIDEL blush faux-fur coat with S brooch over charcoal lace-trimmed mini dress and tall boots',
    photoBrief: {
      fileName: 'public/images/snidel-1023/pc-rail-04.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA — Full-Length Studio Portrait',
      outfit: 'Plush blush-pink faux-fur coat with crystal S brooch, charcoal square-neck lace-trim mini dress, platform boots',
      lightingAndBackdrop: 'Warm rose-tinted studio daylight casting soft editorial shadows',
      framingNote: 'Top-weighted crop preserving ASA portrait and sculptural coat silhouette',
    },
    specs: [
      { label: 'FABRIC', value: 'Plush Curl Faux-Fur + Stretch Wool Mini' },
      { label: 'FIT', value: 'Relaxed Coat + Contoured Mini' },
      { label: 'DETAIL', value: 'Crystal S-Monogram Brooch & Lace Neckline' },
    ],
    description:
      'Tactile contrast perfected by ASA: an oversized blush-pink faux-fur outer with crystal SNIDEL monogram brooch draped effortlessly over a sharp charcoal mini dress with delicate white lace trim.',
    stylingNote: 'Balance the plush pastel outerwear with structured black platform knee-high boots and a neutral chain bag.',
  },
  {
    id: 'ruka-ribbon-pinafore',
    index: '03',
    railCode: 'SNIDEL × BM · LOOK 03 · RUKA EDIT',
    editLabel: 'RUKA EDIT',
    badge: 'Iconic',
    titleLine1: 'Lace Ribbon &',
    titleLine2: 'Noir Pinafore',
    taglineLine1: 'Romantic',
    taglineLine2: 'With Attitude',
    eyebrow: 'My Select — Starring RUKA · Tokyo Edit',
    accentKey: 'lavender',
    accentHex: '#DDD4EC',
    accentInkHex: '#685785',
    heroBgHex: '#F2EEF8',
    heroInkClass: 'dark',
    seasonTag: 'AW26',
    officialUrl: SNIDEL_LINKS.mySelectFeature,
    image: '/images/snidel-1023/pc-rail-03.webp',
    stripImage: '/images/snidel-1023/meets-02.webp',
    productImages: [
      { src: '/images/snidel-1023/product/meets-02.webp_f2caf24c.png', label: 'Lace Bow Pinafore' },
    ],
    objectPosition: '50% 15%',
    stripObjectPosition: '50% 15%',
    imageAlt: 'RUKA seated in SNIDEL black flared pinafore dress layered with sheer white lace bow-tie blouse and tall boots',
    photoBrief: {
      fileName: 'public/images/snidel-1023/pc-rail-03.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'RUKA — Editorial Armchair Portrait',
      outfit: 'Voluminous sheer white lace bow-tie blouse under double-button black flared pinafore mini dress & tall black boots',
      lightingAndBackdrop: 'Rosy warm directional studio key light with dramatic chair shadow',
      framingNote: 'Showcases cascading lace bow centerpiece and bold leather boot silhouette',
    },
    specs: [
      { label: 'FABRIC', value: 'Sheer Embroidered Lace + Structured Twill' },
      { label: 'FIT', value: 'Cinched Waist Flared Pinafore' },
      { label: 'DETAIL', value: 'Oversized Cascading Lace Neck Ribbon' },
    ],
    description:
      'RUKA channels dark-romantic Tokyo elegance in a crisp flared black pinafore layered over an ethereal balloon-sleeve blouse anchored by a sweeping sheer lace neck bow.',
    stylingNote: 'Style with glossy heeled boots and minimalist silver hair clips for an editorial finish.',
  },
  {
    id: 'my-select-finale',
    index: '04',
    railCode: 'SNIDEL × BM · LOOK 04 · FINALE',
    editLabel: 'DUO EDIT',
    badge: 'Limited',
    titleLine1: 'My Select',
    titleLine2: 'Atelier Finale',
    taglineLine1: 'Built For',
    taglineLine2: 'The Spotlight',
    eyebrow: 'My Select — Starring BABYMONSTER RUKA & ASA',
    accentKey: 'sky',
    accentHex: '#CBDCE8',
    accentInkHex: '#4B687D',
    heroBgHex: '#EDF3F7',
    heroInkClass: 'dark',
    seasonTag: 'AW26',
    officialUrl: SNIDEL_LINKS.mySelectFeature,
    image: '/images/snidel-1023/pc-rail-07.webp',
    stripImage: '/images/snidel-1023/outro-01.webp',
    productImages: [
      { src: '/images/snidel-1023/product/stack-c-02.webp_a9cef670.png', label: 'Gobelin Dress' },
      { src: '/images/snidel-1023/product/stack-b-01.webp_641e6565.png', label: 'Napoleon Jacket' },
    ],
    objectPosition: '50% 16%',
    stripObjectPosition: '50% 15%',
    imageAlt: 'ASA and RUKA smiling together in SNIDEL My Select coordinated Napoleon jacket and Gobelin floral dress',
    photoBrief: {
      fileName: 'public/images/snidel-1023/pc-rail-07.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA & RUKA — Candid Duo Spotlight',
      outfit: 'Full coordinated My Select capsule pairing tailored wool, ruffle cuffs, floral tapestry and tall leather boots',
      lightingAndBackdrop: 'Soft high-key atelier backdrop with clean specular highlights',
      framingNote: 'Captures effortless duo chemistry across right editorial panel',
    },
    specs: [
      { label: 'FABRIC', value: 'Curated Capsule Full-Look Bundle' },
      { label: 'FIT', value: 'Coordinated Duo Silhouette' },
      { label: 'ORIGIN', value: 'SNIDEL Japan 2026 Limited Release' },
    ],
    description:
      'The complete MY SELECT capsule experience curated with BABYMONSTER’s RUKA & ASA—merging heritage jacquard textiles, crisp military tailoring, and playful Tokyo femininity.',
    stylingNote: 'Mix and match separates across both edits to shift effortlessly from daytime café runs to evening spotlights.',
  },
];

export const HOLIDAY_1201_LOOKS: CapsuleLook[] = [
  {
    id: 'holiday-tweed-duo',
    index: '01',
    railCode: 'SNIDEL × BM · 1201 · LOOK 01',
    editLabel: 'DUO EDIT',
    badge: 'Hero',
    titleLine1: 'Crystal & Sequin',
    titleLine2: 'Tweed Duo',
    taglineLine1: 'Holiday',
    taglineLine2: 'Edition',
    eyebrow: 'Holiday Edition 1201 — Starring RUKA & ASA',
    accentKey: 'blush',
    accentHex: '#EBC8CF',
    accentInkHex: '#9E5A69',
    heroBgHex: '#F6F1EA',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2447-pc.webp',
    stripImage: '/images/snidel-1201/photo-2379-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2318-pc.webp_daa79275.png', label: 'Crystal-Strap Tweed' },
      { src: '/images/snidel-1201/product/photo-2081-pc.webp_6db33dfd.png', label: 'Sequin Tweed Jacket' },
    ],
    objectPosition: '50% 15%',
    stripObjectPosition: '50% 14%',
    imageAlt: 'ASA in crystal-strap tweed jumpsuit with pearl beret and RUKA in sequin-flecked fur-cuff tweed jacket',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2447-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA & RUKA — Holiday Edition Key Visual',
      outfit: 'Black sequin-woven tweed bustier jumpsuit, pearl beret, and fur-trimmed fringe tweed jacket',
      lightingAndBackdrop: 'Classic ivory paneled Tokyo salon with crisp specular sparkle',
      framingNote: 'Dual-figure framing anchored right for Holiday Edition hero typography',
    },
    specs: [
      { label: 'FABRIC', value: 'Sequin-Woven Bouclé Tweed' },
      { label: 'FIT', value: 'Tailored Bustier + Cropped Jacket' },
      { label: 'DETAIL', value: 'Crystal Shoulder Straps & Faux-Fur Cuffs' },
    ],
    description:
      'Opening the 1201 Holiday Edition: ASA wears a jewel-strapped black tweed jumpsuit topped with a pearl-studded beret alongside RUKA in a shimmering fur-cuff tweed set.',
    stylingNote: 'Layer pearl-encrusted accessories and glossy knee-high leather boots for effortless winter evening glamour.',
  },
  {
    id: 'holiday-ivory-down',
    index: '02',
    railCode: 'SNIDEL × BM · 1201 · LOOK 02',
    editLabel: 'ASA EDIT',
    badge: 'Holiday',
    titleLine1: 'Fur-Collar',
    titleLine2: 'Ivory Down',
    taglineLine1: 'Sculpted',
    taglineLine2: 'Winter Warmth',
    eyebrow: 'Holiday Edition 1201 — Starring ASA',
    accentKey: 'mocha',
    accentHex: '#EAE1D5',
    accentInkHex: '#7A6658',
    heroBgHex: '#F7ECEE',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2763-pc.webp',
    stripImage: '/images/snidel-1201/photo-2763-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2763-pc.webp_00595bfe.png', label: 'Fur-Collar Down Coat' },
    ],
    objectPosition: '50% 12%',
    stripObjectPosition: '50% 12%',
    imageAlt: 'ASA wearing SNIDEL belted ivory long down coat with plush fur collar against embroidered botanical backdrop',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2763-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA — Belted Ivory Down Coat',
      outfit: 'Longline quilted cream down coat with detachable plush fur collar and silver clasp waist belt',
      lightingAndBackdrop: 'Botanical embroidery backdrop over pastel blush carpet',
      framingNote: 'Full vertical silhouette showcasing cinched A-line winter tailoring',
    },
    specs: [
      { label: 'FABRIC', value: 'Matte Taffeta Down + Eco-Fur Collar' },
      { label: 'FIT', value: 'Belted Fit-and-Flare Longline' },
      { label: 'DETAIL', value: 'Metal Buckle Waist Belt & Storm Hood' },
    ],
    description:
      'Refined cold-weather proportion: an ankle-skimming cream down coat tailored with a silver-buckled waist belt and cloud-soft fur framing the face.',
    stylingNote: 'Pair with taupe square-toe boots to echo the soft greige-ivory palette.',
  },
  {
    id: 'holiday-botanical-tulle',
    index: '03',
    railCode: 'SNIDEL × BM · 1201 · LOOK 03',
    editLabel: 'RUKA EDIT',
    badge: 'Couture',
    titleLine1: 'Botanical',
    titleLine2: 'Tulle Gown',
    taglineLine1: 'Ethereal',
    taglineLine2: 'Tokyo Poise',
    eyebrow: 'Holiday Edition 1201 — Starring RUKA',
    accentKey: 'lavender',
    accentHex: '#DDD4EC',
    accentInkHex: '#685785',
    heroBgHex: '#F2EEF8',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2950.webp',
    stripImage: '/images/snidel-1201/photo-2891-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2891-pc.webp_b67dd641.png', label: 'Botanical Tulle Gown' },
    ],
    objectPosition: '50% 14%',
    stripObjectPosition: '50% 14%',
    imageAlt: 'RUKA in champagne-ivory embroidered floral tulle halter gown with sheer ruffled peplum',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2950.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'RUKA — Embroidered Tulle Evening Gown',
      outfit: 'High-neck sheer tulle halter bodice, pastel floral threadwork, ruffled peplum waist, full pleated skirt',
      lightingAndBackdrop: 'Noir floral embroidery canvas with luminous champagne dress key light',
      framingNote: 'Highlights delicate floral embroidery and fluid sheer tulle drape',
    },
    specs: [
      { label: 'FABRIC', value: 'Point-d’Esprit Tulle + Satin Lining' },
      { label: 'FIT', value: 'Corseted Bodice + Flowing Maxi Skirt' },
      { label: 'DETAIL', value: 'Pastel Botanical Embroidery & Tie Straps' },
    ],
    description:
      'Dreamlike formal femininity: RUKA in a champagne-ivory dotted tulle dress embroidered with powdery pastel blooms, framed by a ruffled waist peplum and ribbon shoulder ties.',
    stylingNote: 'Keep jewelry whisper-thin so the delicate neckline embroidery stays center stage.',
  },
  {
    id: 'holiday-velvet-ribbon',
    index: '04',
    railCode: 'SNIDEL × BM · 1201 · LOOK 04',
    editLabel: 'ASA EDIT',
    badge: 'Signature',
    titleLine1: 'Velvet Ribbon',
    titleLine2: 'Knit Ensemble',
    taglineLine1: 'Monochrome',
    taglineLine2: 'With Grace',
    eyebrow: 'Holiday Edition 1201 — Starring ASA',
    accentKey: 'sky',
    accentHex: '#CBDCE8',
    accentInkHex: '#4B687D',
    heroBgHex: '#EDF3F7',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-3024-pc.webp',
    stripImage: '/images/snidel-1201/photo-3024-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-3024-pc.webp_0df629f6.png', label: 'Velvet Ribbon Set' },
    ],
    objectPosition: '50% 14%',
    stripObjectPosition: '50% 14%',
    imageAlt: 'ASA wearing ivory knit peplum top with black velvet bow, contrast-trim cardigan, and quilted vanity bag',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-3024-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA — Contrast Cardigan & Ribbon Knit',
      outfit: 'Cream pointelle peplum cami with black velvet ribbon, black-piped cropped cardigan, quilted ivory vanity bag',
      lightingAndBackdrop: 'Embroidered dark salon wall with blush velvet studio floor',
      framingNote: 'Balanced mid-to-full portrait capturing ribbon detail and quilted hardware',
    },
    specs: [
      { label: 'FABRIC', value: 'Fine-Gauge Ribbed Knit + Velvet' },
      { label: 'FIT', value: 'Cropped Cardigan + Peplum Layer' },
      { label: 'DETAIL', value: 'Black Velvet Bow & Quilted Vanity Bag' },
    ],
    description:
      'Crisp monochrome charm: an ivory pointelle peplum knit crowned with a bold black velvet bow, layered beneath a contrast-piped cropped cardigan.',
    stylingNote: 'Carry the matching quilted ivory vanity bag with crystal bow hardware.',
  },
  {
    id: 'holiday-powder-blue',
    index: '05',
    railCode: 'SNIDEL × BM · 1201 · LOOK 05',
    editLabel: 'RUKA EDIT',
    badge: 'Pastel',
    titleLine1: 'Powder-Blue',
    titleLine2: 'Cardigan & Tulle',
    taglineLine1: 'Airy Pastel',
    taglineLine2: 'Movement',
    eyebrow: 'Holiday Edition 1201 — Starring RUKA',
    accentKey: 'sky',
    accentHex: '#CBDCE8',
    accentInkHex: '#4B687D',
    heroBgHex: '#EDF3F7',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2653-pc.webp',
    stripImage: '/images/snidel-1201/photo-2653-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2653-pc.webp_1d14a128.png', label: 'Powder-Blue Cardigan' },
    ],
    objectPosition: '50% 14%',
    stripObjectPosition: '50% 14%',
    imageAlt: 'RUKA wearing powder-blue sweetheart knit cardigan paired with tiered ivory tulle skirt and bow heels',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2653-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'RUKA — Powder-Blue Cardigan & Tiered Tulle',
      outfit: 'Sweetheart-neck pale sky knit cardigan with gold buttons over tiered ivory tulle maxi skirt',
      lightingAndBackdrop: 'Soft sheer curtain studio in bright white-ivory daylight',
      framingNote: 'Full vertical poise showing airy tulle layers and bow platform heels',
    },
    specs: [
      { label: 'FABRIC', value: 'Soft Brushed Knit + Multi-Tier Tulle' },
      { label: 'FIT', value: 'Cropped Waist + Voluminous Skirt' },
      { label: 'DETAIL', value: 'Sweetheart Neckline & Gold Crest Buttons' },
    ],
    description:
      'Signature SNIDEL pastel balance: a cropped powder-blue sweetheart cardigan fastened with gold crest buttons floats effortlessly over a cloud of tiered ivory tulle.',
    stylingNote: 'Anchor the ethereal skirt volume with cream ribbon platform pumps.',
  },
  {
    id: 'holiday-ivory-knit',
    index: '06',
    railCode: 'SNIDEL × BM · 1201 · LOOK 06',
    editLabel: 'ASA EDIT',
    badge: 'Classic',
    titleLine1: 'Ivory Flare',
    titleLine2: 'Knit Dress',
    taglineLine1: 'Clean Lines',
    taglineLine2: 'Soft Flare',
    eyebrow: 'Holiday Edition 1201 — Starring ASA',
    accentKey: 'mocha',
    accentHex: '#EAE1D5',
    accentInkHex: '#7A6658',
    heroBgHex: '#F6F1EA',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2812-pc.webp',
    stripImage: '/images/snidel-1201/photo-2812-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2812-pc.webp_5eeabaf9.png', label: 'Ivory Flare Knit' },
    ],
    objectPosition: '50% 12%',
    stripObjectPosition: '50% 12%',
    imageAlt: 'ASA in mock-neck ivory rib-knit fit-and-flare mini dress with gold monogram emblem and mocha boots',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2812-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA — Ivory Mock-Neck Flare Dress',
      outfit: 'Fitted mock-neck cream knit dress with slit button cuffs, gold emblem, and flared mini skirt',
      lightingAndBackdrop: 'High-contrast dark backdrop with antique chest & blush floor',
      framingNote: 'Highlights sculpted waist seam and sleek mocha tall leather boots',
    },
    specs: [
      { label: 'FABRIC', value: 'Sculpting Rib-Knit Wool Blend' },
      { label: 'FIT', value: 'Contoured Bodice + Flared Skirt' },
      { label: 'DETAIL', value: 'Slit Button Cuffs & Gold Monogram' },
    ],
    description:
      'Minimalist Tokyo polish: an ivory mock-neck knit dress engineered with fine vertical ribbing at the bodice that releases into a crisp, sculptural flare.',
    stylingNote: 'Style with warm mocha knee-high leather boots for tonal Street × Formal contrast.',
  },
  {
    id: 'holiday-cream-fur',
    index: '07',
    railCode: 'SNIDEL × BM · 1201 · LOOK 07',
    editLabel: 'RUKA EDIT',
    badge: 'Plush',
    titleLine1: 'Cream Faux-Fur',
    titleLine2: 'Casquette Coat',
    taglineLine1: 'Plush Texture',
    taglineLine2: 'Parisian Mood',
    eyebrow: 'Holiday Edition 1201 — Starring RUKA',
    accentKey: 'blush',
    accentHex: '#EBC8CF',
    accentInkHex: '#9E5A69',
    heroBgHex: '#F7ECEE',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-3169-pc.webp',
    stripImage: '/images/snidel-1201/photo-3169-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-3169-pc.webp_9d68a4ca.png', label: 'Cream Fur Coat' },
    ],
    objectPosition: '50% 12%',
    stripObjectPosition: '50% 12%',
    imageAlt: 'RUKA wearing cream collarless faux-fur coat, matching wool casquette, greige crossbody bag, and mocha boots',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-3169-pc.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'RUKA — Cream Faux-Fur & Greige Bag',
      outfit: 'Velvety cream collarless faux-fur coat, ivory wool casquette cap, structured greige leather crossbody',
      lightingAndBackdrop: 'Monochrome silver botanical wall with rose studio carpet',
      framingNote: 'Warm neutral tonal layering from ivory cap down to mocha boots',
    },
    specs: [
      { label: 'FABRIC', value: 'Silky Shear-Pile Faux-Fur' },
      { label: 'FIT', value: 'Collarless Cocoon Silhouette' },
      { label: 'DETAIL', value: 'Wool Casquette & Greige Hardware Bag' },
    ],
    description:
      'Effortless winter texture: RUKA pairs a luminous collarless cream fur coat with a matching wool casquette and structured greige leather satchel.',
    stylingNote: 'Keep the palette strictly tonal across ivory, greige, and mocha for quiet luxury.',
  },
  {
    id: 'holiday-sequin-finale',
    index: '08',
    railCode: 'SNIDEL × BM · 1201 · FINALE',
    editLabel: 'DUO EDIT',
    badge: 'Limited',
    titleLine1: 'Holiday Edition',
    titleLine2: 'Tweed Finale',
    taglineLine1: 'Together',
    taglineLine2: 'In Tweed',
    eyebrow: 'Holiday Edition 1201 — Starring RUKA & ASA',
    accentKey: 'lavender',
    accentHex: '#DDD4EC',
    accentInkHex: '#685785',
    heroBgHex: '#F2EEF8',
    heroInkClass: 'dark',
    seasonTag: 'HOLIDAY 26',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    image: '/images/snidel-1201/photo-2503.webp',
    stripImage: '/images/snidel-1201/photo-2447-pc.webp',
    productImages: [
      { src: '/images/snidel-1201/product/photo-2081-pc.webp_6db33dfd.png', label: 'Sequin Tweed Jacket' },
      { src: '/images/snidel-1201/product/photo-2318-pc.webp_daa79275.png', label: 'Crystal-Strap Tweed' },
    ],
    objectPosition: '50% 18%',
    stripObjectPosition: '50% 14%',
    imageAlt: 'ASA and RUKA close-up in sparkling black tweed, pearl beret, and crystal floral straps',
    photoBrief: {
      fileName: 'public/images/snidel-1201/photo-2503.webp',
      aspectRatio: '3:4 Editorial Portrait',
      subject: 'ASA & RUKA — Holiday Finale Duo',
      outfit: 'Coordinated black crystal-and-sequin bouclé tweed separates with pearl and crystal trim',
      lightingAndBackdrop: 'Classic ivory studio paneling with crisp highlight shimmer',
      framingNote: 'Showcases synchronized black-and-crystal tweed craftsmanship',
    },
    specs: [
      { label: 'FABRIC', value: 'Micro-Sequin Bouclé Tweed Duo' },
      { label: 'FIT', value: 'Coordinated Holiday Capsule Pair' },
      { label: 'ORIGIN', value: 'SNIDEL Japan 1201 Holiday Edition' },
    ],
    description:
      'The Holiday Edition finale brings ASA & RUKA together in luminous black bouclé tweed—balancing structured tailoring, fur cuffs, and sparkling crystal straps.',
    stylingNote: 'Alternate the jacket and bustier separates between daytime knitwear and evening statement boots.',
  },
];

export const LOOKBOOK_ARCHIVE: LookbookPhoto[] = [
  // DUO (4 verified frames featuring both RUKA & ASA)
  { id: 'mv', src: '/images/snidel-1023/mv.webp', caption: 'Main Visual — RUKA & ASA', tag: 'DUO' },
  { id: 'stack-a-02', src: '/images/snidel-1023/stack-a-02.webp', caption: 'Duo Back-to-Back — Napoleon & Gobelin', tag: 'DUO' },
  { id: 'stack-a-01', src: '/images/snidel-1023/stack-a-01.webp', caption: 'Duo Close-Up — ASA & RUKA', tag: 'DUO' },
  { id: 'outro-01', src: '/images/snidel-1023/outro-01.webp', caption: 'My Select Closing Frame — ASA & RUKA', tag: 'DUO' },

  // ASA (6 verified frames — short black bob)
  { id: 'meets-05', src: '/images/snidel-1023/meets-05.webp', caption: 'ASA — Blush Faux-Fur & Lace Mini', tag: 'ASA' },
  { id: 'meets-04', src: '/images/snidel-1023/meets-04.webp', caption: 'ASA — Crystal S-Brooch Fur Close-Up', tag: 'ASA' },
  { id: 'stack-b-01', src: '/images/snidel-1023/stack-b-01.webp', caption: 'ASA — Napoleon Jacket & Gobelin Bag', tag: 'ASA' },
  { id: 'style-02', src: '/images/snidel-1023/style-02.webp', caption: 'ASA — SNIDEL Hair Clip & Bow Knit', tag: 'ASA' },
  { id: 'slide-e-01', src: '/images/snidel-1023/slide-e-01.jpg', caption: 'ASA — Houndstooth Bow Cape & Vanity Bag', tag: 'ASA' },
  { id: 'slide-c-01', src: '/images/snidel-1023/slide-c-01.webp', caption: 'ASA — Sheer Dotted Ruffle Gown', tag: 'ASA' },

  // RUKA (6 verified frames — long blonde hair)
  { id: 'meets-01', src: '/images/snidel-1023/meets-01.webp', caption: 'RUKA — Lace Ribbon & Noir Pinafore', tag: 'RUKA' },
  { id: 'meets-03', src: '/images/snidel-1023/meets-03.webp', caption: 'RUKA — Sheer Lace Bow Close-Up', tag: 'RUKA' },
  { id: 'stack-c-01', src: '/images/snidel-1023/stack-c-01.webp', caption: 'RUKA — Gobelin Floral Tapestry Edit', tag: 'RUKA' },
  { id: 'charms-01', src: '/images/snidel-1023/charms-01.webp', caption: 'RUKA — Shaggy Blush Fur & Floral Slip', tag: 'RUKA' },
  { id: 'style-01', src: '/images/snidel-1023/style-01.webp', caption: 'RUKA — Fuzzy Knit & SNIDEL Tote', tag: 'RUKA' },
  { id: 'slide-d-01', src: '/images/snidel-1023/slide-d-01.webp', caption: 'RUKA — Belted Taupe Wool Trench', tag: 'RUKA' },
];

export const HOLIDAY_1201_ARCHIVE: LookbookPhoto[] = [
  // DUO (3 verified 1201 frames featuring both ASA & RUKA)
  { id: '1201-2447', src: '/images/snidel-1201/photo-2447-pc.webp', caption: 'Holiday Key Visual — ASA & RUKA Tweed', tag: 'DUO' },
  { id: '1201-2379', src: '/images/snidel-1201/photo-2379-pc.webp', caption: 'Duo Tweed & Crystal Straps — ASA & RUKA', tag: 'DUO' },
  { id: '1201-2503', src: '/images/snidel-1201/photo-2503.webp', caption: 'Pearl Beret & Sequin Tweed Close-Up', tag: 'DUO' },

  // ASA (7 verified 1201 frames — short black bob)
  { id: '1201-2318', src: '/images/snidel-1201/photo-2318-pc.webp', caption: 'ASA — Crystal-Strap Tweed Jumpsuit & Bag', tag: 'ASA' },
  { id: '1201-2353', src: '/images/snidel-1201/photo-2353-pc.webp', caption: 'ASA — Chain-Belt Tweed & Pearl Beret', tag: 'ASA' },
  { id: '1201-2763', src: '/images/snidel-1201/photo-2763-pc.webp', caption: 'ASA — Fur-Collar Ivory Long Down Coat', tag: 'ASA' },
  { id: '1201-2807', src: '/images/snidel-1201/photo-2807-pc.webp', caption: 'ASA — Plush Fur Hood Studio Portrait', tag: 'ASA' },
  { id: '1201-2812', src: '/images/snidel-1201/photo-2812-pc.webp', caption: 'ASA — Ivory Mock-Neck Flare Knit Dress', tag: 'ASA' },
  { id: '1201-3024', src: '/images/snidel-1201/photo-3024-pc.webp', caption: 'ASA — Velvet Ribbon Knit & Vanity Bag', tag: 'ASA' },
  { id: '1201-3113', src: '/images/snidel-1201/photo-3113-pc.webp', caption: 'ASA — Crystal Bow Earrings Close-Up', tag: 'ASA' },

  // RUKA (6 verified 1201 frames — long blonde hair)
  { id: '1201-2081', src: '/images/snidel-1201/photo-2081-pc.webp', caption: 'RUKA — Sequin Tweed Jacket & Fur Cuffs', tag: 'RUKA' },
  { id: '1201-2238', src: '/images/snidel-1201/photo-2238-pc.webp', caption: 'RUKA — Black Rib Knit & Fringe Tweed Skirt', tag: 'RUKA' },
  { id: '1201-2256', src: '/images/snidel-1201/photo-2256-pc.webp', caption: 'RUKA — Pearl Drop Earrings Portrait', tag: 'RUKA' },
  { id: '1201-2653', src: '/images/snidel-1201/photo-2653-pc.webp', caption: 'RUKA — Powder-Blue Cardigan & Tulle Skirt', tag: 'RUKA' },
  { id: '1201-3169', src: '/images/snidel-1201/photo-3169-pc.webp', caption: 'RUKA — Cream Faux-Fur Coat & Casquette', tag: 'RUKA' },
  { id: '1201-2891', src: '/images/snidel-1201/photo-2891-pc.webp', caption: 'RUKA — Botanical Embroidered Tulle Gown', tag: 'RUKA' },
];

export const MARQUEE_ITEMS: { text: string; color: string }[] = [
  { text: 'MY SELECT STARRING RUKA & ASA', color: '#C88D99' },
  { text: 'STREET MEETS FORMAL', color: '#7A6658' },
  { text: 'SNIDEL × BABYMONSTER 26', color: '#8E7EB0' },
  { text: 'TOKYO ATELIER CAPSULE', color: '#6B8FA6' },
];

export const HOLIDAY_1201_MARQUEE: { text: string; color: string }[] = [
  { text: 'HOLIDAY EDITION 1201 · RUKA & ASA', color: '#C88D99' },
  { text: 'SEQUIN TWEED & BOTANICAL TULLE', color: '#7A6658' },
  { text: 'STREET MEETS FORMAL · TOKYO', color: '#8E7EB0' },
  { text: 'SNIDEL × BABYMONSTER HOLIDAY 26', color: '#6B8FA6' },
];

export const EDITIONS: Record<EditionId, EditionConfig> = {
  '1023': {
    id: '1023',
    code: '1023',
    name: 'MY SELECT',
    shortLabel: '1023 · MY SELECT',
    eyebrow: 'Issue 1023 · My Select Editorial',
    dropSubtitle:
      'SNIDEL × BABYMONSTER MY SELECT (1023) starring RUKA & ASA. Hover or tap any portrait to reveal its flat-lay garment photography.',
    archiveSubtitle: 'SNIDEL Official Campaign 1023 · My Select Editorial',
    officialUrl: SNIDEL_LINKS.mySelectFeature,
    looks: CAPSULE_LOOKS,
    heroLooks: CAPSULE_LOOKS,
    archive: LOOKBOOK_ARCHIVE,
    marqueeItems: MARQUEE_ITEMS,
  },
  '1201': {
    id: '1201',
    code: '1201',
    name: 'HOLIDAY EDITION',
    shortLabel: '1201 · HOLIDAY EDITION',
    eyebrow: 'Issue 1201 · Holiday Edition',
    dropSubtitle:
      'SNIDEL × BABYMONSTER HOLIDAY EDITION (1201) — 08 winter looks in sequin tweed, ivory down, and botanical tulle with product reveals.',
    archiveSubtitle: 'SNIDEL Official Campaign 1201 · Holiday Edition',
    officialUrl: SNIDEL_LINKS.holidayEdition1201,
    looks: HOLIDAY_1201_LOOKS,
    heroLooks: HOLIDAY_1201_LOOKS.slice(0, 4),
    archive: HOLIDAY_1201_ARCHIVE,
    marqueeItems: HOLIDAY_1201_MARQUEE,
  },
};

export const EDITION_LIST: EditionConfig[] = [EDITIONS['1023'], EDITIONS['1201']];

export const CRAFT_STAGES: CraftStage[] = [
  {
    id: 'gobelin-jacquard',
    index: '01',
    total: '/03',
    titleLine1: 'Gobelin',
    titleLine2: 'Jacquard Weave',
    description:
      'Multi-threaded vintage botanical jacquard woven with dense tapestry depth—paired against crisp black wool tailoring and gold crest buttons.',
    tag: '8-Thread Botanical Tapestry',
    accentHex: '#B57483',
    surfaceTintHex: '#EBC8CF',
    stageBgHex: '#FAF7F2',
    visualType: 'weave',
  },
  {
    id: 'street-formal',
    index: '02',
    total: '/03',
    titleLine1: 'Street ×',
    titleLine2: 'Formal Cut',
    description:
      'Architectural Napoleon shoulders meet flared mini silhouettes and cascading sheer lace bows. Pattern-graded in Tokyo for stage-ready movement.',
    tag: '360° Tailored Drape',
    accentHex: '#436855',
    surfaceTintHex: '#CDE0D5',
    stageBgHex: '#F4EFE8',
    visualType: 'gauge',
    gaugeValue: '360',
    gaugeUnit: 'DEGREE DRAPE',
  },
  {
    id: 'feather-lace',
    index: '03',
    total: '/03',
    titleLine1: 'Sheer Lace &',
    titleLine2: 'Plush Faux-Fur',
    description:
      'Cloud-soft curl faux-fur coats, satin lace trims, and beaded chiffon cuffs calibrated for dramatic contrast without bulk.',
    tag: '290g · Sheer Lace & Fur',
    accentHex: '#685785',
    surfaceTintHex: '#DDD4EC',
    stageBgHex: '#F4F0F7',
    visualType: 'weights',
    weights: [
      { label: 'Lace Ribbon Blouse', value: '240g', highlight: true },
      { label: 'Gobelin Floral Dress', value: '390g' },
      { label: 'Napoleon Wool Jacket', value: '540g' },
      { label: 'Blush Faux-Fur Coat', value: '820g' },
    ],
  },
];

export const CRAFT_TICKER_ITEMS = [
  'GOBELIN FLORAL JACQUARD',
  'NAPOLEON GOLD BUTTONS',
  'SHEER LACE RIBBON',
  'BLUSH FAUX-FUR COAT',
  'MY SELECT · RUKA & ASA',
];

export const FOOTER_COLUMNS: {
  heading: string;
  accent: string;
  links: { label: string; href: string; external?: boolean }[];
}[] = [
  {
    heading: 'Looks',
    accent: '#9E5A69',
    links: [
      { label: 'Napoleon & Gobelin', href: '#collections' },
      { label: 'Blush Fur & Lace', href: '#collections' },
      { label: 'Sequin Tweed Duo', href: '#collections' },
      { label: 'Botanical Tulle Gown', href: '#collections' },
    ],
  },
  {
    heading: 'Edits',
    accent: '#7A6658',
    links: [
      { label: 'Asa Edit', href: '#collections' },
      { label: 'Ruka Edit', href: '#collections' },
      { label: 'Lookbook Archive', href: '#archive' },
      { label: 'Atelier Spec', href: '#craft' },
    ],
  },
  {
    heading: 'Official',
    accent: '#685785',
    links: [
      { label: 'SNIDEL Official', href: SNIDEL_LINKS.officialHome, external: true },
      { label: '1023 · MY SELECT', href: SNIDEL_LINKS.mySelectFeature, external: true },
      { label: '1201 · HOLIDAY EDITION', href: SNIDEL_LINKS.holidayEdition1201, external: true },
      { label: 'USAGI ONLINE', href: SNIDEL_LINKS.usagiOnline, external: true },
    ],
  },
  {
    heading: 'Credits',
    accent: '#4B687D',
    links: [
      { label: 'Hero Lookbook', href: '#hero' },
      { label: 'Instagram', href: SNIDEL_LINKS.instagram, external: true },
      { label: 'TikTok', href: SNIDEL_LINKS.tiktok, external: true },
      { label: 'Attribution', href: '#footer' },
    ],
  },
];

void gsap;

/** Shared GSAP registration for editorial scroll/hero motion (Batch 2A). */
export const GSAP_DEFAULTS = {
  duration: 0.8,
  ease: 'power3.out',
} as const;
