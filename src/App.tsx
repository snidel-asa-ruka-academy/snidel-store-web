import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router";
import { MotionConfig } from "motion/react";
import { Layout } from "@/components/layout/Layout";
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
import { ProductGridSkeleton } from "@/components/ui/Skeleton";

const HomePage = lazy(() => import("@/pages/HomePage"));
const LookbookPage = lazy(() => import("@/pages/LookbookPage"));
const SharedLookbookPage = lazy(() => import("@/pages/SharedLookbookPage"));
const CatalogPage = lazy(() => import("@/pages/CatalogPage"));
const ProductDetailPage = lazy(() => import("@/pages/ProductDetailPage"));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage"));
const OrderSuccessPage = lazy(() => import("@/pages/OrderSuccessPage"));
const AccountPage = lazy(() => import("@/pages/AccountPage"));
const GuestOrderLookupPage = lazy(() => import("@/pages/GuestOrderLookupPage"));
const PassportPage = lazy(() => import("@/pages/PassportPage"));
const TryOnStudioPage = lazy(() => import("@/pages/TryOnStudioPage"));
const SizeGuidePage = lazy(() => import("@/pages/SizeGuidePage"));
const PolicyPage = lazy(() => import("@/pages/PolicyPage"));
const FaqPage = lazy(() => import("@/pages/FaqPage"));
const ContactPage = lazy(() => import("@/pages/ContactPage"));
const FitCheckPage = lazy(() => import("@/pages/FitCheckPage"));
const GiftCardPage = lazy(() => import("@/pages/GiftCardPage"));
const CommunityPage = lazy(() => import("@/pages/CommunityPage"));
const StylingAppointmentPage = lazy(() => import("@/pages/StylingAppointmentPage"));

function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10 md:px-10 lg:px-14" aria-busy="true">
      <div className="skeleton-shimmer mb-6 h-10 w-64 rounded-sm bg-[#EAE1D5]" />
      <ProductGridSkeleton count={4} />
    </div>
  );
}

export default function App() {
  const ripple = useEditionRippleStore((s) => s.event);
  const editionCode = useEditionStore((s) => s.editionCode);
  useEffect(() => {
    document.documentElement.dataset.edition = editionCode;
  }, [editionCode]);
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <Routes>
        <Route element={<Layout />}>
          <Route
            index
            element={
              <Suspense fallback={<RouteFallback />}>
                <HomePage />
              </Suspense>
            }
          />
          <Route
            path="/lookbook"
            element={
              <Suspense fallback={<RouteFallback />}>
                <LookbookPage />
              </Suspense>
            }
          />
          <Route
            path="/community"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CommunityPage />
              </Suspense>
            }
          />
          <Route
            path="/styling"
            element={
              <Suspense fallback={<RouteFallback />}>
                <StylingAppointmentPage />
              </Suspense>
            }
          />
          <Route
            path="/my-select/:shareSlug"
            element={
              <Suspense fallback={<RouteFallback />}>
                <SharedLookbookPage />
              </Suspense>
            }
          />
          <Route
            path="/shop"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CatalogPage />
              </Suspense>
            }
          />
          <Route
            path="/products/:slug"
            element={
              <Suspense fallback={<RouteFallback />}>
                <ProductDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/checkout"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CheckoutPage />
              </Suspense>
            }
          />
          <Route
            path="/orders/:orderCode"
            element={
              <Suspense fallback={<RouteFallback />}>
                <OrderSuccessPage />
              </Suspense>
            }
          />
          <Route
            path="/account"
            element={
              <Suspense fallback={<RouteFallback />}>
                <AccountPage />
              </Suspense>
            }
          />
          <Route
            path="/lookup"
            element={
              <Suspense fallback={<RouteFallback />}>
                <GuestOrderLookupPage />
              </Suspense>
            }
          />
          <Route
            path="/passport/:slug"
            element={
              <Suspense fallback={<RouteFallback />}>
                <PassportPage />
              </Suspense>
            }
          />
          <Route
            path="/try-on"
            element={
              <Suspense fallback={<RouteFallback />}>
                <TryOnStudioPage />
              </Suspense>
            }
          />
          <Route
            path="/size-guide"
            element={
              <Suspense fallback={<RouteFallback />}>
                <SizeGuidePage />
              </Suspense>
            }
          />
          <Route
            path="/policies/:type"
            element={
              <Suspense fallback={<RouteFallback />}>
                <PolicyPage />
              </Suspense>
            }
          />
          <Route
            path="/faq"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FaqPage />
              </Suspense>
            }
          />
          <Route
            path="/contact"
            element={
              <Suspense fallback={<RouteFallback />}>
                <ContactPage />
              </Suspense>
            }
          />
          <Route
            path="/fit-check"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FitCheckPage />
              </Suspense>
            }
          />
          <Route
            path="/fit-check/:roomCode"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FitCheckPage />
              </Suspense>
            }
          />
          <Route
            path="/gift/:token"
            element={
              <Suspense fallback={<RouteFallback />}>
                <GiftCardPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        </Routes>
      </ErrorBoundary>

      <CartDrawer />
      <CompareDrawer />
      <ImportBagHandler />
      <AuthModal />
      <VoiceStylistDrawer />
      <ToastHost />
      <LiquidDropOverlay event={ripple} />
    </MotionConfig>
  );
}
