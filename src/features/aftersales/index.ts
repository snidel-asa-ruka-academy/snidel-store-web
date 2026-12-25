export * from "./types";
export {
  aftersalesApi,
  type ReturnEvidenceUploadResult,
} from "./aftersalesApi";
export { getCareGuide, type CareGuide } from "./careGuide";
export {
  RETURN_QUERY_KEYS,
  useCreateReturnMutation,
  useOrderReturnsQuery,
} from "./useReturnQueries";
export {
  getReturnStatusMeta,
  getReturnTypeLabel,
} from "./returnLabels";
