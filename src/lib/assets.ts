const environment =
  process.env.NEXT_PUBLIC_APP_ENV?.trim() || process.env.NODE_ENV
const defaultAssetsBaseUrl =
  environment === "production" || environment === "prod"
    ? "https://static.vestyy.com"
    : "https://dev.static.vestyy.com"
export const assetsBaseUrl = (
  process.env.NEXT_PUBLIC_LISTING_ASSETS_BASE_URL?.trim() ||
  defaultAssetsBaseUrl
).replace(/\/+$/, "")
