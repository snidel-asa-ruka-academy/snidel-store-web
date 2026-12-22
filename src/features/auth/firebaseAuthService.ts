import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { syncGuestCartToServer } from "@/features/cart";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { queryClient } from "@/lib/queryClient";
import { storage } from "@/lib/storage";
import { isApiError } from "@/types/problemDetail";
import type { AuthSyncRequest, UserProfile } from "@/types/api";
import { authApi } from "./authApi";
import { useAuthStore, type AuthFirebaseUserSnapshot } from "./authStore";

let inFlightSync: { uid: string; promise: Promise<UserProfile> } | null = null;
const EMAIL_CONFLICT_MESSAGE = "Email này đã được gắn với một tài khoản khác trên hệ thống (ví dụ tài khoản Admin/Staff hoặc phương thức đăng nhập khác). Vui lòng dùng email khách hàng khác hoặc liên hệ hỗ trợ.";
let failedSyncUid: { uid: string; at: number; message: string } | null = null;

export function toFirebaseSnapshot(user: User): AuthFirebaseUserSnapshot {
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    displayName: user.displayName,
  };
}

function getFirebaseErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

export function mapFirebaseAuthError(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === "EMAIL_CONFLICT" || error.status === 409) {
      return error.detail && error.detail.trim().length > 0 && error.detail !== error.title
        ? error.detail
        : EMAIL_CONFLICT_MESSAGE;
    }
    return error.detail;
  }

  const code = getFirebaseErrorCode(error);
  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email hoặc mật khẩu không chính xác.";
    case "auth/email-already-in-use":
      return "Email này đã được đăng ký tài khoản.";
    case "auth/weak-password":
      return "Mật khẩu cần tối thiểu 6 ký tự.";
    case "auth/invalid-email":
      return "Địa chỉ email không đúng định dạng.";
    case "auth/too-many-requests":
      return "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Bạn đã đóng cửa sổ đăng nhập Google.";
    case "auth/popup-blocked":
      return "Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup hoặc thử lại.";
    case "auth/network-request-failed":
      return "Lỗi kết nối mạng đến Firebase. Vui lòng kiểm tra kết nối internet.";
    default:
      if (error instanceof Error && error.message.trim().length > 0) {
        return error.message;
      }
      return "Không thể hoàn tất xác thực. Vui lòng thử lại.";
  }
}

function requireConfiguredAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Chưa cấu hình VITE_FIREBASE_API_KEY trong store-web/.env.local. Vui lòng bổ sung khóa Firebase để đăng nhập thật.",
    );
  }
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Không thể khởi tạo Firebase Auth.");
  }
  return auth;
}

export async function syncFirebaseUserWithBackend(
  user: User,
  payload?: AuthSyncRequest,
): Promise<UserProfile> {
  const store = useAuthStore.getState();
  store.setFirebaseUser(toFirebaseSnapshot(user));
  store.setLockedMessage(null);

  if (failedSyncUid?.uid === user.uid && Date.now() - failedSyncUid.at < 30_000) {
    throw new Error(failedSyncUid.message);
  }

  if (inFlightSync && inFlightSync.uid === user.uid) {
    return inFlightSync.promise;
  }

  store.setSyncing(true);
  const promise = authApi
    .syncAuth(payload)
    .then((profile) => {
      const nextStore = useAuthStore.getState();
      nextStore.setProfile(profile);
      nextStore.setSyncing(false);
      void syncGuestCartToServer();
      return profile;
    })
    .catch((err) => {
      useAuthStore.getState().setSyncing(false);
      if (isApiError(err) && (err.code === "EMAIL_CONFLICT" || err.status === 409)) {
        const message = mapFirebaseAuthError(err);
        failedSyncUid = { uid: user.uid, at: Date.now(), message };
        const auth = getFirebaseAuth();
        if (auth) void firebaseSignOut(auth).catch(() => undefined);
        useAuthStore.getState().clearSession();
        useAuthStore.getState().setInitialized(true);
        throw new Error(message);
      }
      throw err;
    })
    .finally(() => {
      if (inFlightSync?.uid === user.uid) {
        inFlightSync = null;
      }
    });

  inFlightSync = { uid: user.uid, promise };
  return promise;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<UserProfile> {
  const auth = requireConfiguredAuth();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return syncFirebaseUserWithBackend(credential.user);
}

export async function registerWithEmail(
  fullName: string,
  email: string,
  password: string,
): Promise<UserProfile> {
  const auth = requireConfiguredAuth();
  const trimmedName = fullName.trim();
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);

  if (trimmedName.length > 0) {
    try {
      await updateProfile(credential.user, { displayName: trimmedName });
    } catch {
      // Bỏ qua nếu cập nhật displayName trên Firebase thất bại; BE vẫn lưu fullName qua /auth/sync.
    }
  }

  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Không chặn luồng đăng ký nếu gửi email xác thực gặp giới hạn tạm thời.
  }

  return syncFirebaseUserWithBackend(credential.user, {
    fullName: trimmedName || undefined,
  });
}

export async function signInWithGoogle(): Promise<UserProfile> {
  const auth = requireConfiguredAuth();
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  return syncFirebaseUserWithBackend(credential.user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const auth = requireConfiguredAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  const auth = requireConfiguredAuth();
  if (!auth.currentUser) {
    throw new Error("Vui lòng đăng nhập trước khi gửi lại email xác thực.");
  }
  await sendEmailVerification(auth.currentUser);
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth) {
    try {
      await firebaseSignOut(auth);
    } catch {
      // Tiếp tục dọn session local ngay cả khi signOut Firebase gặp lỗi mạng.
    }
  }
  storage.clearTokens();
  queryClient.clear();
  const store = useAuthStore.getState();
  store.clearSession();
  store.setInitialized(true);
}
