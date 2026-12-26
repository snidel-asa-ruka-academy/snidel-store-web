"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateProfileRequest, UpsertAddressRequest } from "@/types/api";
import { authApi } from "./authApi";
import { useAuthStore } from "./authStore";

export const AUTH_QUERY_KEYS = {
  me: ["me"] as const,
  addresses: ["me", "addresses"] as const,
};

export function useAddressesQuery(enabled: boolean) {
  return useQuery({
    queryKey: AUTH_QUERY_KEYS.addresses,
    queryFn: () => authApi.listAddresses(),
    enabled,
  });
}

export function useUpdateProfileMutation() {
  const qc = useQueryClient();
  const setProfile = useAuthStore((s) => s.setProfile);

  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => authApi.updateMe(body),
    onSuccess: (profile) => {
      setProfile(profile);
      void qc.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me });
    },
  });
}

export function useCreateAddressMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpsertAddressRequest) => authApi.createAddress(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.addresses });
    },
  });
}

export function useUpdateAddressMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ addressId, body }: { addressId: number; body: UpsertAddressRequest }) =>
      authApi.updateAddress(addressId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.addresses });
    },
  });
}

export function useDeleteAddressMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (addressId: number) => authApi.deleteAddress(addressId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.addresses });
    },
  });
}
