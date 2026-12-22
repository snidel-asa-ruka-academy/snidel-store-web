import { apiClient } from "@/lib/apiClient";
import type {
  Address,
  AuthSyncRequest,
  UpdateProfileRequest,
  UpsertAddressRequest,
  UserProfile,
} from "@/types/api";

export const authApi = {
  syncAuth: (body?: AuthSyncRequest) =>
    apiClient.post<UserProfile>("/api/v1/auth/sync", body ?? {}),

  getMe: () => apiClient.get<UserProfile>("/api/v1/me"),

  updateMe: (body: UpdateProfileRequest) =>
    apiClient.patch<UserProfile>("/api/v1/me", body),

  listAddresses: () => apiClient.get<Address[]>("/api/v1/me/addresses"),

  createAddress: (body: UpsertAddressRequest) =>
    apiClient.post<Address>("/api/v1/me/addresses", body),

  updateAddress: (addressId: number, body: UpsertAddressRequest) =>
    apiClient.patch<Address>(`/api/v1/me/addresses/${addressId}`, body),

  deleteAddress: (addressId: number) =>
    apiClient.delete<void>(`/api/v1/me/addresses/${addressId}`),
};
