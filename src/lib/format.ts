const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const dateTimeVnFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateVnFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Formats a numeric amount in Vietnamese Dong (vi-VN). */
export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) {
    return vndFormatter.format(0);
  }
  return vndFormatter.format(amount);
}

/** Converts a UTC ISO timestamp to Asia/Ho_Chi_Minh date-time string. */
export function formatDateTimeVN(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return dateTimeVnFormatter.format(date);
}

/** Converts a UTC ISO timestamp to Asia/Ho_Chi_Minh date string. */
export function formatDateVN(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return dateVnFormatter.format(date);
}
