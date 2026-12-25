import { apiClient } from "@/lib/apiClient";
import type { CreateReturnPayload, ReturnRequest } from "./types";

export interface ReturnEvidenceUploadResult {
  imageUrl: string;
  publicId: string;
}

export const aftersalesApi = {
  uploadReturnEvidence: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post<ReturnEvidenceUploadResult>(
      "/api/v1/returns/evidence/upload",
      formData,
    );
  },
  createReturnRequest: (payload: CreateReturnPayload) =>
    apiClient.post<ReturnRequest>("/api/v1/returns", payload),

  fetchOrderReturns: (orderCode: string, contactEmail?: string) => {
    const qs = contactEmail ? `?contactEmail=${encodeURIComponent(contactEmail)}` : "";
    return apiClient.get<ReturnRequest[]>(
      `/api/v1/orders/${encodeURIComponent(orderCode)}/returns${qs}`,
      contactEmail ? { skipAuth: true } : undefined,
    );
  },
};
