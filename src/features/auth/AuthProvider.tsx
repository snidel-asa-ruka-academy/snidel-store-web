"use client";

import React, { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { setApiClientHandlers } from "@/lib/apiClient";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { useAuthStore } from "./authStore";
import {
  signOutUser,
  syncFirebaseUserWithBackend,
  toFirebaseSnapshot,
} from "./firebaseAuthService";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const unregisterHandlers = setApiClientHandlers({
      onAccountLocked: async () => {
        await signOutUser();
        useAuthStore
          .getState()
          .setLockedMessage(
            "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ SNIDEL.",
          );
      },
    });

    if (!isFirebaseConfigured()) {
      useAuthStore.getState().setInitialized(true);
      return () => {
        unregisterHandlers();
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      useAuthStore.getState().setInitialized(true);
      return () => {
        unregisterHandlers();
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const store = useAuthStore.getState();
      if (!user) {
        store.clearSession();
        store.setInitialized(true);
        return;
      }

      store.setFirebaseUser(toFirebaseSnapshot(user));
      if (store.profile?.firebaseUid === user.uid) {
        store.setInitialized(true);
        return;
      }

      try {
        await syncFirebaseUserWithBackend(user);
      } catch {
        // Nếu BE tạm thời không phản hồi khi khởi động, giữ trạng thái chưa đồng bộ để màn Profile/Auth báo lỗi rõ ràng.
      } finally {
        useAuthStore.getState().setInitialized(true);
      }
    });

    return () => {
      unregisterHandlers();
      unsubscribe();
    };
  }, []);

  return <>{children}</>;
}
