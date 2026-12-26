"use client";

import { useState, type FormEvent } from "react";
import { Button, EditorialDialog, Field, Input } from "@/components/ui";
import type { Address, UpsertAddressRequest } from "@/types/api";

export interface AddressFormDialogProps {
  open: boolean;
  onClose: () => void;
  initialAddress?: Address | null;
  saving: boolean;
  errorMessage?: string | null;
  onSubmit: (body: UpsertAddressRequest) => void;
}

export function AddressFormDialog({
  open,
  onClose,
  initialAddress,
  saving,
  errorMessage,
  onSubmit,
}: AddressFormDialogProps) {
  const [recipientName, setRecipientName] = useState(initialAddress?.recipientName ?? "");
  const [phone, setPhone] = useState(initialAddress?.phone ?? "");
  const [province, setProvince] = useState(initialAddress?.province ?? "");
  const [district, setDistrict] = useState(initialAddress?.district ?? "");
  const [ward, setWard] = useState(initialAddress?.ward ?? "");
  const [streetLine, setStreetLine] = useState(initialAddress?.streetLine ?? "");
  const [isDefault, setIsDefault] = useState(Boolean(initialAddress?.isDefault));
  const [errors, setErrors] = useState<{
    recipientName?: string;
    phone?: string;
    province?: string;
    ward?: string;
    streetLine?: string;
  }>({});
  const [openKey, setOpenKey] = useState(open);

  if (open && !openKey) {
    setRecipientName(initialAddress?.recipientName ?? "");
    setPhone(initialAddress?.phone ?? "");
    setProvince(initialAddress?.province ?? "");
    setDistrict(initialAddress?.district ?? "");
    setWard(initialAddress?.ward ?? "");
    setStreetLine(initialAddress?.streetLine ?? "");
    setIsDefault(Boolean(initialAddress?.isDefault));
    setErrors({});
    setOpenKey(true);
  }
  if (!open && openKey) {
    setOpenKey(false);
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (recipientName.trim().length < 2) next.recipientName = "Vui lòng nhập tên người nhận.";
    if (!phone.trim()) next.phone = "Vui lòng nhập số điện thoại.";
    else if (!/^[+\d][\d\s().-]{7,}$/.test(phone.trim())) next.phone = "Số điện thoại chưa đúng định dạng.";
    if (!province.trim()) next.province = "Vui lòng nhập tỉnh / thành phố.";
    if (!ward.trim()) next.ward = "Vui lòng nhập phường / xã.";
    if (!streetLine.trim()) next.streetLine = "Vui lòng nhập số nhà và tên đường.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSubmit({
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      province: province.trim(),
      district: district.trim() || null,
      ward: ward.trim(),
      streetLine: streetLine.trim(),
      isDefault,
    });
  };

  return (
    <EditorialDialog
      open={open}
      onClose={onClose}
      variant="modal-center"
      label={initialAddress ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ mới"}
    >
      <form onSubmit={handleSubmit} noValidate className="max-h-[92dvh] overflow-y-auto p-6 sm:p-8">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Sổ địa chỉ
        </p>
        <h3 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
          {initialAddress ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ mới"}
        </h3>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Tên người nhận" required error={errors.recipientName}>
            <Input
              type="text"
              autoComplete="name"
              value={recipientName}
              onChange={(event) => setRecipientName(event.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Số điện thoại" required error={errors.phone}>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Tỉnh / Thành phố" required error={errors.province}>
            <Input
              type="text"
              autoComplete="address-level1"
              value={province}
              onChange={(event) => setProvince(event.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Quận / Huyện (nếu có)">
            <Input
              type="text"
              autoComplete="address-level2"
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Phường / Xã" required error={errors.ward}>
            <Input
              type="text"
              autoComplete="address-level3"
              value={ward}
              onChange={(event) => setWard(event.target.value)}
              disabled={saving}
            />
          </Field>
          <Field label="Số nhà, tên đường" required error={errors.streetLine}>
            <Input
              type="text"
              autoComplete="street-address"
              value={streetLine}
              onChange={(event) => setStreetLine(event.target.value)}
              disabled={saving}
            />
          </Field>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-[#1F1B1A]">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
            disabled={saving}
            className="h-4 w-4 accent-[#1F1B1A]"
          />
          Đặt làm địa chỉ mặc định
        </label>

        {errorMessage ? (
          <p role="alert" className="mt-4 text-sm leading-relaxed text-[#9F2D37]">
            {errorMessage}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialAddress ? "Lưu thay đổi" : "Thêm địa chỉ"}
          </Button>
        </div>
      </form>
    </EditorialDialog>
  );
}
