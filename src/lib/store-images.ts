import { assetsBaseUrl } from "./assets"

export function getStoreImageUrl(key?: string | null): string | undefined {
  if (
    !key ||
    !/^[0-9a-f-]{36}\/stores\/[0-9a-f-]{36}\/(profile|cover)\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(
      key,
    )
  )
    return undefined
  return `${assetsBaseUrl}/users/${key}`
}
