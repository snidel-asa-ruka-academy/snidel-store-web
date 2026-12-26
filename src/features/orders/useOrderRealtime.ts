"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PaymentStatus } from "@/types/api";
import {
  buildOrderStreamUrl,
  requestGuestRealtimeTicket,
  requestMemberRealtimeTicket,
  type OrderUpdateEvent,
  type PaymentUpdateEvent,
} from "./realtimeApi";

const MAX_SSE_ERRORS = 3;
const RECONNECT_BASE_MS = 1500;

export function isTerminalPaymentStatus(
  status: PaymentStatus | undefined,
  isPreorder = false,
): boolean {
  if (status === "PAID" || status === "FAILED" || status === "REFUNDED") return true;
  return isPreorder && status === "PARTIALLY_PAID";
}

export interface UseOrderRealtimeOptions {
  orderCode: string | undefined;
  enabled: boolean;
  /** Member ticket endpoint when true, guest ticket endpoint when false. */
  isMember: boolean;
  guestContact?: string | null;
  isPreorder?: boolean;
  onPaymentUpdate?: (event: PaymentUpdateEvent) => void;
  onOrderUpdate?: (event: OrderUpdateEvent) => void;
}

export interface UseOrderRealtimeResult {
  /** True once SSE is connected and receiving events. */
  connected: boolean;
  /** True when SSE failed/unsupported and caller should poll. */
  fallback: boolean;
}

/**
 * Subscribes to the order SSE stream (payment_update / order_update).
 * Backend tickets are single-use, so EventSource auto-reconnect is disabled:
 * on error the stream closes immediately and a fresh ticket is requested after
 * 1500ms * errorCount backoff. After >= 3 errors (or ticket failure) it falls
 * back to polling. Closes the stream on terminal payment status and unmount.
 */
export function useOrderRealtime({
  orderCode,
  enabled,
  isMember,
  guestContact,
  isPreorder = false,
  onPaymentUpdate,
  onOrderUpdate,
}: UseOrderRealtimeOptions): UseOrderRealtimeResult {
  const qc = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [fallback, setFallback] = useState(false);
  const callbacksRef = useRef({ onPaymentUpdate, onOrderUpdate, isPreorder });
  callbacksRef.current = { onPaymentUpdate, onOrderUpdate, isPreorder };

  useEffect(() => {
    if (!enabled || !orderCode || typeof EventSource === "undefined") {
      if (enabled && typeof EventSource === "undefined") setFallback(true);
      return;
    }
    if (!isMember && !guestContact) return;

    let cancelled = false;
    let stopped = false;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let errorCount = 0;
    setConnected(false);
    setFallback(false);

    const clearReconnectTimer = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };

    const closeSource = () => {
      if (source) {
        source.close();
        source = null;
      }
      setConnected(false);
    };

    const stop = () => {
      stopped = true;
      clearReconnectTimer();
      closeSource();
    };

    const invalidate = () => {
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["payments"] });
    };

    const handleTerminal = (status: PaymentStatus | undefined) => {
      if (isTerminalPaymentStatus(status, callbacksRef.current.isPreorder)) stop();
    };

    // Tickets are single-use: never let EventSource auto-reconnect with the
    // consumed ticket URL. Close immediately and request a fresh ticket after backoff.
    const handleStreamFailure = () => {
      if (cancelled || stopped) return;
      closeSource();
      errorCount += 1;
      if (errorCount >= MAX_SSE_ERRORS) {
        stop();
        setFallback(true);
        return;
      }
      clearReconnectTimer();
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        if (cancelled || stopped) return;
        void connect();
      }, RECONNECT_BASE_MS * errorCount);
    };

    const connect = async () => {
      if (cancelled || stopped) return;
      let ticket: string;
      try {
        const res = isMember
          ? await requestMemberRealtimeTicket(orderCode)
          : await requestGuestRealtimeTicket({ orderCode, contact: guestContact ?? "" });
        ticket = res.ticket;
      } catch {
        handleStreamFailure();
        return;
      }
      if (cancelled || stopped) return;

      const es = new EventSource(buildOrderStreamUrl(orderCode, ticket));
      source = es;

      es.addEventListener("connected", () => {
        if (cancelled || stopped || source !== es) return;
        errorCount = 0;
        setConnected(true);
        setFallback(false);
      });

      es.addEventListener("payment_update", (event) => {
        if (cancelled || stopped || source !== es) return;
        let payload: PaymentUpdateEvent;
        try {
          payload = JSON.parse((event as MessageEvent).data as string) as PaymentUpdateEvent;
        } catch {
          return;
        }
        callbacksRef.current.onPaymentUpdate?.(payload);
        invalidate();
        handleTerminal(payload.paymentStatus);
      });

      es.addEventListener("order_update", (event) => {
        if (cancelled || stopped || source !== es) return;
        let payload: OrderUpdateEvent;
        try {
          payload = JSON.parse((event as MessageEvent).data as string) as OrderUpdateEvent;
        } catch {
          return;
        }
        callbacksRef.current.onOrderUpdate?.(payload);
        invalidate();
        handleTerminal(payload.paymentStatus);
      });

      es.onerror = () => {
        if (cancelled || stopped || source !== es) return;
        handleStreamFailure();
      };
    };

    void connect();

    return () => {
      cancelled = true;
      stop();
    };
  }, [orderCode, enabled, isMember, guestContact, qc]);

  return { connected, fallback };
}
