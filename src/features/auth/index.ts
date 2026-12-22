export { authApi } from "./authApi";
export { AuthProvider } from "./AuthProvider";
export { useAuthModalStore } from "./authModalStore";
export { useAuthStore, type AuthFirebaseUserSnapshot } from "./authStore";
export {
  mapFirebaseAuthError,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  syncFirebaseUserWithBackend,
} from "./firebaseAuthService";
export {
  AUTH_QUERY_KEYS,
  useAddressesQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useUpdateAddressMutation,
  useUpdateProfileMutation,
} from "./useAuthQueries";
