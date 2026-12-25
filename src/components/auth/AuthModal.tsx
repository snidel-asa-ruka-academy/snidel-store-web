"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  mapFirebaseAuthError,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  useAuthModalStore,
  useAuthStore,
} from "@/features/auth";
import { Badge, Button, EditorialDialog, Field, Input } from "@/components/ui";

type AuthMode = "signin" | "signup";

export function AuthModal() {
  const isOpen = useAuthModalStore((s) => s.isOpen);
  const close = useAuthModalStore((s) => s.close);
  const lockedMessage = useAuthStore((s) => s.lockedMessage);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const profile = useAuthStore((s) => s.profile);

  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  const firebaseConfigured = isFirebaseConfigured();
  const needsVerification = Boolean(
    firebaseUser && profile && !firebaseUser.emailVerified,
  );

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setFormSuccess(null);
    setFieldErrors({});
  }, [isOpen, mode]);

  useEffect(() => {
    if (profile) close();
  }, [profile, close]);

  function validate(): boolean {
    const next: { fullName?: string; email?: string; password?: string } = {};
    const cleanEmail = email.trim();

    if (mode === "signup" && fullName.trim().length < 2) {
      next.fullName = "Vui lòng nhập họ và tên.";
    }
    if (!cleanEmail) {
      next.email = "Vui lòng nhập email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      next.email = "Địa chỉ email không đúng định dạng.";
    }
    if (!password) {
      next.password = "Vui lòng nhập mật khẩu.";
    } else if (mode === "signup" && password.length < 6) {
      next.password = "Mật khẩu cần tối thiểu 6 ký tự.";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseConfigured || submitting || googleBusy) return;

    setFormError(null);
    setFormSuccess(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const cleanEmail = email.trim();
      if (mode === "signup") {
        await registerWithEmail(fullName, cleanEmail, password);
        setFormSuccess(
          "Tài khoản đã được tạo. Vui lòng kiểm tra hộp thư để xác minh email, sau đó bạn có thể đăng nhập.",
        );
        useAuthModalStore.getState().close();
      } else {
        await signInWithEmail(cleanEmail, password);
        close();
      }
    } catch (caught) {
      setFormError(mapFirebaseAuthError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    if (!firebaseConfigured || submitting || googleBusy) return;
    setFormError(null);
    setFormSuccess(null);
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
      close();
    } catch (caught) {
      setFormError(mapFirebaseAuthError(caught));
    } finally {
      setGoogleBusy(false);
    }
  }

  async function handlePasswordReset() {
    if (!firebaseConfigured || resetBusy) return;
    setFormError(null);
    setFormSuccess(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFieldErrors((current) => ({
        ...current,
        email: "Vui lòng nhập email trước, rồi chọn quên mật khẩu.",
      }));
      return;
    }
    setResetBusy(true);
    try {
      await sendPasswordReset(cleanEmail);
      setFormSuccess("Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi đến hộp thư của bạn.");
    } catch (caught) {
      setFormError(mapFirebaseAuthError(caught));
    } finally {
      setResetBusy(false);
    }
  }

  async function handleResendVerification() {
    if (!firebaseConfigured || resendBusy) return;
    setFormError(null);
    setFormSuccess(null);
    setResendBusy(true);
    try {
      await resendVerificationEmail();
      setFormSuccess("Email xác minh đã được gửi lại. Vui lòng kiểm tra hộp thư.");
    } catch (caught) {
      setFormError(mapFirebaseAuthError(caught));
    } finally {
      setResendBusy(false);
    }
  }

  const busy = submitting || googleBusy;

  return (
    <EditorialDialog open={isOpen} onClose={close} variant="modal-center" label="Đăng nhập hoặc đăng ký">
      <div className="max-h-[92dvh] overflow-y-auto p-6 sm:p-8" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          SNIDEL × ASA &amp; RUKA
        </p>
        <h2 id="auth-modal-title" className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
          {mode === "signin" ? "Chào mừng trở lại" : "Tạo tài khoản"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
          {mode === "signup" ? "Tạo tài khoản để lưu địa chỉ và theo dõi đơn hàng của bạn." : "Đăng nhập để lưu địa chỉ và theo dõi đơn hàng của bạn."}
        </p>

        {!firebaseConfigured ? (
          <div role="status" className="mt-6 border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-3 text-sm leading-relaxed text-[#1F1B1A]">
            Đăng nhập đang tạm chưa sẵn sàng vì hệ thống xác thực chưa được cấu hình trên môi trường này.
            Bạn vẫn có thể mua sắm và tra cứu đơn khách vãng lai.
          </div>
        ) : null}

        {lockedMessage ? (
          <div role="alert" className="mt-4 border border-[#9F2D37]/40 bg-[#EBC8CF]/40 px-4 py-3 text-sm text-[#9F2D37]">
            {lockedMessage}
          </div>
        ) : null}

        <div role="tablist" aria-label="Chọn cách đăng nhập" className="mt-6 flex border-b border-[#D4C9BC]">
          <button
            type="button"
            role="tab"
            id="auth-tab-signin"
            aria-selected={mode === "signin"}
            aria-controls="auth-panel-form"
            onClick={() => setMode("signin")}
            className={`-mb-px flex-1 cursor-pointer border-b-2 px-2 py-3 text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
              mode === "signin"
                ? "border-[#7A6658] text-[#1F1B1A]"
                : "border-transparent text-[#7A6658] hover:text-[#1F1B1A]"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            id="auth-tab-signup"
            aria-selected={mode === "signup"}
            aria-controls="auth-panel-form"
            onClick={() => setMode("signup")}
            className={`-mb-px flex-1 cursor-pointer border-b-2 px-2 py-3 text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
              mode === "signup"
                ? "border-[#7A6658] text-[#1F1B1A]"
                : "border-transparent text-[#7A6658] hover:text-[#1F1B1A]"
            }`}
          >
            Đăng ký
          </button>
        </div>

        <div id="auth-panel-form" role="tabpanel" aria-labelledby={mode === "signin" ? "auth-tab-signin" : "auth-tab-signup"}>
          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            {mode === "signup" ? (
              <Field label="Họ và tên" required error={fieldErrors.fullName}>
                <Input
                  type="text"
                  autoComplete="name"
                  placeholder="Nguyễn An"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  disabled={!firebaseConfigured || busy}
                />
              </Field>
            ) : null}

            <Field label="Email" required error={fieldErrors.email}>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="ban@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={!firebaseConfigured || busy}
              />
            </Field>

            <Field label="Mật khẩu" required error={fieldErrors.password} hint={mode === "signup" ? "Tối thiểu 6 ký tự." : undefined}>
              <Input
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={!firebaseConfigured || busy}
              />
            </Field>

            {formError ? (
              <p className="text-sm leading-relaxed text-[#9F2D37]">
                {formError}
              </p>
            ) : null}
            {formSuccess ? (
              <p role="status" className="text-sm leading-relaxed text-[#2D6A4F]">
                {formSuccess}
              </p>
            ) : null}

            {mode === "signin" ? (
              <div className="text-right">
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={!firebaseConfigured || resetBusy || busy}
                  className="cursor-pointer text-[13px] text-[#7A6658] underline-offset-4 hover:text-[#1F1B1A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:opacity-50"
                >
                  {resetBusy ? "Đang gửi liên kết…" : "Quên mật khẩu?"}
                </button>
              </div>
            ) : null}

            <Button type="submit" variant="primary" fullWidth loading={submitting} disabled={!firebaseConfigured || googleBusy}>
              {mode === "signin" ? "Đăng nhập" : "Tạo tài khoản"}
            </Button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[#D4C9BC]" />
              <span className="text-[11px] tracking-[0.18em] text-[#7A6658] uppercase">hoặc</span>
              <span className="h-px flex-1 bg-[#D4C9BC]" />
            </div>

            <Button
              type="button"
              variant="secondary"
              fullWidth
              loading={googleBusy}
              disabled={!firebaseConfigured || submitting}
              onClick={handleGoogle}
            >
              Tiếp tục với Google
            </Button>

            <p className="text-center text-[13px] leading-relaxed text-[#7A6658]">
              {mode === "signin" ? (
                <>
                  Chưa có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="cursor-pointer font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    Đăng ký ngay
                  </button>
                </>
              ) : (
                <>
                  Đã có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="cursor-pointer font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    Đăng nhập
                  </button>
                </>
              )}
            </p>
          </form>

          {needsVerification && firebaseUser ? (
            <div className="mt-5 flex flex-col gap-3 border border-[#D4C9BC] bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[#1F1B1A]">Email {firebaseUser.email ?? profile?.email}</span>
                <Badge label="Chưa xác minh" tone="blush" />
              </div>
              <p className="text-[13px] leading-relaxed text-[#7A6658]">
                Hãy xác minh email để bảo vệ tài khoản và nhận thông báo đơn hàng.
              </p>
              <Button type="button" variant="secondary" loading={resendBusy} onClick={handleResendVerification}>
                Gửi lại email xác minh
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </EditorialDialog>
  );
}
