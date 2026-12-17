"use server"

import { runAction } from "@/lib/api/action-result"
import { request } from "@/lib/api/request"
import { parseInput } from "@/lib/api/validation"
import {
  TourStatusSchema,
  TourTypeSchema,
  type TourType,
} from "@/lib/api/tour-schemas"

export async function getTourStatusAction() {
  return runAction(async () =>
    TourStatusSchema.parse(await request("/api/profile/tour", {}, true, false)),
  )
}
export async function completeTourAction(type: TourType) {
  return runAction(async () => {
    const mode = parseInput(TourTypeSchema, type)
    return TourStatusSchema.parse(
      await request(
        `/api/profile/tour/${mode}/complete`,
        { method: "POST" },
        true,
        false,
      ),
    )
  })
}
