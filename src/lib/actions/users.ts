"use server"

import { z } from "zod"
import { runAction } from "@/lib/api/action-result"
import { request } from "@/lib/api/request"
import {
  ListingSummarySchema,
  paginatedResponseSchema,
} from "@/lib/api/schemas"
import { parseInput } from "@/lib/api/validation"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const UserIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[\p{Letter}\p{Number}]+(?:[-_][\p{Letter}\p{Number}]+)*$/u)
const PublicProfileSchema = z.object({
  id: z.string(),
  slug: z.string().min(1),
  firstName: z.string(),
  lastName: z.string(),
  profileImageKey: z.string().nullish(),
  city: z.string().nullish(),
  joinedAt: z.iso.datetime(),
})

export async function getPublicProfileAction(id: string) {
  return runAction(async () => {
    const userId = parseInput(UserIdSchema, id)
    return PublicProfileSchema.parse(
      await request<unknown>(
        `/api/users/${encodeURIComponent(userId)}`,
        {},
        false,
      ),
    )
  })
}

export async function getPublicUserListingsAction(id: string, page = 0) {
  return runAction(async () => {
    const userId = parseInput(UserIdSchema, id)
    const index = parseInput(z.number().int().min(0).max(2147483647), page)
    return paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/users/${encodeURIComponent(userId)}/listings?page=${index}&size=${DEFAULT_PAGE_SIZE}`,
        {},
        false,
      ),
    )
  })
}
