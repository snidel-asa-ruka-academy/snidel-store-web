import type { BadgeTone } from "@/components/ui";
import type { ReturnRequestStatus, ReturnRequestType } from "./types";

export function getReturnStatusMeta(status: ReturnRequestStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ xử lý", tone: "blush" };
    case "APPROVED":
      return { label: "Đã duyệt", tone: "lavender" };
    case "REJECTED":
      return { label: "Từ chối", tone: "cream" };
    case "COMPLETED":
      return { label: "Hoàn tất", tone: "mint" };
  }
}

export function getReturnTypeLabel(type: ReturnRequestType): string {
  switch (type) {
    case "EXCHANGE_SIZE":
      return "Đổi size";
    case "RETURN_REFUND":
      return "Trả hàng hoàn tiền";
    case "DEFECT_REPORT":
      return "Báo lỗi sản phẩm";
  }
}
