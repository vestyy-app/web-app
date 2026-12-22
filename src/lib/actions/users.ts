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

const UserIdentifierSchema = z
  .string()
  .min(1)
  .refine((value) => Array.from(value).length <= 128)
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

export async function getPublicProfileAction(identifier: string) {
  return runAction(async () => {
    const value = parseInput(UserIdentifierSchema, identifier)
    return PublicProfileSchema.parse(
      await request<unknown>(
        `/api/users/${encodeURIComponent(value)}`,
        {},
        false,
      ),
    )
  })
}

export async function getPublicUserListingsAction(
  identifier: string,
  page = 0,
) {
  return runAction(async () => {
    const value = parseInput(UserIdentifierSchema, identifier)
    const index = parseInput(z.number().int().min(0).max(2147483647), page)
    return paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/users/${encodeURIComponent(value)}/listings?page=${index}&size=${DEFAULT_PAGE_SIZE}`,
        {},
        "optional",
        false,
      ),
    )
  })
}
