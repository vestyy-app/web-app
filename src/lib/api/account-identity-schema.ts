import { z } from "zod"
import { AccountDisplayNameSchema } from "./schemas"

export const HeaderIdentitySchema = z.object({
  accountType: z.enum(["REGULAR", "PRO"]),
  storeName: z.string().nullable(),
  storeId: z.string().nullable(),
  storeRole: z.enum(["OWNER", "MANAGER"]).nullable(),
  activeStore: z
    .object({
      shopName: z.string(),
      slug: z.string(),
      profileImageKey: z.string().nullish(),
      role: z.enum(["OWNER", "MANAGER"]),
    })
    .nullable(),
  displayName: AccountDisplayNameSchema,
})
export const AccountIdentitySchema = z.object({
  header: HeaderIdentitySchema.nullable(),
  telemetry: z.object({
    userId: z.string().optional(),
    storeId: z.string().optional(),
  }),
})
export type AccountIdentity = z.infer<typeof AccountIdentitySchema>
