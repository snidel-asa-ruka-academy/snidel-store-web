export type FitCheckReaction = "LOVE" | "BEST_PICK" | "MAYBE" | "PASS";

export const FIT_CHECK_REACTIONS = [
  "LOVE",
  "BEST_PICK",
  "MAYBE",
  "PASS",
] as const satisfies readonly FitCheckReaction[];

export interface FitCheckProduct {
  slug: string;
  name: string;
  basePrice: number;
  primaryImageUrl: string | null;
  editionCode: string | null;
  voteCount: number;
}

export interface FitCheckVote {
  productSlug: string;
  voterName: string;
  reaction: FitCheckReaction;
  comment: string | null;
  createdAt: string;
}

export interface FitCheckRoom {
  roomCode: string;
  title: string;
  creatorName: string;
  products: FitCheckProduct[];
  votes: FitCheckVote[];
  createdAt: string;
}

export interface CreateFitCheckRoomRequest {
  title: string;
  creatorName: string;
  productSlugs: string[];
}

export interface CastFitCheckVoteRequest {
  productSlug: string;
  voterName: string;
  reaction: FitCheckReaction;
  comment?: string;
}
