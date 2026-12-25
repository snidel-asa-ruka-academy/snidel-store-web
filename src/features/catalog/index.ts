export {
  buildProductsQueryString,
  catalogApi,
  type ProductQueryParams,
} from "./catalogApi";

export {
  DEMAND_SIGNALS_QUERY_KEY,
  fetchDemandSignals,
  useDemandSignalsQuery,
  type DemandSignals,
} from "./demandApi";
export {
  useEditionStore, type EditionCode,
} from "./editionStore";
export {
  editionPillLabel,
  fetchWeatherMood,
  isRainCode,
  resolveTimeMood,
  resolveWeatherMood,
  type MoodIcon,
  type MoodId,
  type TimeMoodId,
  type WeatherMood,
  type WeatherMoodId,
} from "./weatherMood";
export {
  getRecentViewedSlugs,
  trackRecentViewedSlug,
} from "./recentViewed";
export {
  formatEditDisplay,
  isPlaceholderImageUrl,
  resolveProductGallery,
  resolveProductImage,
  resolveProductModeImage,
  type ResolvedGalleryItem,
} from "./media";
export {
  subscribeRestockAlert,
  type RestockSubscription,
  type SubscribeRestockAlertInput,
} from "./restockApi";
export {
  CATALOG_QUERY_KEYS,
  useCategoriesQuery,
  useProductDetailQuery,
  useProductsQuery,
} from "./useCatalogQueries";
