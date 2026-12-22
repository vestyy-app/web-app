import { runAction } from "@/lib/api/action-result"
import { readAccountIdentity } from "@/lib/api/account-identity"

export async function GET() {
  return Response.json(await runAction(readAccountIdentity), {
    headers: { "Cache-Control": "private, no-store" },
  })
}
