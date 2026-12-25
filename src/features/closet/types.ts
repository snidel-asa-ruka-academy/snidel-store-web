export interface ClosetItem {
  id: number;
  name: string;
  category: string;
  colorName: string | null;
  notes: string | null;
  imageUrl: string | null;
  createdAt: string;
}

export interface PurchasedClosetItem {
  productId: number;
  productName: string;
  productSlug: string;
  color: string | null;
  size: string | null;
  imageUrl: string | null;
  orderCode: string;
  purchasedAt: string;
}

export interface ClosetOverviewResponse {
  purchasedItems: PurchasedClosetItem[];
  customItems: ClosetItem[];
}

export interface CreateClosetItemPayload {
  name: string;
  category: string;
  colorName?: string | null;
  notes?: string | null;
  imageUrl?: string | null;
}

export type ClosetMatchSource = "PURCHASED" | "CUSTOM";

export interface ClosetMatchItem {
  source: ClosetMatchSource;
  itemName: string;
  category: string;
  reason: string;
  color: string | null;
}

export interface ClosetMatchResponse {
  productSlug: string;
  productName: string;
  matches: ClosetMatchItem[];
}

export type ClosetItemSource = "PURCHASED" | "CUSTOM";

export interface WearStat {
  itemSource: ClosetItemSource;
  itemRefId: number;
  wearCount: number;
  lastWornAt: string | null;
  costPerWear: number;
}

export interface RecordWearPayload {
  itemSource: ClosetItemSource;
  itemRefId: number;
}

export interface CalendarEntry {
  id: number;
  plannedDate: string;
  title: string;
  occasion: string;
  weatherSummary: string;
  itemsJson: string;
  worn: boolean;
}

export interface CreateCalendarEntryPayload {
  plannedDate: string;
  title: string;
  occasion: string;
  weatherSummary: string;
  itemsJson?: string;
}
