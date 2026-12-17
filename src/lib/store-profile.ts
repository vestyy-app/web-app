import type { StoreDetails, StoreInput } from "@/lib/api/store-schemas"

export const storeWeekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const
export const storeProfileFields = [
  "shopName",
  "description",
  "phone",
  "location",
  "hours",
  "instagram",
  "facebook",
  "tiktok",
  "website",
] as const
export type StoreProfileField = typeof storeProfileFields[number]
export const storeProfileFieldKeys: Record<StoreProfileField, ReadonlyArray<keyof StoreInput>> =
  {
    shopName: ["shopName"],
    description: ["description"],
    phone: ["phone"],
    location: ["includeLocation", "city", "address", "postalCode"],
    hours: ["includeOpeningHours", "openingHours"],
    instagram: ["instagram"],
    facebook: ["facebook"],
    tiktok: ["tiktok"],
    website: ["website"],
  }
export function storeProfileHref(slug: string) {
  return `/stores/${encodeURIComponent(slug)}`
}
export function storeToInput(store: StoreDetails): StoreInput {
  return {
    shopName: store.shopName,
    description: store.description ?? "",
    phone: store.phone ?? "",
    includeLocation: store.includeLocation,
    city: store.city ?? "",
    address: store.address ?? "",
    postalCode: store.postalCode ?? "",
    includeOpeningHours: store.includeOpeningHours,
    openingHours: Object.fromEntries(
      storeWeekdays.map((day) => [
        day,
        {
          enabled: store.openingHours[day]?.enabled ?? false,
          opensAt: store.openingHours[day]?.opensAt?.slice(0, 5) ?? "09:00",
          closesAt: store.openingHours[day]?.closesAt?.slice(0, 5) ?? "18:00",
        },
      ]),
    ) as StoreInput["openingHours"],
    instagram: store.instagram ?? "",
    facebook: store.facebook ?? "",
    tiktok: store.tiktok ?? "",
    website: store.website ?? "",
  }
}
