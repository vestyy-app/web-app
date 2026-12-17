import { expect, type APIRequestContext } from "@playwright/test"

export async function acceptStoreInvitation(
  request: APIRequestContext,
  email: string,
  password = "TeamPassword123!",
) {
  const api = "http://localhost:8081"
  expect(
    (
      await request.post(`${api}/api/auth/confirm-email`, {
        data: { email, pin: "012345" },
      })
    ).ok(),
  ).toBe(true)
  const login = await request.post(`${api}/api/auth/login`, {
    data: { email, password },
  })
  expect(login.ok()).toBe(true)
  const { accessToken } = await login.json()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const invitations = await request.get(
    `${api}/api/account/store-invitations`,
    { headers },
  )
  expect(invitations.ok()).toBe(true)
  const [invitation] = await invitations.json()
  expect(invitation).toBeTruthy()
  expect(
    (
      await request.post(
        `${api}/api/account/store-invitations/${invitation.id}/response`,
        { headers, data: { status: "ACCEPTED" } },
      )
    ).ok(),
  ).toBe(true)
}
