import { z } from "zod"
import { UserIdSchema } from "./user-id-schema"

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const link = z
  .string()
  .trim()
  .max(500)
  .regex(/^$|https?:\/\/[^\s]+$/)
export const StoreInputSchema = z
  .object({
    shopName: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500),
    phone: z.string().trim().max(30),
    includeLocation: z.boolean(),
    city: z.string().trim().max(100),
    address: z.string().trim().max(250),
    postalCode: z.string().trim().max(20),
    includeOpeningHours: z.boolean(),
    openingHours: z.record(
      z.enum([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ]),
      z.object({
        enabled: z.boolean(),
        opensAt: time.or(z.literal("")),
        closesAt: time.or(z.literal("")),
      }),
    ),
    instagram: link,
    facebook: link,
    tiktok: link,
    website: link,
  })
  .refine((v) => !v.includeLocation || Boolean(v.city), {
    path: ["city"],
    message: "City is required",
  })
  .refine(
    (v) =>
      !v.includeOpeningHours ||
      (Object.values(v.openingHours).some((h) => h.enabled) &&
        Object.values(v.openingHours).every(
          (h) =>
            !h.enabled || (h.opensAt && h.closesAt && h.opensAt < h.closesAt),
        )),
    {
      path: ["openingHours"],
      message: "Choose valid opening hours for at least one day",
    },
  )

export const StoreSchema = z.object({
  id: z.uuid(),
  ownerId: UserIdSchema.optional(),
  role: z.enum(["OWNER", "MANAGER"]).optional(),
  shopName: z.string(),
  slug: z.string(),
  createdAt: z.iso.datetime().nullish(),
  city: z.string().nullish(),
  address: z.string().nullish(),
  includeLocation: z.boolean(),
  profileImageKey: z.string().nullish(),
  coverImageKey: z.string().nullish(),
})
export type StoreInput = z.infer<typeof StoreInputSchema>
export type ProStore = z.infer<typeof StoreSchema>

export const StoreDetailsSchema = StoreSchema.extend({
  description: z.string().nullish(),
  phone: z.string().nullish(),
  postalCode: z.string().nullish(),
  includeOpeningHours: z.boolean(),
  openingHours: z.record(
    z.string(),
    z.object({
      enabled: z.boolean(),
      opensAt: z.string().nullable(),
      closesAt: z.string().nullable(),
    }),
  ),
  instagram: z.string().nullish(),
  facebook: z.string().nullish(),
  tiktok: z.string().nullish(),
  website: z.string().nullish(),
})
export type StoreDetails = z.infer<typeof StoreDetailsSchema>

export const StoreInvitationSchema = z.object({
  id: z.uuid(),
  storeId: z.uuid(),
  storeName: z.string(),
  storeSlug: z.string(),
  inviterId: UserIdSchema,
  inviterName: z.string(),
  inviterProfileImageKey: z.string().nullish(),
  email: z.email(),
  userId: UserIdSchema.nullish(),
  name: z.string().nullish(),
  profileImageKey: z.string().nullish(),
  role: z.enum(["MANAGER"]),
  status: z.enum(["PENDING", "ACCEPTED", "DECLINED"]),
  createdAt: z.iso.datetime({ offset: true }),
  respondedAt: z.iso.datetime({ offset: true }).nullish(),
})
export type StoreInvitation = z.infer<typeof StoreInvitationSchema>
