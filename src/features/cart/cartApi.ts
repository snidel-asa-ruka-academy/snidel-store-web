import { apiClient } from "@/lib/apiClient";
import type {
  AddCartItemRequest,
  Cart,
  UpdateCartItemRequest,
} from "@/types/api";

export const cartApi = {
  getCart: () => apiClient.get<Cart>("/api/v1/cart"),

  addCartItem: (body: AddCartItemRequest) =>
    apiClient.post<Cart>("/api/v1/cart/items", body),

  updateCartItem: (itemId: number, body: UpdateCartItemRequest) =>
    apiClient.patch<Cart>(`/api/v1/cart/items/${itemId}`, body),

  removeCartItem: (itemId: number) =>
    apiClient.delete<Cart>(`/api/v1/cart/items/${itemId}`),

  clearCart: () => apiClient.delete<void>("/api/v1/cart"),
};
