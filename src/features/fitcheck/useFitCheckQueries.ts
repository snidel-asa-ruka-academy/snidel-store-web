"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  castFitCheckVote,
  createFitCheckRoom,
  fetchFitCheckRoom,
} from "./fitCheckApi";
import type {
  CastFitCheckVoteRequest,
  CreateFitCheckRoomRequest,
  FitCheckRoom,
} from "./types";

export const FIT_CHECK_QUERY_KEYS = {
  room: (roomCode: string) => ["fit-check", "room", roomCode] as const,
};

const ROOM_REFETCH_INTERVAL_MS = 5_000;

export function useFitCheckRoomQuery(roomCode: string | undefined) {
  return useQuery({
    queryKey: FIT_CHECK_QUERY_KEYS.room(roomCode ?? ""),
    queryFn: () => fetchFitCheckRoom(roomCode ?? ""),
    enabled: Boolean(roomCode),
    refetchInterval: ROOM_REFETCH_INTERVAL_MS,
  });
}

export function useCreateFitCheckRoomMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFitCheckRoomRequest) =>
      createFitCheckRoom(payload),
    onSuccess: (room: FitCheckRoom) => {
      qc.setQueryData(FIT_CHECK_QUERY_KEYS.room(room.roomCode), room);
    },
  });
}

export function useCastFitCheckVoteMutation(roomCode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CastFitCheckVoteRequest) =>
      castFitCheckVote(roomCode, payload),
    onSuccess: (room: FitCheckRoom) => {
      qc.setQueryData(FIT_CHECK_QUERY_KEYS.room(roomCode), room);
    },
  });
}
