import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "./Button";

export interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleRetry = () => {
    this.props.onReset?.();
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main
        role="alert"
        className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-6 py-20 text-center"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F3EDE4]">
          <AlertCircle className="h-5 w-5 text-[#9F2D37]" aria-hidden="true" />
        </div>
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          SNIDEL × ASA &amp; RUKA
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
          Đã có sự cố ngoài ý muốn
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#7A6658]">
          Trang này gặp lỗi khi hiển thị. Bạn vui lòng thử lại hoặc quay về trang chủ để tiếp tục khám phá bộ sưu tập.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" onClick={this.handleRetry}>
            Thử lại
          </Button>
          <a
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
          >
            Về trang chủ
          </a>
        </div>
      </main>
    );
  }
}
