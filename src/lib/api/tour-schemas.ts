import { z } from "zod"
import { UserIdSchema } from "./user-id-schema"
export const TourTypeSchema = z.enum(["REGULAR", "PRO"])
export const TourStatusSchema = z.object({
  userId: UserIdSchema,
  accountType: TourTypeSchema,
  regularCompleted: z.boolean(),
  proCompleted: z.boolean(),
})
export type TourType = z.infer<typeof TourTypeSchema>
export type TourStatus = z.infer<typeof TourStatusSchema>
