import { runAction } from "@/lib/api/action-result"
import {
  readCategories,
  readCities,
  readSizes,
  readCategoryGroups,
} from "@/lib/api/catalog"

const readers = new Map<string, () => Promise<unknown>>([
  ["categories", readCategories],
  ["cities", readCities],
  ["sizes", readSizes],
  ["category-groups", readCategoryGroups],
])

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource } = await params
  const read = readers.get(resource)
  if (!read) return new Response(null, { status: 404 })

  return Response.json(await runAction(read), {
    headers: { "Cache-Control": "no-store" },
  })
}
