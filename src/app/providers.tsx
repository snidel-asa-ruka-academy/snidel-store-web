"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { queryClient } from "@/lib/queryClient";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CompareDrawer } from "@/components/catalog/CompareDrawer";
import { ImportBagHandler } from "@/components/cart/ImportBagHandler";
import { AuthModal } from "@/components/auth/AuthModal";
import { VoiceStylistDrawer } from "@/components/voice/VoiceStylistDrawer";
import { ToastHost } from "@/components/ui/ToastHost";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LiquidDropOverlay } from "@/components/ui/LiquidDropOverlay";
import { useEditionRippleStore } from "@/features/catalog/editionRippleStore";
import { useEditionStore } from "@/features/catalog/editionStore";

function StorefrontShell({ children }: { children: ReactNode }) {
  const ripple = useEditionRippleStore((s) => s.event);
  const editionCode = useEditionStore((s) => s.editionCode);

  useEffect(() => {
    document.documentElement.dataset.edition = editionCode;
  }, [editionCode]);

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <div className="min-h-dvh bg-[#FAF7F2] text-[#1F1B1A]">
          <Suspense fallback={<div className="h-20 md:h-24" aria-hidden="true" />}>
            <Navbar />
          </Suspense>
          <main className="pt-20 md:pt-24">
            <Suspense
              fallback={
                <div className="mx-auto w-full max-w-7xl px-6 py-10 md:px-10 lg:px-14" aria-busy="true">
                  <div className="skeleton-shimmer mb-6 h-10 w-64 rounded-sm bg-[#EAE1D5]" />
                </div>
              }
            >
              {children}
            </Suspense>
          </main>
          <Footer />
        </div>
      </ErrorBoundary>

      <CartDrawer />
      <CompareDrawer />
      <Suspense fallback={null}>
        <ImportBagHandler />
      </Suspense>
      <AuthModal />
      <VoiceStylistDrawer />
      <ToastHost />
      <LiquidDropOverlay event={ripple} />
    </MotionConfig>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StorefrontShell>{children}</StorefrontShell>
      </AuthProvider>
    </QueryClientProvider>
  );
}
