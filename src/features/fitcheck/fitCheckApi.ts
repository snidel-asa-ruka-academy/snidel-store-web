import { apiClient } from "@/lib/apiClient";
import type {
  CastFitCheckVoteRequest,
  CreateFitCheckRoomRequest,
  FitCheckRoom,
} from "./types";

export function createFitCheckRoom(
  payload: CreateFitCheckRoomRequest,
): Promise<FitCheckRoom> {
  return apiClient.post<FitCheckRoom>("/api/v1/fit-check", payload);
}

export function fetchFitCheckRoom(roomCode: string): Promise<FitCheckRoom> {
  return apiClient.get<FitCheckRoom>(
    `/api/v1/fit-check/${encodeURIComponent(roomCode)}`,
    { skipAuth: true },
  );
}

export function castFitCheckVote(
  roomCode: string,
  payload: CastFitCheckVoteRequest,
): Promise<FitCheckRoom> {
  return apiClient.post<FitCheckRoom>(
    `/api/v1/fit-check/${encodeURIComponent(roomCode)}/votes`,
    payload,
  );
}
