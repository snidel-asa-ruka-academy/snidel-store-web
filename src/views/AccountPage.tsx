"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@/lib/router-compat";
import { Heart, MapPin, Menu, Package, Plus, Shirt, Trash2 } from "lucide-react";
import { Badge, Button, Chip, EditorialDialog, Field, Input, Skeleton } from "@/components/ui";
import {
  signOutUser,
  useAddressesQuery,
  useAuthModalStore,
  useAuthStore,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useUpdateAddressMutation,
  useUpdateProfileMutation,
} from "@/features/auth";
import {
  useAddClosetItemMutation,
  useClosetOverviewQuery,
  useClosetWearStatsQuery,
  useDeleteClosetItemMutation,
  useRecordClosetWearMutation,
  type WearStat,
} from "@/features/closet";
import { getOrderStatusMeta, useOrdersQuery } from "@/features/orders";
import { useWishlist } from "@/features/wishlist";
import { formatDateTimeVN, formatVnd } from "@/lib/format";
import { isApiError } from "@/types/problemDetail";
import type { Address, OrderStatus, UpsertAddressRequest } from "@/types/api";
import { AddressFormDialog } from "@/components/auth/AddressFormDialog";
import { OrderDetailSheet } from "@/components/auth/OrderDetailSheet";
import { ClosetCalendarSection } from "@/components/account/ClosetCalendarSection";
import { LoyaltyClubSection } from "@/components/account/LoyaltyClubSection";

type AccountTab = "profile" | "addresses" | "orders" | "wishlist" | "closet" | "loyalty";

const TABS: { id: AccountTab; label: string }[] = [
  { id: "profile", label: "Hồ sơ" },
  { id: "addresses", label: "Sổ địa chỉ" },
  { id: "orders", label: "Đơn hàng" },
  { id: "wishlist", label: "Yêu thích" },
  { id: "closet", label: "Tủ đồ" },
  { id: "loyalty", label: "SNIDEL Club" },
];

const CLOSET_CATEGORY_OPTIONS = [
  "Áo khoác",
  "Áo len",
  "Áo sơ mi",
  "Áo thun",
  "Đầm",
  "Chân váy",
  "Quần",
  "Túi xách",
  "Giày",
  "Phụ kiện",
] as const;

const HTTPS_URL_PATTERN = /^https:\/\/\S+$/i;

function formatClosetDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatDateTimeVN(value);
}

const ORDER_FILTERS: { label: string; value: OrderStatus | undefined }[] = [
  { label: "Tất cả", value: undefined },
  { label: "Chờ xác nhận", value: "PENDING" },
  { label: "Đã xác nhận", value: "CONFIRMED" },
  { label: "Đang giao", value: "SHIPPING" },
  { label: "Hoàn tất", value: "COMPLETED" },
  { label: "Đã hủy", value: "CANCELLED" },
];

function friendlyError(error: unknown, fallback: string): string {
  return isApiError(error) ? error.detail : fallback;
}

function formatAddressLine(address: Address): string {
  return [address.streetLine, address.ward, address.district, address.province]
    .filter(Boolean)
    .join(", ");
}

export default function AccountPage() {
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const lockedMessage = useAuthStore((s) => s.lockedMessage);
  const openAuthModal = useAuthModalStore((s) => s.open);

  const [activeTab, setActiveTab] = useState<AccountTab>("profile");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const updateProfileMutation = useUpdateProfileMutation();
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const addressesQuery = useAddressesQuery(Boolean(profile));
  const createAddressMutation = useCreateAddressMutation();
  const updateAddressMutation = useUpdateAddressMutation();
  const deleteAddressMutation = useDeleteAddressMutation();
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressSaveError, setAddressSaveError] = useState<string | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [orderFilter, setOrderFilter] = useState<OrderStatus | undefined>(undefined);
  const ordersQuery = useOrdersQuery(Boolean(profile), orderFilter);
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(null);

  const wishlist = useWishlist();

  const closetQuery = useClosetOverviewQuery(Boolean(profile));
  const wearStatsQuery = useClosetWearStatsQuery(Boolean(profile));
  const addClosetItemMutation = useAddClosetItemMutation();
  const deleteClosetItemMutation = useDeleteClosetItemMutation();
  const recordWearMutation = useRecordClosetWearMutation();
  const [closetName, setClosetName] = useState("");
  const [closetCategory, setClosetCategory] = useState("");
  const [closetColor, setClosetColor] = useState("");
  const [closetNotes, setClosetNotes] = useState("");
  const [closetImageUrl, setClosetImageUrl] = useState("");
  const [closetError, setClosetError] = useState<string | null>(null);
  const [closetSaved, setClosetSaved] = useState(false);

  useEffect(() => {
    setFullName(profile?.fullName ?? "");
    setPhone(profile?.phone ?? "");
    setProfileSaved(false);
    setProfileError(null);
  }, [profile]);

  const orders = useMemo(() => ordersQuery.data?.items ?? [], [ordersQuery.data]);
  const purchasedItems = useMemo(() => closetQuery.data?.purchasedItems ?? [], [closetQuery.data]);
  const customItems = useMemo(() => closetQuery.data?.customItems ?? [], [closetQuery.data]);
  const wearStatsByRef = useMemo(() => {
    const map = new Map<string, WearStat>();
    for (const stat of wearStatsQuery.data ?? []) {
      map.set(`${stat.itemSource}:${stat.itemRefId}`, stat);
    }
    return map;
  }, [wearStatsQuery.data]);
  const addresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);

  function selectTab(tab: AccountTab, focus = false) {
    setActiveTab(tab);
    if (focus) {
      const index = TABS.findIndex((item) => item.id === tab);
      tabRefs.current[index]?.focus();
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const currentIndex = TABS.findIndex((item) => item.id === activeTab);
    const nextIndex =
      event.key === "ArrowRight"
        ? (currentIndex + 1) % TABS.length
        : (currentIndex - 1 + TABS.length) % TABS.length;
    selectTab(TABS[nextIndex].id, true);
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    if (fullName.trim().length < 2) {
      setProfileError("Vui lòng nhập họ và tên.");
      return;
    }
    try {
      await updateProfileMutation.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      });
      setProfileSaved(true);
    } catch (caught) {
      setProfileError(friendlyError(caught, "Không cập nhật được hồ sơ. Vui lòng thử lại."));
    }
  }

  async function handleAddressSubmit(body: UpsertAddressRequest) {
    setAddressSaveError(null);
    try {
      if (editingAddress) {
        await updateAddressMutation.mutateAsync({ addressId: editingAddress.id, body });
      } else {
        await createAddressMutation.mutateAsync(body);
      }
      setAddressDialogOpen(false);
      setEditingAddress(null);
    } catch (caught) {
      setAddressSaveError(
        friendlyError(caught, "Không lưu được địa chỉ. Vui lòng kiểm tra lại thông tin."),
      );
    }
  }

  async function handleDeleteAddress() {
    if (!addressToDelete) return;
    setDeleteError(null);
    try {
      await deleteAddressMutation.mutateAsync(addressToDelete.id);
      setAddressToDelete(null);
    } catch (caught) {
      setDeleteError(friendlyError(caught, "Không xóa được địa chỉ. Vui lòng thử lại."));
    }
  }

  async function handleAddClosetItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setClosetError(null);
    setClosetSaved(false);
    const name = closetName.trim();
    const category = closetCategory.trim();
    const imageUrl = closetImageUrl.trim();
    if (!name) {
      setClosetError("Vui lòng nhập tên món đồ.");
      return;
    }
    if (name.length > 160) {
      setClosetError("Tên món đồ tối đa 160 ký tự.");
      return;
    }
    if (!category) {
      setClosetError("Vui lòng chọn danh mục.");
      return;
    }
    if (closetColor.trim().length > 60) {
      setClosetError("Tên màu tối đa 60 ký tự.");
      return;
    }
    if (closetNotes.trim().length > 300) {
      setClosetError("Ghi chú tối đa 300 ký tự.");
      return;
    }
    if (imageUrl && (!HTTPS_URL_PATTERN.test(imageUrl) || imageUrl.length > 500)) {
      setClosetError("URL ảnh phải bắt đầu bằng https:// và tối đa 500 ký tự.");
      return;
    }
    try {
      await addClosetItemMutation.mutateAsync({
        name,
        category,
        colorName: closetColor.trim() || null,
        notes: closetNotes.trim() || null,
        imageUrl: imageUrl || null,
      });
      setClosetName("");
      setClosetCategory("");
      setClosetColor("");
      setClosetNotes("");
      setClosetImageUrl("");
      setClosetSaved(true);
    } catch (caught) {
      setClosetError(friendlyError(caught, "Không thêm được món đồ. Vui lòng thử lại."));
    }
  }

  async function handleRecordWear(itemId: number) {
    setClosetError(null);
    try {
      await recordWearMutation.mutateAsync({ itemSource: "CUSTOM", itemRefId: itemId });
    } catch (caught) {
      setClosetError(friendlyError(caught, "Không ghi nhận được lượt mặc. Vui lòng thử lại."));
    }
  }

  async function handleDeleteClosetItem(id: number) {
    setClosetError(null);
    try {
      await deleteClosetItemMutation.mutateAsync(id);
    } catch (caught) {
      setClosetError(friendlyError(caught, "Không xóa được món đồ. Vui lòng thử lại."));
    }
  }

  if (!initialized) {
    return (
      <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10" aria-busy="true" aria-label="Đang tải tài khoản">
        <Skeleton busy className="h-8 w-48" />
        <Skeleton busy className="mt-4 h-4 w-80 max-w-full" />
        <Skeleton busy className="mt-10 h-64 w-full" />
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="mx-auto w-full max-w-3xl px-6 py-20 text-center md:px-10 md:py-28">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Tài khoản
        </p>
        <h1 className="mt-4 font-display text-5xl text-[#1F1B1A] italic md:text-6xl">
          Chào mừng bạn đến SNIDEL
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-[#7A6658]">
          Đăng nhập để quản lý hồ sơ, sổ địa chỉ và theo dõi mọi đơn hàng của bộ sưu tập ASA &amp; RUKA.
        </p>
        {lockedMessage ? (
          <p role="alert" className="mx-auto mt-6 max-w-md border border-[#9F2D37]/30 bg-[#EBC8CF]/40 px-4 py-3 text-sm text-[#9F2D37]">
            {lockedMessage}
          </p>
        ) : null}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button type="button" variant="primary" onClick={openAuthModal} className="min-w-44">
            Đăng nhập
          </Button>
          <Link
            to="/lookup"
            className="text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            Tra cứu đơn khách vãng lai
          </Link>
        </div>
        <p className="mt-6 text-[13px] text-[#7A6658]">
          Chưa đăng nhập vẫn xem và mua sắm bình thường. Đăng nhập chỉ giúp bạn lưu địa chỉ và đơn hàng gọn hơn.
        </p>
      </section>
    );
  }

  const firstName = profile.fullName.trim().split(/\s+/)[0] || "bạn";
  const isSavingAddress = createAddressMutation.isPending || updateAddressMutation.isPending;

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12 md:px-10 md:py-16">
      <div className="flex flex-col gap-5 border-b border-[#D4C9BC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            Tài khoản
          </p>
          <h1 className="mt-2 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
            Xin chào, {firstName}
          </h1>
          <p className="mt-2 text-sm text-[#7A6658]">{profile.email}</p>
        </div>
        <Button type="button" variant="secondary" onClick={() => void signOutUser()}>
          Đăng xuất
        </Button>
      </div>

      {/* Mobile account navigation trigger + slide-in drawer */}
      <div className="mt-4 flex items-center justify-between border-y border-[#D4C9BC] py-3 md:hidden">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-[#1F1B1A] uppercase">
          {TABS.find((tab) => tab.id === activeTab)?.label ?? "Hồ sơ"}
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-expanded={mobileNavOpen}
          aria-label="Mở danh mục tài khoản"
          className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-[#D4C9BC] bg-white px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#1F1B1A] uppercase"
        >
          <Menu className="h-3.5 w-3.5" aria-hidden="true" />
          Danh mục
        </button>
      </div>

      <EditorialDialog
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        variant="sheet-right"
        label="Danh mục tài khoản"
        className="w-72 max-w-[82vw]"
      >
        <div className="flex h-full flex-col bg-[#FAF7F2]">
          <header className="flex items-center justify-between border-b border-[#D4C9BC] px-5 py-4">
            <h2 className="font-display text-xl text-[#1F1B1A] italic">Tài khoản</h2>
            <button
              type="button"
              aria-label="Đóng danh mục tài khoản"
              onClick={() => setMobileNavOpen(false)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xl text-[#1F1B1A] hover:bg-[#F3EDE4]"
            >
              ×
            </button>
          </header>
          <nav aria-label="Thông tin tài khoản trên di động" className="flex flex-col p-3">
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileNavOpen(false);
                  }}
                  className={`cursor-pointer rounded-sm px-4 py-3 text-left text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors ${
                    selected
                      ? "bg-[#1F1B1A] text-[#FAF7F2]"
                      : "text-[#7A6658] hover:bg-[#F3EDE4] hover:text-[#1F1B1A]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </EditorialDialog>

      <div className="md:mt-6 md:grid md:grid-cols-[220px_1fr] md:items-start md:gap-10">
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label="Thông tin tài khoản"
          onKeyDown={handleTabKeyDown}
          className="hidden md:sticky md:top-24 md:flex md:flex-col md:border-r md:border-[#D4C9BC]/80 md:pr-6"
        >
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`account-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`account-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer border-l-2 px-4 py-3 text-left text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                  selected
                    ? "border-[#1F1B1A] bg-[#F3EDE4]/70 text-[#1F1B1A]"
                    : "border-transparent text-[#7A6658] hover:bg-[#F3EDE4]/40 hover:text-[#1F1B1A]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="min-w-0">

      {activeTab === "profile" ? (
        <div
          role="tabpanel"
          id="account-panel-profile"
          aria-labelledby="account-tab-profile"
          className="py-8"
        >
          <form onSubmit={handleProfileSubmit} noValidate className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-[#1F1B1A]">{profile.email}</p>
              {firebaseUser?.emailVerified ? (
                <Badge label="Đã xác minh email" tone="mint" />
              ) : firebaseUser ? (
                <Badge label="Chưa xác minh email" tone="blush" />
              ) : null}
            </div>
            <p className="mt-2 text-[13px] text-[#7A6658]">
              Email dùng để đăng nhập và nhận thông báo đơn hàng, không thể thay đổi tại đây.
            </p>

            <div className="mt-6 flex flex-col gap-4">
              <Field label="Họ và tên" required>
                <Input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  disabled={updateProfileMutation.isPending}
                />
              </Field>
              <Field label="Số điện thoại">
                <Input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="09xx xxx xxx"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  disabled={updateProfileMutation.isPending}
                />
              </Field>
            </div>

            {profileError ? (
              <p role="alert" className="mt-4 text-sm text-[#9F2D37]">
                {profileError}
              </p>
            ) : null}
            {profileSaved ? (
              <p role="status" className="mt-4 text-sm text-[#2D6A4F]">
                Đã cập nhật hồ sơ của bạn.
              </p>
            ) : null}

            <Button type="submit" variant="primary" loading={updateProfileMutation.isPending} className="mt-6">
              Lưu hồ sơ
            </Button>
          </form>
        </div>
      ) : null}

      {activeTab === "addresses" ? (
        <div
          role="tabpanel"
          id="account-panel-addresses"
          aria-labelledby="account-tab-addresses"
          className="py-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-[#1F1B1A] italic">Sổ địa chỉ</h2>
              <p className="mt-1 text-sm text-[#7A6658]">Lưu địa chỉ giao hàng để đặt đơn nhanh hơn.</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditingAddress(null);
                setAddressSaveError(null);
                setAddressDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Thêm địa chỉ
            </Button>
          </div>

          {addressesQuery.isLoading ? (
            <div aria-busy="true" className="mt-6 grid gap-4 sm:grid-cols-2">
              <Skeleton busy className="h-36 w-full" />
              <Skeleton busy className="h-36 w-full" />
            </div>
          ) : addressesQuery.isError ? (
            <div role="alert" className="mt-6 flex flex-col items-start gap-3">
              <p className="text-sm text-[#9F2D37]">Không lấy được sổ địa chỉ. Vui lòng thử lại.</p>
              <Button type="button" variant="secondary" onClick={() => void addressesQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : addresses.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
                <MapPin className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
              </span>
              <p className="font-display text-xl text-[#1F1B1A]">Bạn chưa lưu địa chỉ nào</p>
              <p className="max-w-xs text-sm text-[#7A6658]">
                Thêm địa chỉ giao hàng đầu tiên để các lần đặt sau nhanh và nhẹ nhàng hơn.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  setEditingAddress(null);
                  setAddressSaveError(null);
                  setAddressDialogOpen(true);
                }}
              >
                Thêm địa chỉ
              </Button>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {addresses.map((address) => (
                <li key={address.id} className="flex flex-col gap-3 border border-[#D4C9BC]/80 bg-white px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#1F1B1A]">{address.recipientName}</p>
                    {address.isDefault ? <Badge label="Mặc định" tone="cream" /> : null}
                  </div>
                  <p className="text-[13px] text-[#7A6658]">{address.phone}</p>
                  <p className="text-sm leading-relaxed text-[#1F1B1A]">{formatAddressLine(address)}</p>
                  <div className="mt-auto flex gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddress(address);
                        setAddressSaveError(null);
                        setAddressDialogOpen(true);
                      }}
                      className="cursor-pointer text-[13px] font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setAddressToDelete(address);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-[#9F2D37] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F2D37]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Xóa
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {activeTab === "orders" ? (
        <div role="tabpanel" id="account-panel-orders" aria-labelledby="account-tab-orders" className="py-8">
          <h2 className="font-display text-2xl text-[#1F1B1A] italic">Đơn hàng của bạn</h2>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Lọc theo trạng thái đơn">
            {ORDER_FILTERS.map((filter) => (
              <Chip
                key={filter.label}
                label={filter.label}
                active={orderFilter === filter.value}
                onClick={() => setOrderFilter(filter.value)}
                aria-current={orderFilter === filter.value ? "true" : undefined}
              />
            ))}
          </div>

          {ordersQuery.isLoading ? (
            <div aria-busy="true" className="mt-6 flex flex-col gap-3">
              <Skeleton busy className="h-16 w-full" />
              <Skeleton busy className="h-16 w-full" />
              <Skeleton busy className="h-16 w-full" />
            </div>
          ) : ordersQuery.isError ? (
            <div role="alert" className="mt-6 flex flex-col items-start gap-3">
              <p className="text-sm text-[#9F2D37]">Không lấy được danh sách đơn hàng. Vui lòng thử lại.</p>
              <Button type="button" variant="secondary" onClick={() => void ordersQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
                <Package className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
              </span>
              <p className="font-display text-xl text-[#1F1B1A]">Bạn chưa có đơn hàng nào</p>
              <p className="max-w-xs text-sm text-[#7A6658]">
                Khi đặt mua bộ sưu tập mới, đơn hàng sẽ xuất hiện tại đây để bạn dễ theo dõi.
              </p>
              <Link
                to="/shop"
                className="mt-3 text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Khám phá bộ sưu tập →
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">Danh sách đơn hàng của bạn</caption>
                  <thead>
                    <tr className="border-b border-[#D4C9BC]">
                      <th scope="col" className="py-3 pr-4 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Mã đơn</th>
                      <th scope="col" className="py-3 pr-4 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Ngày đặt</th>
                      <th scope="col" className="py-3 pr-4 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Trạng thái</th>
                      <th scope="col" className="py-3 pr-4 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Số món</th>
                      <th scope="col" className="py-3 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Tổng tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const meta = getOrderStatusMeta(order.status);
                      return (
                        <tr key={order.orderCode} className="border-b border-[#D4C9BC]/70">
                          <th scope="row" className="py-4 pr-4 font-medium whitespace-nowrap text-[#1F1B1A]">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderCode(order.orderCode)}
                              className="cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                            >
                              {order.orderCode}
                            </button>
                          </th>
                          <td className="py-4 pr-4 whitespace-nowrap text-[#7A6658]">{formatDateTimeVN(order.createdAt)}</td>
                          <td className="py-4 pr-4">
                            <Badge label={meta.label} tone={meta.tone} />
                          </td>
                          <td className="py-4 pr-4 text-[#1F1B1A]">{order.itemCount}</td>
                          <td className="py-4 font-medium whitespace-nowrap text-[#1F1B1A]">{formatVnd(order.totalAmount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="mt-6 flex flex-col gap-3 md:hidden">
                {orders.map((order) => {
                  const meta = getOrderStatusMeta(order.status);
                  return (
                    <li key={order.orderCode} className="border border-[#D4C9BC]/80 bg-white px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#1F1B1A]">{order.orderCode}</p>
                          <p className="mt-1 text-[13px] text-[#7A6658]">{formatDateTimeVN(order.createdAt)}</p>
                        </div>
                        <Badge label={meta.label} tone={meta.tone} />
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[13px] text-[#7A6658]">
                        <span>{order.itemCount} món</span>
                        <span className="text-sm font-medium text-[#1F1B1A]">{formatVnd(order.totalAmount)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderCode(order.orderCode)}
                        className="mt-3 cursor-pointer text-[13px] font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                      >
                        Xem chi tiết →
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      ) : null}

      {activeTab === "wishlist" ? (
        <div role="tabpanel" id="account-panel-wishlist" aria-labelledby="account-tab-wishlist" className="py-8">
          <h2 className="font-display text-2xl text-[#1F1B1A] italic">Yêu thích</h2>
          {wishlist.isLoading ? (
            <div aria-busy="true" className="mt-6 grid gap-4 sm:grid-cols-2">
              <Skeleton busy className="h-28 w-full" />
              <Skeleton busy className="h-28 w-full" />
            </div>
          ) : wishlist.isError ? (
            <div role="alert" className="mt-6 flex flex-col items-start gap-3">
              <p className="text-sm text-[#9F2D37]">Không lấy được danh sách yêu thích. Vui lòng thử lại.</p>
              <Button type="button" variant="secondary" onClick={() => void wishlist.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : wishlist.items.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
                <Heart className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
              </span>
              <p className="font-display text-xl text-[#1F1B1A]">Bạn chưa lưu sản phẩm yêu thích nào.</p>
              <Link
                to="/shop"
                className="mt-3 text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Khám phá bộ sưu tập →
              </Link>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {wishlist.items.map((item) => (
                <li key={item.productId} className="flex gap-4 border border-[#D4C9BC]/80 bg-white p-4">
                  <Link
                    to={`/products/${item.slug}`}
                    className="block h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-[#F3EDE4]"
                  >
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      to={`/products/${item.slug}`}
                      className="line-clamp-2 text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm font-semibold text-[#1F1B1A] tabular-nums">
                      {formatVnd(item.basePrice)}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void wishlist.toggleWishlist({
                          id: item.productId,
                          slug: item.slug,
                          name: item.name,
                          basePrice: item.basePrice,
                          primaryImageUrl: item.primaryImageUrl ?? null,
                          editionCode: item.editionCode ?? null,
                        })
                      }
                      className="mt-auto inline-flex cursor-pointer items-center gap-1 self-start pt-2 text-[13px] font-medium text-[#9F2D37] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F2D37]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Xóa
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {activeTab === "closet" ? (
        <div role="tabpanel" id="account-panel-closet" aria-labelledby="account-tab-closet" className="py-8">
          <h2 className="font-display text-2xl text-[#1F1B1A] italic">Tủ đồ của bạn</h2>
          <p className="mt-1 text-sm text-[#7A6658]">
            Những món đã mua cùng các món bạn tự thêm sẽ được dùng để gợi ý phối đồ trên trang sản phẩm.
          </p>

          {closetQuery.isLoading ? (
            <div aria-busy="true" className="mt-6 grid gap-4 sm:grid-cols-2">
              <Skeleton busy className="h-28 w-full" />
              <Skeleton busy className="h-28 w-full" />
              <Skeleton busy className="h-28 w-full" />
              <Skeleton busy className="h-28 w-full" />
            </div>
          ) : closetQuery.isError ? (
            <div role="alert" className="mt-6 flex flex-col items-start gap-3">
              <p className="text-sm text-[#9F2D37]">Không lấy được tủ đồ. Vui lòng thử lại.</p>
              <Button type="button" variant="secondary" onClick={() => void closetQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : (
            <>
              <section className="mt-8" aria-labelledby="closet-purchased-title">
                <h3 id="closet-purchased-title" className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                  Món đã mua (Đơn hoàn tất)
                </h3>
                {purchasedItems.length === 0 ? (
                  <div className="mt-4 flex flex-col items-center gap-2 border border-dashed border-[#D4C9BC] px-6 py-10 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
                      <Package className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
                    </span>
                    <p className="font-display text-xl text-[#1F1B1A]">Chưa có món nào từ đơn hoàn tất</p>
                    <p className="max-w-xs text-sm text-[#7A6658]">
                      Khi đơn hàng của bạn hoàn tất, các món đã mua sẽ tự động xuất hiện trong tủ đồ.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {purchasedItems.map((item) => (
                      <li key={`${item.productId}-${item.orderCode}`} className="flex gap-4 border border-[#D4C9BC]/80 bg-white p-4">
                        <Link
                          to={`/products/${item.productSlug}`}
                          className="block h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-[#F3EDE4]"
                        >
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge label="Đã mua" tone="mint" />
                            {item.size ? (
                              <span className="text-[12px] text-[#7A6658]">Size {item.size}</span>
                            ) : null}
                          </div>
                          <Link
                            to={`/products/${item.productSlug}`}
                            className="mt-1 line-clamp-2 text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                          >
                            {item.productName}
                          </Link>
                          <p className="mt-1 text-[12px] text-[#7A6658]">
                            {[item.color, formatClosetDate(item.purchasedAt)].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="mt-10" aria-labelledby="closet-custom-title">
                <h3 id="closet-custom-title" className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                  Tủ đồ tự thêm
                </h3>

                <form onSubmit={(event) => void handleAddClosetItem(event)} noValidate className="mt-4 border border-[#D4C9BC]/80 bg-[#FAF7F2] p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Tên món đồ" required>
                      <Input
                        type="text"
                        value={closetName}
                        onChange={(event) => setClosetName(event.target.value)}
                        maxLength={160}
                        disabled={addClosetItemMutation.isPending}
                        placeholder="VD: Áo cardigan len màu kem"
                      />
                    </Field>
                    <Field label="Danh mục" required>
                      <select
                        value={closetCategory}
                        onChange={(event) => setClosetCategory(event.target.value)}
                        disabled={addClosetItemMutation.isPending}
                        className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3 py-2 text-sm text-[#1F1B1A] focus:border-[#1F1B1A] focus:outline-none"
                      >
                        <option value="">Chọn danh mục</option>
                        {CLOSET_CATEGORY_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Màu sắc">
                      <Input
                        type="text"
                        value={closetColor}
                        onChange={(event) => setClosetColor(event.target.value)}
                        maxLength={60}
                        disabled={addClosetItemMutation.isPending}
                        placeholder="VD: Kem, Đen, Hồng pastel"
                      />
                    </Field>
                    <Field label="URL ảnh (https://)">
                      <Input
                        type="url"
                        value={closetImageUrl}
                        onChange={(event) => setClosetImageUrl(event.target.value)}
                        maxLength={500}
                        disabled={addClosetItemMutation.isPending}
                        placeholder="https://..."
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Ghi chú">
                        <Input
                          type="text"
                          value={closetNotes}
                          onChange={(event) => setClosetNotes(event.target.value)}
                          maxLength={300}
                          disabled={addClosetItemMutation.isPending}
                          placeholder="Chất liệu, phong cách, dịp mặc…"
                        />
                      </Field>
                    </div>
                  </div>

                  {closetError ? (
                    <p role="alert" className="mt-4 text-sm text-[#9F2D37]">
                      {closetError}
                    </p>
                  ) : null}
                  {closetSaved ? (
                    <p role="status" className="mt-4 text-sm text-[#2D6A4F]">
                      Đã thêm món đồ vào tủ của bạn.
                    </p>
                  ) : null}

                  <Button type="submit" variant="primary" loading={addClosetItemMutation.isPending} className="mt-5">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Thêm vào tủ đồ
                  </Button>
                </form>

                {customItems.length === 0 ? (
                  <div className="mt-4 flex flex-col items-center gap-2 border border-dashed border-[#D4C9BC] px-6 py-10 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
                      <Shirt className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
                    </span>
                    <p className="font-display text-xl text-[#1F1B1A]">Tủ đồ tự thêm đang trống</p>
                    <p className="max-w-xs text-sm text-[#7A6658]">
                      Thêm những món bạn đang có để nhận gợi ý phối đồ trên trang sản phẩm.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {customItems.map((item) => (
                      <li key={item.id} className="flex gap-4 border border-[#D4C9BC]/80 bg-white p-4">
                        {item.imageUrl ? (
                          <div className="h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-[#F3EDE4]">
                            <img src={item.imageUrl} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
                          </div>
                        ) : null}
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge label="Tủ cá nhân" tone="blush" />
                            <span className="text-[12px] text-[#7A6658]">{item.category}</span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#1F1B1A]">{item.name}</p>
                          {item.colorName ? (
                            <p className="mt-1 text-[12px] text-[#7A6658]">{item.colorName}</p>
                          ) : null}
                          {item.notes ? (
                            <p className="mt-1 text-[13px] leading-relaxed text-[#7A6658]">{item.notes}</p>
                          ) : null}
                          {(() => {
                            const stat = wearStatsByRef.get(`CUSTOM:${item.id}`);
                            const isRecording =
                              recordWearMutation.isPending &&
                              recordWearMutation.variables?.itemRefId === item.id;
                            return (
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#7A6658]">
                                {wearStatsQuery.isSuccess ? (
                                  <>
                                    <span className="tabular-nums">
                                      Đã mặc {stat?.wearCount ?? 0} lần
                                    </span>
                                    {(stat?.costPerWear ?? 0) > 0 ? (
                                      <span className="tabular-nums">
                                        {formatVnd(stat!.costPerWear)}/lần
                                      </span>
                                    ) : null}
                                  </>
                                ) : wearStatsQuery.isError ? (
                                  <button
                                    type="button"
                                    onClick={() => void wearStatsQuery.refetch()}
                                    className="cursor-pointer underline underline-offset-4 hover:text-[#1F1B1A]"
                                  >
                                    Không tải được lượt mặc · Thử lại
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => void handleRecordWear(item.id)}
                                  disabled={isRecording}
                                  aria-label={`Ghi nhận mặc hôm nay cho ${item.name}`}
                                  className="inline-flex min-h-8 cursor-pointer items-center rounded-full border border-[#D4C9BC] bg-[#FAF7F2] px-3 text-[12px] font-semibold text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isRecording ? "Đang lưu…" : "Mặc hôm nay"}
                                </button>
                              </div>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => void handleDeleteClosetItem(item.id)}
                            disabled={deleteClosetItemMutation.isPending}
                            className="mt-auto inline-flex cursor-pointer items-center gap-1 self-start pt-2 text-[13px] font-medium text-[#9F2D37] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F2D37] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Xóa
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <ClosetCalendarSection enabled={Boolean(profile)} />
            </>
          )}
        </div>
      ) : null}

      <AddressFormDialog
        open={addressDialogOpen}
        onClose={() => {
          if (isSavingAddress) return;
          setAddressDialogOpen(false);
          setEditingAddress(null);
          setAddressSaveError(null);
        }}
        initialAddress={editingAddress}
        saving={isSavingAddress}
        errorMessage={addressSaveError}
        onSubmit={(body) => void handleAddressSubmit(body)}
      />

      <EditorialDialog
        open={Boolean(addressToDelete)}
        onClose={() => {
          if (deleteAddressMutation.isPending) return;
          setAddressToDelete(null);
          setDeleteError(null);
        }}
        variant="modal-center"
        label="Xóa địa chỉ"
      >
        {addressToDelete ? (
          <div className="p-6 sm:p-8">
            <h3 className="font-display text-3xl text-[#1F1B1A] italic">Xóa địa chỉ này?</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#7A6658]">
              {addressToDelete.recipientName} · {formatAddressLine(addressToDelete)}
            </p>
            <p className="mt-2 text-sm text-[#7A6658]">Hành động này không thể hoàn tác.</p>
            {deleteError ? (
              <p role="alert" className="mt-4 text-sm text-[#9F2D37]">
                {deleteError}
              </p>
            ) : null}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setAddressToDelete(null);
                  setDeleteError(null);
                }}
                disabled={deleteAddressMutation.isPending}
              >
                Giữ lại
              </Button>
              <Button type="button" variant="primary" loading={deleteAddressMutation.isPending} onClick={handleDeleteAddress}>
                Xóa địa chỉ
              </Button>
            </div>
          </div>
        ) : null}
      </EditorialDialog>

      {activeTab === "loyalty" ? (
        <div
          role="tabpanel"
          id="account-panel-loyalty"
          aria-labelledby="account-tab-loyalty"
          className="py-8"
        >
          <LoyaltyClubSection />
        </div>
      ) : null}
        </div>
      </div>

      <OrderDetailSheet orderCode={selectedOrderCode} onClose={() => setSelectedOrderCode(null)} />
    </section>
  );
}
