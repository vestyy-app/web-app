import { z } from "zod"

// Identity-provider IDs use canonical hexadecimal UUID text, but can have variant
// bits that z.uuid() rejects. Match the UUID representation accepted by the backend.
export const UserIdSchema = z.guid()
