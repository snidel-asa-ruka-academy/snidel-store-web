import { AlertCircle, Loader2, PackageOpen } from "lucide-react";
import { Button } from "./Button";

export type StateViewKind = "loading" | "error" | "empty";

export interface StateViewProps {
  kind: StateViewKind;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const DEFAULT_TITLES: Record<StateViewKind, string> = {
  loading: "Đang tải dữ liệu",
  error: "Không lấy được dữ liệu",
  empty: "Chưa có dữ liệu",
};

const DEFAULT_MESSAGES: Record<StateViewKind, string> = {
  loading: "Vui lòng đợi trong giây lát…",
  error: "Đã xảy ra sự cố khi kết nối máy chủ. Bạn có thể thử lại.",
  empty: "Hiện chưa có mục nào để hiển thị.",
};

export function StateView({
  kind,
  title,
  message,
  actionLabel,
  onAction,
  className = "",
}: StateViewProps) {
  const resolvedTitle = title ?? DEFAULT_TITLES[kind];
  const resolvedMessage = message ?? DEFAULT_MESSAGES[kind];

  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      aria-busy={kind === "loading" || undefined}
      className={`flex flex-col items-center justify-center gap-2 rounded-sm border border-[#D4C9BC]/70 bg-[#FAF7F2] px-6 py-12 text-center ${className}`}
    >
      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
        {kind === "loading" ? (
          <Loader2 className="h-5 w-5 animate-spin text-[#1F1B1A]" aria-hidden="true" />
        ) : kind === "error" ? (
          <AlertCircle className="h-5 w-5 text-[#9F2D37]" aria-hidden="true" />
        ) : (
          <PackageOpen className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
        )}
      </div>
      <p className="font-display text-xl text-[#1F1B1A]">{resolvedTitle}</p>
      <p className="max-w-xs text-sm text-[#7A6658]">{resolvedMessage}</p>
      {onAction ? (
        <div className="mt-3">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel ?? (kind === "error" ? "Thử lại" : "Làm mới")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
