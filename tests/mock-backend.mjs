/**
 * Mock backend for e2e tests.
 *
 * All backend calls in this app are made by Server Actions on the Next.js
 * server (see src/lib/api/request.ts), so they cannot be intercepted by
 * Playwright's page.route(). Instead this standalone HTTP server implements
 * the backend contract (shapes follow src/lib/api/schemas.ts) and the Next
 * server is started with API_URL pointing at it — see playwright.config.ts.
 *
 * Plain Node (no dependencies) so it can run anywhere with `node`.
 */
import http from "node:http"
import { randomUUID } from "node:crypto"

const PORT = Number(process.env.MOCK_API_PORT || 8081)

const testUser = {
  email: "test@example.com",
  password: "Password123!",
}

// Isolated synthetic accounts keep password-reset scenarios from mutating the shared login fixture.
const authAccounts = new Map()
const resetPins = new Map()
let resetPinSequence = 800000

const cities = [
  { id: "1", name: "Casablanca" },
  { id: "2", name: "Rabat" },
  { id: "3", name: "Marrakech" },
  { id: "a8b9fced-0ff9-4a0e-b309-e7c456754e01", name: "Tangier" },
]

const categories = [
  {
    id: "c1",
    code: "women",
    slug: "women",
    image: null,
    parentId: null,
    sizeGroupId: null,
    sizeGroup: null,
    subCategories: [
      {
        id: "c11",
        code: "women_dresses",
        slug: "dresses",
        parentId: "c1",
        subCategories: [],
      },
      {
        id: "c12",
        code: "women_tshirts_tops_polos",
        slug: "tshirts-tops-polos",
        parentId: "c1",
        subCategories: [],
      },
    ],
  },
  {
    id: "c2",
    code: "men",
    slug: "men",
    image: null,
    parentId: null,
    sizeGroupId: null,
    sizeGroup: null,
    subCategories: [
      {
        id: "c21",
        code: "men_tshirts_tops_polos",
        slug: "tshirts-tops-polos",
        parentId: "c2",
        subCategories: [],
      },
    ],
  },
]

const categoryGroups = [{ title: "Aukci Style", items: ["c1", "c2"] }]

for (const category of categories) {
  for (const child of category.subCategories ?? []) child.sizeGroupId = "sg1"
}
categories.push(
  {
    id: "c3",
    code: "women_shoes",
    slug: "shoes",
    parentId: null,
    sizeGroupId: "sg2",
    subCategories: [],
  },
  // UUID-backed child exercises production listing input validation without changing root categories.
  {
    id: "c4",
    code: "accessories",
    slug: "accessories",
    parentId: null,
    sizeGroupId: null,
    subCategories: [
      {
        id: "a8b9fced-0ff9-4a0e-b309-e7c456754e02",
        code: "accessories_bags",
        slug: "travel",
        parentId: "c4",
        sizeGroupId: null,
        subCategories: [],
      },
    ],
  },
)

const sizes = [
  {
    id: "sg1",
    name: "Taille vêtement",
    sizes: [
      { id: "s1", name: "S", categoryId: null, sizeGroup: "sg1" },
      { id: "s2", name: "M", categoryId: null, sizeGroup: "sg1" },
      { id: "s3", name: "L", categoryId: null, sizeGroup: "sg1" },
    ],
  },
]

const sizeNames = { s1: "S", s2: "M", s3: "L" }
sizes.push({
  id: "sg2",
  name: "Shoe sizes",
  sizes: [
    { id: "shoe40", name: "40", categoryId: null, sizeGroup: "sg2" },
    { id: "shoe41", name: "41", categoryId: null, sizeGroup: "sg2" },
  ],
})
const cityNames = Object.fromEntries(cities.map((c) => [c.id, c.name]))
function findCategory(items, id) {
  for (const category of items) {
    if (category.id === id) return category
    const child = findCategory(category.subCategories ?? [], id)
    if (child) return child
  }
}

function categoryTreeIds(category) {
  return [
    category.id,
    ...(category.subCategories ?? []).flatMap(categoryTreeIds),
  ]
}

const categoryCodes = Object.fromEntries(
  categories.flatMap((c) =>
    [c, ...(c.subCategories ?? [])].map((x) => [x.id, x.code]),
  ),
)

function paginated(items, query) {
  const page = Number(query.get("page") ?? "0")
  const size = Number(query.get("size") ?? "20")
  return {
    items: items.slice(page * size, (page + 1) * size),
    totalPages: Math.ceil(items.length / size),
    totalElements: items.length,
    size,
    page,
  }
}

function isLiked(listing, authorization) {
  const account =
    authorization === "Bearer refreshed-access-token"
      ? "Bearer mock-access-token"
      : authorization
  return Boolean(account && favoriteIdsByAccount.get(account)?.has(listing.id))
}

function listingSummary(listing, authorization) {
  const {
    id,
    title,
    price,
    condition,
    status,
    userId,
    sellerSlug,
    sellerFirstName,
    sellerLastName,
    sellerProfileImageKey,
    createdAt,
    categoryCode,
    categorySlug,
    storeId,
    sellerName,
    sellerJoinedDate,
    sellerLocation,
    seller,
  } = listing
  return {
    liked: isLiked(listing, authorization),
    id,
    title,
    price,
    condition,
    status,
    userId,
    sellerSlug,
    sellerFirstName,
    sellerLastName,
    sellerProfileImageKey,
    createdAt,
    categoryCode,
    categorySlug,
    storeId,
    sellerName,
    sellerJoinedDate,
    sellerLocation,
    seller,
    coverAssetKey: listing.assetKeys?.[0] ?? null,
    colors: listing.colors ?? [],
    cityNames: listing.cityNames ?? [],
    sizeNames: listing.sizeNames ?? [],
  }
}

const listingRelatedControls = new Map()
const favoriteIdsByAccount = new Map()
const favoriteReadCalls = new Map()
const listings = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Sac en cuir vintage",
    description: "Magnifique sac en cuir vintage.",
    price: 380,
    colors: ["#8B4513", "Brown"],
    contactTypes: ["DELIVERY"],
    condition: "VERY_GOOD",
    status: "AVAILABLE",
    quantity: 1,
    cityIds: ["1"],
    categoryId: "c1",
    cityNames: ["Casablanca"],
    categoryCode: "women",
    categorySlug: "women",
    sizeIds: [],
    sizeNames: [],
    userId: "user-1",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    title: "Hoodie gris essentiel",
    description: null,
    price: 290,
    colors: ["Gray", "Blue"],
    contactTypes: ["MEETUP", "DELIVERY"],
    condition: "GOOD",
    status: "AVAILABLE",
    quantity: 3,
    cityIds: ["2"],
    categoryId: "c2",
    cityNames: ["Rabat"],
    categoryCode: "men",
    categorySlug: "men",
    sizeIds: ["s2"],
    sizeNames: ["M"],
    userId: "user-1",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    title: "Baskets rétro",
    description: "Pointure 40, comme neuves.",
    price: 520,
    colors: ["#FFFFFF", "White"],
    contactTypes: ["PARCEL"],
    condition: "NEW_WITHOUT_TAGS",
    status: "AVAILABLE",
    quantity: 1,
    cityIds: ["1", "3"],
    categoryId: "c21",
    cityNames: ["Casablanca", "Marrakech"],
    categoryCode: "men_tshirts_tops_polos",
    categorySlug: "tshirts-tops-polos",
    sizeIds: null,
    sizeNames: null,
    userId: "user-1",
  },
]

const profile = {
  slug: "test-user",
  id: "user-1",
  email: testUser.email,
  firstName: "Test",
  lastName: "User",
  bio: null,
  phoneNumber: "+212600000000",
  cityId: "1",
  cityName: "Casablanca",
  createdAt: "2026-01-01T00:00:00.000Z",
}

function json(res, status, data) {
  const body =
    typeof data === "string"
      ? JSON.stringify(data)
      : JSON.stringify(data ?? null)
  res.writeHead(status, { "Content-Type": "application/json" })
  res.end(body)
}

function apiError(res, status, error, message, path) {
  json(res, status, {
    timestamp: new Date().toISOString(),
    status,
    error,
    message,
    path,
    validationErrors: [],
  })
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString("utf8")
  if (!raw.trim()) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

function findListing(id) {
  return listings.find((l) => l.id === id)
}

const tourStates = new Map()
const proSessions = new Map()
function notifyStoreUser(userId, type, payload) {
  const notification = {
    id: randomUUID(),
    userId,
    type,
    payload,
    listingId: null,
    readAt: null,
    createdAt: new Date().toISOString(),
  }
  for (const [token, account] of proSessions) {
    if (account.id === userId)
      notificationInboxes.set(token, [
        ...(notificationInboxes.get(token) || []),
        notification,
      ])
  }
}

const proStores = new Map()
const storeInvitations = new Map()
const storeImageFailures = new Map()
const profileDeletions = new Map()
const profileImages = new Map()
const profileUpdates = new Map()
const notificationInboxes = new Map()
const offerInboxes = new Map()
const chatInboxes = new Map()

function mockActor(req) {
  const token = req.headers.authorization
  if (proSessions.has(token)) return proSessions.get(token)
  if (
    ["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
      token,
    ) ||
    /^Bearer (notification-test-|profile-delete-test-|profile-city-test-)/.test(
      token || "",
    )
  )
    return profile
  return null
}

async function handle(req, res, pathname, query) {
  pathname = pathname.replace(/^\/api\/account\/stores/, "/api/pro/stores")
  const route = `${req.method} ${pathname}`
  const body = await readBody(req)

  if (route === "POST /__test/store-access") {
    const user = {
      ...profile,
      email: body.email || profile.email,
      firstName: body.firstName || profile.firstName,
      lastName: body.lastName || profile.lastName,
      id: body.userId || randomUUID(),
      accountType: body.accountType || "REGULAR",
      upgradeFailNext: body.upgradeFailNext || false,
    }
    if (body.tour)
      tourStates.set(user.id, {
        regularCompleted: !!body.tour.regularCompleted,
        proCompleted: !!body.tour.proCompleted,
      })
    proSessions.set(`Bearer ${body.token}`, user)
    proStores.set(
      user.id,
      (body.stores || []).map((store) => ({
        createdAt: new Date().toISOString(),
        ...store,
      })),
    )
    return json(res, 200, user)
  }
  if (
    pathname === "/api/profile/tour" ||
    /^\/api\/profile\/tour\/[^/]+\/complete$/.test(pathname)
  ) {
    const user = proSessions.get(req.headers.authorization)
    const legacy =
      !profileDeletions.get(req.headers.authorization)?.deleted &&
      (["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
        req.headers.authorization,
      ) ||
        /^Bearer (notification-test-|profile-delete-test-|profile-city-test-)/.test(
          req.headers.authorization || "",
        ))
    if (!user && !legacy)
      return apiError(res, 401, "ERR_UNAUTHORIZED", "Unauthorized", pathname)
    const actor = user || {
      ...profile,
      id: "00000000-0000-4000-8000-000000000001",
      accountType: "REGULAR",
    }
    const state = tourStates.get(actor.id) || {
      regularCompleted: true,
      proCompleted: true,
    }
    if (req.method === "POST") {
      const type = pathname.split("/")[4]
      if (!["REGULAR", "PRO"].includes(type))
        return apiError(res, 400, "ERR_BAD_REQUEST", "Invalid tour", pathname)
      if (type === "PRO" && actor.accountType !== "PRO")
        return apiError(res, 403, "ERR_FORBIDDEN", "Pro required", pathname)
      state[type === "PRO" ? "proCompleted" : "regularCompleted"] = true
      tourStates.set(actor.id, state)
    }
    return json(res, 200, {
      userId: actor.id,
      accountType: actor.accountType,
      ...state,
    })
  }
  const invitationUser = proSessions.get(req.headers.authorization) || profile
  const accountByEmail = (email) => {
    const registered = authAccounts.get(email)
    return registered
      ? { ...registered, email }
      : [...proSessions.values()].find(
          (user) => user.email?.toLowerCase() === email,
        )
  }
  const invitationDto = (invitation) => {
    const recipient = accountByEmail(invitation.email)
    return {
      ...invitation,
      userId: recipient?.id || null,
      name: recipient
        ? `${recipient.firstName || ""} ${recipient.lastName || ""}`.trim()
        : null,
      profileImageKey: recipient?.profileImageKey || null,
    }
  }
  const invitationNotify = (invitation, token, user) => {
    const inbox = notificationInboxes.get(token) || []
    if (!inbox.some((n) => n.payload?.invitationId === invitation.id)) {
      inbox.push({
        id: randomUUID(),
        userId: user.id,
        type: "store-invitation-sent",
        createdAt: new Date().toISOString(),
        readAt: null,
        payload: {
          invitationId: invitation.id,
          storeId: invitation.storeId,
          storeName: invitation.storeName,
          storeSlug: invitation.storeSlug,
          inviterName: invitation.inviterName,
          recipientName: user.firstName || "",
          role: invitation.role,
          status: invitation.status,
        },
      })
      notificationInboxes.set(token, inbox)
    }
  }
  if (route === "GET /api/account/store-invitations") {
    const pending = [...storeInvitations.values()].filter(
      (i) =>
        i.email === invitationUser.email?.toLowerCase() &&
        i.status === "PENDING",
    )
    for (const invitation of pending)
      invitationNotify(invitation, req.headers.authorization, invitationUser)
    return json(res, 200, pending.map(invitationDto))
  }
  const responseRoute = pathname.match(
    /^\/api\/account\/store-invitations\/([^/]+)\/response$/,
  )
  if (responseRoute && req.method === "POST") {
    const invitation = storeInvitations.get(responseRoute[1])
    if (!invitation || invitation.email !== invitationUser.email?.toLowerCase())
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Invitation not found",
        pathname,
      )
    if (!["ACCEPTED", "DECLINED"].includes(body.status))
      return apiError(
        res,
        400,
        "VALIDATION_FAILED",
        "Invalid response",
        pathname,
      )
    if (invitation.status !== "PENDING" && invitation.status !== body.status)
      return apiError(
        res,
        409,
        "CONFLICT",
        "Invitation already answered",
        pathname,
      )
    if (invitation.status === "PENDING") {
      invitation.status = body.status
      invitation.respondedAt = new Date().toISOString()
      const responsePayload = {
        invitationId: invitation.id,
        storeId: invitation.storeId,
        storeName: invitation.storeName,
        storeSlug: invitation.storeSlug,
        inviterName: invitation.inviterName,
        recipientName:
          `${invitationUser.firstName || ""} ${invitationUser.lastName || ""}`.trim(),
        role: invitation.role,
        status: body.status,
      }
      notifyStoreUser(
        invitation.inviterId,
        "store-invitation-responded",
        responsePayload,
      )
      if (body.status === "DECLINED")
        notifyStoreUser(
          invitationUser.id,
          "store-invitation-responded",
          responsePayload,
        )

      if (body.status === "ACCEPTED") {
        const store = [...proStores.values()]
          .flat()
          .find((store) => store.id === invitation.storeId)
        if (!store)
          return apiError(
            res,
            404,
            "ERR_RESOURCE_NOT_FOUND",
            "Store not found",
            pathname,
          )
        store.members ||= [
          {
            userId: store.ownerId,
            name: "Store owner",
            email: "owner@example.com",
            role: "OWNER",
          },
        ]
        store.members.push({
          userId: invitationUser.id,
          name: `${invitationUser.firstName || ""} ${invitationUser.lastName || ""}`.trim(),
          email: invitation.email,
          role: invitation.role,
          profileImageKey: invitationUser.profileImageKey || null,
        })
        const accessible = proStores.get(invitationUser.id) || []
        if (!accessible.some((s) => s.id === store.id))
          accessible.push({ ...store, role: invitation.role })
        proStores.set(invitationUser.id, accessible)
      }
    }
    return json(res, 200, invitationDto(invitation))
  }
  const storeInviteRoute = pathname.match(
    /^\/api\/pro\/stores\/([^/]+)\/(invitations|members)$/,
  )
  if (
    storeInviteRoute &&
    (storeInviteRoute[2] === "invitations" || req.method === "POST")
  ) {
    const user = proSessions.get(req.headers.authorization)
    const store =
      user && proStores.get(user.id)?.find((s) => s.id === storeInviteRoute[1])
    if (!store || (store.role && !["OWNER", "MANAGER"].includes(store.role)))
      return apiError(
        res,
        403,
        "ERR_FORBIDDEN",
        "Store permission required",
        pathname,
      )
    if (req.method === "GET")
      return json(
        res,
        200,
        [...storeInvitations.values()]
          .filter((i) => i.storeId === store.id && i.status === "PENDING")
          .map(invitationDto),
      )
    if (req.method === "POST") {
      if (body.type && body.type !== "MANAGER")
        return apiError(
          res,
          400,
          "ERR_BAD_REQUEST",
          "Only Manager may be invited",
          pathname,
        )
      const email = body.email.trim().toLowerCase()
      if (
        store.members?.some((m) => m.email === email) ||
        email === user.email?.toLowerCase()
      )
        return apiError(res, 409, "CONFLICT", "Already a member", pathname)
      const existing = [...storeInvitations.values()].find(
        (i) => i.storeId === store.id && i.email === email,
      )
      if (existing?.status === "PENDING")
        return apiError(
          res,
          409,
          "CONFLICT",
          "Invitation already pending",
          pathname,
        )
      if (existing) storeInvitations.delete(existing.id)
      const invitation = {
        id: randomUUID(),
        storeId: store.id,
        storeName: store.shopName,
        storeSlug: store.slug,
        inviterId: user.id,
        inviterName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        inviterProfileImageKey: user.profileImageKey || null,
        email,
        role: body.type || "MANAGER",
        status: "PENDING",
        createdAt: new Date().toISOString(),
        respondedAt: null,
      }
      storeInvitations.set(invitation.id, invitation)
      for (const [token, recipient] of proSessions)
        if (recipient.email?.toLowerCase() === email)
          invitationNotify(invitation, token, recipient)
      return json(res, 200, invitationDto(invitation))
    }
  }
  const publicStoreRoute = pathname.match(
    /^\/api\/stores\/([^/]+)(\/listings)?$/,
  )
  if (publicStoreRoute && req.method === "GET") {
    const slug = decodeURIComponent(publicStoreRoute[1])
    const store = [...proStores.values()].flat().find((s) => s.slug === slug)
    if (!store)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Store not found",
        pathname,
      )
    if (publicStoreRoute[2]) {
      const items = listings
        .filter((l) => l.storeId === store.id && l.status === "AVAILABLE")
        .map((l) =>
          listingSummary(
            {
              ...l,
              sellerSlug: store.slug,
              sellerName: store.shopName,
              sellerProfileImageKey: store.profileImageKey,
              sellerJoinedDate: store.createdAt,
              sellerLocation: store.includeLocation
                ? [store.address, store.city].filter(Boolean).join(", ")
                : null,
            },
            req.headers.authorization,
          ),
        )
      return json(res, 200, paginated(items, query))
    }
    return json(res, 200, {
      includeOpeningHours: false,
      openingHours: {},
      ...store,
    })
  }
  const storeDetailsRoute = pathname.match(/^\/api\/pro\/stores\/([^/]+)$/)
  if (storeDetailsRoute && storeDetailsRoute[1] !== "current") {
    const user = proSessions.get(req.headers.authorization)
    const store =
      user && proStores.get(user.id)?.find((s) => s.id === storeDetailsRoute[1])
    if (!store || (store.role && !["OWNER", "MANAGER"].includes(store.role)))
      return apiError(
        res,
        403,
        "ERR_FORBIDDEN",
        "Store manager required",
        pathname,
      )
    if (req.method === "DELETE") {
      if (store.role && store.role !== "OWNER")
        return apiError(
          res,
          403,
          "ERR_FORBIDDEN",
          "Store owner required",
          pathname,
        )
      proStores.set(
        user.id,
        proStores.get(user.id).filter((s) => s.id !== store.id),
      )
      for (const [id, invitation] of storeInvitations)
        if (invitation.storeId === store.id) storeInvitations.delete(id)
      for (let index = listings.length - 1; index >= 0; index--) {
        if (listings[index].storeId === store.id) listings.splice(index, 1)
      }
      res.writeHead(204)
      return res.end()
    }
    if (req.method === "PUT") {
      if (store.role && store.role !== "OWNER")
        return apiError(
          res,
          403,
          "ERR_FORBIDDEN",
          "Store owner required",
          pathname,
        )
      Object.assign(store, body, {
        id: store.id,
        ownerId: store.ownerId,
        slug: store.slug,
        role: store.role,
      })
    }
    if (req.method === "GET" || req.method === "PUT") {
      return json(res, 200, {
        includeOpeningHours: false,
        openingHours: {},
        ...store,
      })
    }
  }
  const memberRoute = pathname.match(
    /^\/api\/pro\/stores\/([^/]+)\/members(?:\/([^/]+))?$/,
  )
  if (memberRoute) {
    const owner = proSessions.get(req.headers.authorization)
    const store =
      owner && proStores.get(owner.id)?.find((s) => s.id === memberRoute[1])
    if (!store || (store.role && !["OWNER", "MANAGER"].includes(store.role)))
      return apiError(res, 403, "ERR_FORBIDDEN", "Owner required", pathname)
    store.members ||= [
      {
        userId: owner.id,
        name: "Store owner",
        email: owner.email,
        role: "OWNER",
      },
    ]
    if (req.method === "GET") return json(res, 200, store.members)
    if (req.method === "DELETE") {
      const removed = store.members.find(
        (member) => member.userId === memberRoute[2],
      )
      if (removed?.role === "OWNER")
        return apiError(
          res,
          409,
          "CONFLICT",
          "The owner cannot be removed",
          pathname,
        )
      store.members = store.members.filter((m) => m.userId !== memberRoute[2])
      if (removed) {
        for (const [userId, accessible] of proStores) {
          if (userId === removed.userId)
            proStores.set(
              userId,
              accessible.filter((entry) => entry.id !== store.id),
            )
        }
        notifyStoreUser(removed.userId, "store-member-removed", {
          storeId: store.id,
          storeName: store.shopName,
        })
      }
      res.writeHead(204)
      return res.end()
    }
  }
  const storeImage = pathname.match(
    /^\/api\/pro\/stores\/([^/]+)\/images\/(profile|cover)$/,
  )
  if (storeImage && req.method === "POST") {
    const owner = proSessions.get(req.headers.authorization)
    const store =
      owner && proStores.get(owner.id)?.find((s) => s.id === storeImage[1])
    if (!store)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Store not found",
        pathname,
      )
    if (store.role && store.role !== "OWNER")
      return apiError(
        res,
        403,
        "ERR_FORBIDDEN",
        "Store owner required",
        pathname,
      )
    if (storeImageFailures.get(owner.id) === storeImage[2]) {
      storeImageFailures.delete(owner.id)
      return apiError(
        res,
        503,
        "ERR_INTERNAL_SERVER_ERROR",
        "Upload unavailable",
        pathname,
      )
    }
    store[`${storeImage[2]}ImageKey`] =
      `${owner.id}/stores/${store.id}/${storeImage[2]}/${randomUUID()}.png`
    return json(res, 200, store)
  }
  if (pathname === "/__test/store-images" && req.method === "POST") {
    const owner = proSessions.get(req.headers.authorization)
    if (!owner || owner.accountType !== "PRO")
      return apiError(
        res,
        403,
        "ERR_FORBIDDEN",
        "Pro account required",
        pathname,
      )
    storeImageFailures.set(owner.id, body.kind)
    return json(res, 200, {})
  }

  if (pathname === "/__test/profile-deletion") {
    const token = req.headers.authorization
    if (!token?.startsWith("Bearer profile-delete-test-"))
      return apiError(res, 401, "ERR_UNAUTHORIZED", "Unauthorized", pathname)
    if (req.method === "POST") {
      const state = {
        requests: 0,
        failNext: Boolean(body?.failNext),
        delayMs: body?.delayMs ?? 0,
        deleted: false,
      }
      profileDeletions.set(token, state)
      return json(res, 200, state)
    }
    return json(res, 200, profileDeletions.get(token))
  }

  if (pathname === "/__test/chats" || pathname.startsWith("/api/chats")) {
    const token = req.headers.authorization
    if (!token?.startsWith("Bearer notification-test-"))
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Invalid access token",
        pathname,
      )
    if (route === "POST /__test/chats") {
      chatInboxes.set(token, { ...body, calls: [] })
      return json(res, 200, {})
    }
    const state = chatInboxes.get(token) || {
      chats: [],
      messages: [],
      calls: [],
    }
    if (route === "GET /__test/chats") return json(res, 200, state)
    const sort = (items) =>
      [...items].sort(
        (a, b) =>
          Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
          b.id.localeCompare(a.id),
      )
    const paginate = (items) => {
      const page = Number(query.get("page") || 0)
      const size = Number(query.get("size") || 20)
      return {
        items: items.slice(page * size, (page + 1) * size),
        page,
        size,
        totalElements: items.length,
        totalPages: Math.ceil(items.length / size),
      }
    }
    const summary = (chat) => ({
      ...chat,
      listingCoverAssetKey: chat.listingCoverAssetKey ?? null,
      lastMessage:
        sort(
          state.messages.filter((message) => message.chatId === chat.id),
        )[0] || null,
    })
    if (route === "GET /api/chats") {
      const chats = state.chats
        .map(summary)
        .sort(
          (a, b) =>
            Date.parse(b.lastMessage?.createdAt || b.createdAt) -
              Date.parse(a.lastMessage?.createdAt || a.createdAt) ||
            b.id.localeCompare(a.id),
        )
      return json(res, 200, paginate(chats))
    }
    const match = pathname.match(/^\/api\/chats\/([^/]+)(\/messages)?$/)
    const chat = state.chats.find((item) => item.id === match?.[1])
    if (!chat)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Chat not found",
        pathname,
      )
    if (req.method === "GET")
      return json(
        res,
        200,
        match[2]
          ? paginate(
              sort(
                state.messages.filter((message) => message.chatId === chat.id),
              ),
            )
          : summary(chat),
      )
    if (req.method === "POST" && match[2]) {
      state.calls.push(body)
      if (state.failNext) {
        state.failNext = false
        return apiError(res, 503, "NETWORK_ERROR", "Try again", pathname)
      }
      const message = {
        id: randomUUID(),
        chatId: chat.id,
        senderId: state.senderId,
        content: body.content,
        system: false,
        systemType: null,
        params: null,
        createdAt: new Date().toISOString(),
      }
      state.messages.push(message)
      return json(res, 201, message)
    }
  }

  const newOfferRoute = pathname.match(/^\/api\/listings\/([^/]+)\/offers$/)
  if (newOfferRoute && req.method === "POST") {
    const token = req.headers.authorization
    if (!token)
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Authentication required",
        pathname,
      )
    const listing = findListing(newOfferRoute[1])
    if (!listing)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Listing not found",
        pathname,
      )
    const buyer = proSessions.get(token) || profile
    if (listing.status !== "AVAILABLE")
      return apiError(
        res,
        400,
        "ERR_LISTING_NOT_AVAILABLE",
        "Listing is not available",
        pathname,
      )
    if (listing.userId === buyer.id)
      return apiError(
        res,
        400,
        "ERR_CANNOT_OFFER_ON_OWN_LISTING",
        "Cannot offer on your own listing",
        pathname,
      )
    const state = offerInboxes.get(token) || { items: [], calls: [] }
    if (
      state.items.some(
        (item) =>
          item.direction === "sent" &&
          item.offer.listingId === listing.id &&
          ["PENDING", "ACCEPTED"].includes(item.offer.status),
      )
    )
      return apiError(
        res,
        409,
        "ERR_OFFER_ALREADY_EXISTS",
        "An active offer already exists",
        pathname,
      )
    const offer = {
      id: randomUUID(),
      listingId: listing.id,
      price: Number(body.price),
      deliveryTypes: body.deliveryTypes,
      message: body.message || "",
      status: "PENDING",
      createdAt: new Date().toISOString(),
    }
    state.items.push({
      direction: "sent",
      listingTitle: listing.title,
      listingStatus: listing.status,
      listingDeliveryTypes: listing.contactTypes,
      offer,
    })
    offerInboxes.set(token, state)
    return json(res, 201, offer)
  }

  const offerUpdateRoute = pathname.match(
    /^\/api\/listings\/([^/]+)\/offers\/([^/]+)$/,
  )
  if (offerUpdateRoute && req.method === "PUT") {
    const token = req.headers.authorization
    if (!token)
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Authentication required",
        pathname,
      )
    const [, listingId, offerId] = offerUpdateRoute
    const state = offerInboxes.get(token) || { items: [], calls: [] }
    const item = state.items.find(
      (entry) =>
        entry.offer.id === offerId && entry.offer.listingId === listingId,
    )
    if (!item)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Offer not found",
        pathname,
      )
    if (item.offer.status !== "PENDING")
      return apiError(
        res,
        400,
        "ERR_OFFER_NOT_PENDING",
        "Offer already answered",
        pathname,
      )
    const updatedListing = findListing(listingId)
    if (updatedListing && updatedListing.status !== "AVAILABLE")
      return apiError(
        res,
        400,
        "ERR_LISTING_NOT_AVAILABLE",
        "Listing is not available",
        pathname,
      )
    item.offer.price = Number(body.price)
    item.offer.deliveryTypes = body.deliveryTypes
    item.offer.message = body.message || ""
    return json(res, 200, item.offer)
  }

  if (offerUpdateRoute && req.method === "DELETE") {
    const token = req.headers.authorization
    if (!token)
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Authentication required",
        pathname,
      )
    const [, listingId, offerId] = offerUpdateRoute
    const state = offerInboxes.get(token) || { items: [], calls: [] }
    const index = state.items.findIndex(
      (entry) =>
        entry.offer.id === offerId && entry.offer.listingId === listingId,
    )
    if (index === -1)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Offer not found",
        pathname,
      )
    if (state.items[index].offer.status !== "PENDING")
      return apiError(
        res,
        400,
        "ERR_OFFER_NOT_PENDING",
        "Offer already answered",
        pathname,
      )
    state.items.splice(index, 1)
    res.writeHead(204)
    return res.end()
  }

  const decisionMatch = pathname.match(
    /^\/api\/listings\/([^/]+)\/offers\/([^/]+)\/(accept|refuse)$/,
  )
  if (
    pathname === "/__test/offers" ||
    /^\/api\/offers\/(sent|received)$/.test(pathname) ||
    decisionMatch
  ) {
    const token = req.headers.authorization
    if (
      !token?.startsWith("Bearer notification-test-") &&
      token !== "Bearer mock-access-token"
    ) {
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Invalid access token",
        pathname,
      )
    }
    if (route === "POST /__test/offers") {
      offerInboxes.set(token, {
        items: body.items,
        failNext: body.failNext || false,
        staleNext: body.staleNext || false,
        delay: body.delay || 0,
        calls: [],
      })
      return json(res, 200, {})
    }
    const state = offerInboxes.get(token) || { items: [], calls: [] }
    if (route === "GET /__test/offers") return json(res, 200, state)
    if (req.method === "GET" && pathname.startsWith("/api/offers/")) {
      const direction = pathname.split("/").at(-1)
      return json(
        res,
        200,
        paginated(
          state.items
            .filter((item) => (item.direction || "received") === direction)
            .map((item) => {
              const listing = findListing(item.offer.listingId)
              return listing ? { ...item, listingStatus: listing.status } : item
            }),
          query,
        ),
      )
    }
    if (req.method === "PUT" && decisionMatch) {
      const [, listingId, offerId, action] = decisionMatch
      const item = state.items.find(
        (item) =>
          item.offer.id === offerId && item.offer.listingId === listingId,
      )
      if (!item)
        return apiError(
          res,
          404,
          "ERR_RESOURCE_NOT_FOUND",
          "Offer not found",
          pathname,
        )
      if (action === "accept") {
        const decisionListing = findListing(listingId)
        if (decisionListing && decisionListing.status !== "AVAILABLE")
          return apiError(
            res,
            400,
            "ERR_LISTING_NOT_AVAILABLE",
            "Listing is not available",
            pathname,
          )
      }
      if (item.direction === "sent")
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Only the owner can respond",
          pathname,
        )
      state.calls.push({ listingId, offerId, action })
      if (state.delay)
        await new Promise((resolve) => setTimeout(resolve, state.delay))
      if (state.failNext) {
        state.failNext = false
        return apiError(
          res,
          500,
          "ERR_INTERNAL_SERVER_ERROR",
          "Try again",
          pathname,
        )
      }
      if (state.staleNext) {
        state.staleNext = false
        item.offer.status = "ACCEPTED"
        return apiError(
          res,
          400,
          "ERR_OFFER_NOT_PENDING",
          "Offer already answered",
          pathname,
        )
      }
      const status = action === "accept" ? "ACCEPTED" : "REFUSED"
      if (item.offer.status === status) return json(res, 200, item.offer)
      if (item.offer.status !== "PENDING") {
        return apiError(
          res,
          400,
          "ERR_OFFER_NOT_PENDING",
          "Offer already answered",
          pathname,
        )
      }
      item.offer.status = status
      return json(res, 200, item.offer)
    }
  }

  if (
    pathname === "/__test/notifications" ||
    pathname.startsWith("/api/notifications")
  ) {
    const token = req.headers.authorization
    if (
      !token ||
      (!["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
        token,
      ) &&
        !token.startsWith("Bearer notification-test-") &&
        !token.startsWith("Bearer profile-delete-test-") &&
        !proSessions.has(token))
    ) {
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Invalid access token",
        pathname,
      )
    }
    const inbox = notificationInboxes.get(token) || []
    if (route === "POST /__test/notifications") {
      notificationInboxes.set(token, body)
      return json(res, 200, {})
    }
    if (route === "GET /api/notifications") {
      const page = Number(query.get("page") || 0)
      const size = Number(query.get("size") || 20)
      const unread = inbox.filter((item) => !item.readAt)
      const items = (
        query.get("unreadOnly") === "true" ? unread : [...inbox]
      ).sort(
        (a, b) =>
          Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
          b.id.localeCompare(a.id),
      )
      return json(res, 200, {
        items: items.slice(page * size, (page + 1) * size),
        page,
        size,
        totalElements: items.length,
        totalPages: Math.ceil(items.length / size),
      })
    }
    if (route === "GET /api/notifications/unread-offers")
      return json(
        res,
        200,
        inbox
          .filter((item) => !item.readAt && item.type === "offer-sent")
          .map((item) => ({
            id: item.id,
            offerId:
              typeof item.payload.offerId === "string"
                ? item.payload.offerId
                : null,
          })),
      )
    if (route === "GET /api/notifications/unread-count")
      return json(res, 200, {
        unreadCount: inbox.filter((item) => !item.readAt).length,
      })
    if (route === "PUT /api/notifications/read-all") {
      for (const item of inbox) item.readAt ||= new Date().toISOString()
      res.writeHead(204)
      return res.end()
    }
    const read = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/)
    if (read && req.method === "PUT") {
      const item = inbox.find((item) => item.id === read[1])
      if (!item)
        return apiError(
          res,
          404,
          "NOT_FOUND",
          "Notification not found",
          pathname,
        )
      item.readAt ||= new Date().toISOString()
      return json(res, 200, item)
    }
  }

  const publicUserMatch = pathname.match(/^\/api\/users\/([^/]+)(\/listings)?$/)
  if (publicUserMatch && req.method === "GET") {
    const identifier = decodeURIComponent(publicUserMatch[1])
    const seller = listings.find(
      (item) => item.userId === identifier || item.sellerSlug === identifier,
    )
    const user =
      identifier === profile.id || identifier === profile.slug
        ? profile
        : seller
          ? {
              id: seller.userId,
              slug: seller.sellerSlug,
              firstName: seller.sellerFirstName ?? "",
              lastName: seller.sellerLastName ?? "",
              profileImageKey: seller.sellerProfileImageKey ?? null,
              cityName: seller.sellerCity ?? null,
            }
          : null
    const id = user?.id
    if (!user)
      return apiError(res, 404, "NOT_FOUND", "User not found", pathname)
    if (!publicUserMatch[2])
      return json(res, 200, {
        id: user.id,
        slug: user.slug,
        firstName: user.firstName,
        lastName: user.lastName,
        city: user.cityName ?? null,
        profileImageKey: user.profileImageKey ?? null,
        joinedAt: "2024-03-15T12:00:00Z",
      })
    return json(
      res,
      200,
      paginated(
        listings
          .filter((item) => item.userId === id && item.status === "AVAILABLE")
          .sort(
            (a, b) =>
              (b.createdAt ?? "").localeCompare(a.createdAt ?? "") ||
              b.id.localeCompare(a.id),
          )
          .map((listing) => listingSummary(listing, req.headers.authorization)),
        query,
      ),
    )
  }

  const favoriteMatch = pathname.match(/^\/api\/listings\/([^/]+)\/favorite$/)
  const listsFavorites = route === "GET /api/listings/favorites"
  const favoriteStats = route === "GET /__test/favorites"
  if (
    listsFavorites ||
    favoriteStats ||
    (favoriteMatch && ["POST", "DELETE"].includes(req.method))
  ) {
    if (
      !["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
        req.headers.authorization,
      ) &&
      !req.headers.authorization?.startsWith("Bearer notification-test-") &&
      !proSessions.has(req.headers.authorization)
    ) {
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Invalid access token",
        pathname,
      )
    }

    // Refreshed tokens belong to the same fixture account; synthetic tokens
    // identify separate accounts so parallel tests cannot share favorites.
    const account =
      req.headers.authorization === "Bearer refreshed-access-token"
        ? "Bearer mock-access-token"
        : req.headers.authorization
    if (!favoriteIdsByAccount.has(account))
      favoriteIdsByAccount.set(account, new Set())
    const favoriteIds = favoriteIdsByAccount.get(account)
    if (!favoriteReadCalls.has(account)) favoriteReadCalls.set(account, [])
    if (favoriteStats)
      return json(res, 200, { calls: favoriteReadCalls.get(account) })
    if (listsFavorites) favoriteReadCalls.get(account).push({
        path: pathname,
        listingIds: query.get("listingIds")?.split(",") || [],
        storeId: req.headers["x-store-id"] || null,
      })

    if (listsFavorites) {
      const ids = query.get("listingIds")?.split(",")
      const saved = [...favoriteIds]
        .reverse()
        .map(findListing)
        .filter(
          (listing) =>
            listing &&
            ["AVAILABLE", "SOLD"].includes(listing.status) &&
            (!ids || ids.includes(listing.id)),
        )
      return json(
        res,
        200,
        paginated(
          saved.map((listing) =>
            listingSummary(listing, req.headers.authorization),
          ),
          query,
        ),
      )
    }

    const id = favoriteMatch[1]
    const favoriteListing = findListing(id)
    if (!favoriteListing) {
      return apiError(res, 404, "NOT_FOUND", "Listing not found", pathname)
    }
    if (req.method === "POST" && favoriteListing.status === "SOLD") {
      return apiError(
        res,
        400,
        "ERR_LISTING_NOT_AVAILABLE",
        "Listing is not available",
        pathname,
      )
    }

    if (req.method === "POST") {
      favoriteIds.add(id)
    } else {
      favoriteIds.delete(id)
    }
    res.writeHead(200)
    return res.end()
  }

  switch (route) {
    case "GET /healthz":
      return json(res, 200, { ok: true })

    case "POST /api/auth/login": {
      if (body?.email === "service-error@example.com")
        return apiError(
          res,
          500,
          "ERR_INTERNAL_SERVER_ERROR",
          "Provider unavailable",
          pathname,
        )
      const account = authAccounts.get(body?.email?.toLowerCase())
      if (
        (body?.email === testUser.email &&
          body?.password === testUser.password) ||
        (account?.verified && body?.password === account.password)
      ) {
        const proToken = account ? `account-${account.id}` : null
        if (proToken)
          proSessions.set(`Bearer ${proToken}`, {
            ...profile,
            ...account,
            id: account.id,
            email: body.email.toLowerCase(),
          })
        return json(res, 200, {
          accessToken: proToken || "mock-access-token",
          refreshToken: "mock-refresh-token",
          idToken: "mock-id-token",
          expiresIn: 3600,
          tokenType: "Bearer",
        })
      }
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Invalid credentials",
        "/api/auth/login",
      )
    }

    case "POST /api/auth/refresh":
      if (body?.refreshToken !== "mock-refresh-token") {
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Invalid refresh token",
          pathname,
        )
      }
      return json(res, 200, {
        accessToken: "refreshed-access-token",
        idToken: "refreshed-id-token",
        refreshToken: null,
        expiresIn: 3600,
        tokenType: "Bearer",
      })

    case "POST /api/auth/confirm-email":
      if (body?.pin !== "012345")
        return apiError(
          res,
          400,
          "ERR_INVALID_VERIFICATION_PIN",
          "Invalid or expired PIN",
          pathname,
        )
      if (authAccounts.has(body?.email?.toLowerCase()))
        authAccounts.get(body.email.toLowerCase()).verified = true
      return json(res, 200, "Email verified")

    case "POST /api/auth/resend-confirmation":
      return json(res, 200, "Confirmation sent")

    case "POST /api/auth/signup": {
      if (body?.email === "service-error@example.com")
        return apiError(
          res,
          500,
          "ERR_INTERNAL_SERVER_ERROR",
          "Provider unavailable",
          pathname,
        )
      const email = body.email.trim().toLowerCase()
      if (authAccounts.has(email) || email === testUser.email) {
        return apiError(
          res,
          400,
          "ERR_EMAIL_ALREADY_ASSOCIATED_WITH_ANOTHER_ACCOUNT",
          "This email is already associated with an account.",
          pathname,
        )
      }
      if (!/^\S{8,256}$/.test(body?.password ?? "")) {
        return apiError(
          res,
          400,
          "ERR_PASSWORD_POLICY",
          "Password did not conform with policy: Password must be at least 8 characters",
          pathname,
        )
      }
      const city =
        body.cityId == null
          ? null
          : cities.find((city) => city.id === body.cityId)
      if (body.cityId != null && !city)
        return apiError(
          res,
          404,
          "ERR_RESOURCE_NOT_FOUND",
          "City not found",
          pathname,
        )
      authAccounts.set(email, {
        id: randomUUID(),
        firstName: body.firstName || "",
        lastName: body.lastName || "",
        profileImageKey: null,
        accountType: body.accountType ?? "REGULAR",
        password: body.password,
        verified: false,
        cityId: city?.id ?? null,
        gender: body.gender ?? null,
      })
      return json(res, 200, "Registration successful")
    }

    case "GET /__test/signup-city":
      return json(res, 200, {
        cityId: authAccounts.get(query.get("email"))?.cityId ?? null,
        gender: authAccounts.get(query.get("email"))?.gender ?? null,
      })

    case "GET /__test/password-reset":
      return json(res, 200, resetPins.get(query.get("email")) ?? null)

    case "PUT /__test/password-reset": {
      const pin = resetPins.get(query.get("email"))
      if (pin) {
        pin.createdAt = Date.now() - 61000
        if (body?.expired) pin.expiresAt = Date.now() - 1
      }
      return json(res, 200, { ok: true })
    }

    case "POST /api/auth/forgot-password": {
      const email = body?.email?.trim().toLowerCase()
      const account =
        authAccounts.get(email) ??
        (email === testUser.email
          ? { verified: true, password: testUser.password }
          : undefined)
      if (!account)
        return apiError(
          res,
          400,
          "ERR_EMAIL_NOT_FOUND",
          "Your email wasn't found.",
          pathname,
        )
      const previous = resetPins.get(email)
      if (
        account?.verified &&
        (!previous || previous.createdAt + 60000 <= Date.now())
      ) {
        resetPins.set(email, {
          pin: String(++resetPinSequence),
          createdAt: Date.now(),
          expiresAt: Date.now() + 600000,
          attempts: 0,
        })
      }
      return json(
        res,
        200,
        "If an eligible account exists, a password reset PIN has been sent.",
      )
    }

    case "POST /api/auth/reset-password": {
      const email = body?.email?.trim().toLowerCase()
      if (!authAccounts.has(email) && email !== testUser.email)
        return apiError(
          res,
          400,
          "ERR_EMAIL_NOT_FOUND",
          "Your email wasn't found.",
          pathname,
        )
      const pin = resetPins.get(email)
      if (
        !pin ||
        pin.expiresAt <= Date.now() ||
        pin.attempts >= 5 ||
        body?.pin !== pin.pin
      ) {
        if (pin) pin.attempts++
        return apiError(
          res,
          400,
          "ERR_INVALID_RESET_PIN",
          "Invalid or expired reset PIN",
          pathname,
        )
      }
      if (!/^\S{8,256}$/.test(body?.newPassword ?? "")) {
        return apiError(
          res,
          400,
          "ERR_PASSWORD_POLICY",
          "Invalid password",
          pathname,
        )
      }
      if (authAccounts.has(email))
        authAccounts.get(email).password = body.newPassword
      else testUser.password = body.newPassword
      resetPins.delete(email)
      return json(
        res,
        200,
        "Password reset. Please sign in with your new password.",
      )
    }

    case "GET /api/pro/stores": {
      const owner = proSessions.get(req.headers.authorization)
      return json(
        res,
        200,
        owner
          ? (proStores.get(owner.id) || []).map((s) => ({
              ...s,
              role: s.role || "OWNER",
            }))
          : [],
      )
    }
    case "POST /api/pro/stores": {
      const owner = proSessions.get(req.headers.authorization)
      if (!owner || owner.accountType !== "PRO")
        return apiError(
          res,
          403,
          "ERR_FORBIDDEN",
          "Pro account required",
          pathname,
        )
      const store = {
        ...body,
        description: body.description?.trim() || null,
        phone: body.phone?.trim() || null,
        address: body.includeLocation ? body.address?.trim() || null : null,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        ownerId: owner.id,
        role: "OWNER",
        slug: `shop-${randomUUID()}`,
        profileImageKey: null,
        coverImageKey: null,
      }
      proStores.set(owner.id, [...(proStores.get(owner.id) || []), store])
      return json(res, 201, store)
    }
    case "GET /api/pro/stores/current": {
      const owner = proSessions.get(req.headers.authorization)
      const store =
        owner &&
        proStores.get(owner.id)?.find((s) => s.id === req.headers["x-store-id"])
      if (!store)
        return apiError(
          res,
          403,
          "ERR_FORBIDDEN",
          "Invalid selection",
          pathname,
        )
      return json(res, 200, store)
    }
    case "POST /api/profile/upgrade-to-pro": {
      const user = proSessions.get(req.headers.authorization)
      if (!user)
        return apiError(res, 401, "ERR_UNAUTHORIZED", "Unauthorized", pathname)
      if (user.upgradeFailNext) {
        user.upgradeFailNext = false
        return apiError(
          res,
          503,
          "ERR_SERVICE_UNAVAILABLE",
          "Please try again",
          pathname,
        )
      }
      user.accountType = "PRO"
      return json(res, 200, user)
    }
    case "GET /api/profile":
      if (proSessions.has(req.headers.authorization))
        return json(res, 200, proSessions.get(req.headers.authorization))
      if (profileDeletions.get(req.headers.authorization)?.deleted) {
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Account deleted",
          pathname,
        )
      }
      if (
        !["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
          req.headers.authorization,
        ) &&
        !req.headers.authorization?.startsWith("Bearer notification-test-") &&
        !req.headers.authorization?.startsWith("Bearer profile-delete-test-") &&
        !req.headers.authorization?.startsWith("Bearer profile-city-test-")
      ) {
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Invalid access token",
          pathname,
        )
      }
      return json(res, 200, {
        ...profile,
        ...profileUpdates.get(req.headers.authorization),
        profileImageKey: profileImages.get(req.headers.authorization) ?? null,
        id: chatInboxes.get(req.headers.authorization)?.senderId || profile.id,
      })

    case "DELETE /api/profile": {
      const state = profileDeletions.get(req.headers.authorization)
      if (!state || state.deleted)
        return apiError(res, 401, "ERR_UNAUTHORIZED", "Unauthorized", pathname)
      state.requests++
      if (state.delayMs)
        await new Promise((resolve) => setTimeout(resolve, state.delayMs))
      if (state.failNext) {
        state.failNext = false
        return apiError(
          res,
          503,
          "ERR_SERVICE_UNAVAILABLE",
          "Could not delete account",
          pathname,
        )
      }
      state.deleted = true
      res.writeHead(204)
      return res.end()
    }

    case "POST /api/profile/image": {
      if (!req.headers.authorization)
        return apiError(res, 401, "ERR_UNAUTHORIZED", "Unauthorized", pathname)
      if (typeof body !== "string" || !body.includes('name="image"'))
        return apiError(res, 400, "ERR_BAD_REQUEST", "Missing image", pathname)
      if (body.includes('filename="fail.png"'))
        return apiError(
          res,
          503,
          "ERR_STORAGE",
          "Storage unavailable",
          pathname,
        )
      const key = `00000000-0000-4000-8000-000000000001/profile/${randomUUID()}.png`
      profileImages.set(req.headers.authorization, key)
      return json(res, 200, { ...profile, profileImageKey: key })
    }

    case "PUT /api/profile": {
      const updated = {
        ...profile,
        ...profileUpdates.get(req.headers.authorization),
        ...(typeof body === "object" && body ? body : {}),
        id: profile.id,
        email: profile.email,
      }
      if (Object.hasOwn(body ?? {}, "cityId")) {
        const city = cities.find((city) => city.id === body.cityId)
        if (body.cityId !== null && !city)
          return apiError(
            res,
            404,
            "ERR_RESOURCE_NOT_FOUND",
            "City not found",
            pathname,
          )
        updated.cityId = city?.id ?? null
        updated.cityName = city?.name ?? null
      }
      if (body?.city)
        return apiError(res, 400, "ERR_BAD_REQUEST", "Use cityId", pathname)
      profileUpdates.set(req.headers.authorization, updated)
      return json(res, 200, updated)
    }

    case "GET /api/profile/onboarding-status":
      return json(res, 200, {
        accountCreated: true,
        additionalDataAdded: true,
        preferencesAdded: true,
        publishedSomething: false,
      })

    case "GET /api/profile/preferences":
      return json(res, 200, { categoryIds: ["c1", "c11"], gender: null })

    case "POST /api/profile/preferences":
      res.writeHead(204)
      return res.end()

    case "GET /api/categories":
      return json(res, 200, categories)

    case "GET /api/categories/groups":
      return json(res, 200, categoryGroups)

    case "GET /api/cities":
      return json(res, 200, cities)

    case "GET /api/sizes":
      return json(res, 200, sizes)

    case "GET /api/listings/pending": {
      if (
        !["Bearer mock-access-token", "Bearer refreshed-access-token"].includes(
          req.headers.authorization,
        ) &&
        !req.headers.authorization?.startsWith("Bearer notification-test-") &&
        !proSessions.has(req.headers.authorization)
      ) {
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Invalid access token",
          pathname,
        )
      }

      const page = Number(query.get("page") ?? "0")
      const size = Number(query.get("size") ?? "20")
      const pendingListings = [
        {
          ...listings[0],
          id: "00000000-0000-4000-8000-000000000099",
          title: "Veste en cours de traitement",
          status: "PENDING",
        },
      ]
      return json(
        res,
        200,
        paginated(
          [
            ...pendingListings,
            ...listings.filter(
              (listing) =>
                listing.userId === profile.id &&
                ["PENDING", "AWAITING_ASSETS", "REJECTED_CONTENT"].includes(
                  listing.status,
                ),
            ),
          ].map((listing) =>
            listingSummary(listing, req.headers.authorization),
          ),
          query,
        ),
      )
    }

    case "GET /api/listings/search": {
      const page = Number(query.get("page") ?? "0")
      const size = Number(query.get("size") ?? "20")
      const term = (query.get("query") ?? "").trim().toLowerCase()
      const selected = (key) =>
        query
          .getAll(key)
          .flatMap((value) => value.split(","))
          .filter(Boolean)
      const colors = selected("colors").map((color) =>
        color.trim().toLowerCase(),
      )
      const cityIds = selected("cityIds")
      const sizeIds = selected("sizeIds")
      const contactTypes = selected("contactTypes")
      const categoryId = query.get("categoryId")
      const category = findCategory(categories, categoryId)
      const categoryIds =
        category && query.get("includeSubcategories") === "true"
          ? categoryTreeIds(category)
          : [categoryId]
      const conditions = selected("conditions")
      const minPrice = Number(query.get("minPrice") ?? 0)
      const maxPrice = Number(query.get("maxPrice") ?? Infinity)
      const matches = listings.filter(
        (listing) =>
          listing.status === "AVAILABLE" &&
          `${listing.title} ${listing.description ?? ""}`
            .toLowerCase()
            .includes(term) &&
          (!colors.length ||
            listing.colors?.some((color) =>
              colors.includes(color.toLowerCase()),
            )) &&
          (!cityIds.length ||
            cityIds.some((id) => listing.cityIds.includes(id))) &&
          (!categoryId || categoryIds.includes(listing.categoryId)) &&
          (!conditions.length || conditions.includes(listing.condition)) &&
          (!sizeIds.length ||
            sizeIds.some((id) => listing.sizeIds?.includes(id))) &&
          (!contactTypes.length ||
            contactTypes.some((type) => listing.contactTypes.includes(type))) &&
          listing.price >= minPrice &&
          listing.price <= maxPrice,
      )
      return json(
        res,
        200,
        paginated(
          matches.map((listing) =>
            listingSummary(listing, req.headers.authorization),
          ),
          query,
        ),
      )
    }

    case "GET /api/listings/mine": {
      if (!req.headers.authorization)
        return apiError(
          res,
          401,
          "ERR_UNAUTHORIZED",
          "Authentication required",
          pathname,
        )
      const status = query.get("status")
      const actor = mockActor(req) || profile
      const selectedStoreId = req.headers["x-store-id"] || null
      return json(
        res,
        200,
        paginated(
          listings
            .filter(
              (listing) =>
                (selectedStoreId
                  ? listing.storeId === selectedStoreId
                  : !listing.storeId && listing.userId === actor.id) &&
                (!status || listing.status === status),
            )
            .map((listing) =>
              listingSummary(listing, req.headers.authorization),
            ),
          query,
        ),
      )
    }

    case "GET /api/listings/latest":
    case "GET /api/listings": {
      return json(
        res,
        200,
        paginated(
          listings
            .filter((listing) => listing.status === "AVAILABLE")
            .map((listing) =>
              listingSummary(listing, req.headers.authorization),
            ),
          query,
        ),
      )
    }

    case "POST /api/listings": {
      const input = typeof body === "object" && body ? body : {}
      const listing = {
        id: randomUUID(),
        title: input.title ?? "Untitled",
        description: input.description ?? null,
        price: input.price ?? 0,
        colors: input.colors ?? null,
        contactTypes: input.contactTypes ?? ["DELIVERY"],
        condition: input.condition ?? "GOOD",
        status: input.status ?? "AVAILABLE",
        quantity: input.quantity ?? 1,
        cityIds:
          input.cityIds ??
          (Array.isArray(input.cities) ? input.cities.map((c) => c.id) : []),
        categoryId: input.categoryId ?? input.category?.id ?? "c1",
        cityNames: (input.cityIds ?? [])
          .map((id) => cityNames[id])
          .filter(Boolean),
        categoryCode:
          categoryCodes[input.categoryId ?? input.category?.id] ?? null,
        categorySlug:
          findCategory(categories, input.categoryId ?? input.category?.id)
            ?.slug ?? null,
        sizeIds:
          input.sizeIds ??
          (Array.isArray(input.sizes) ? input.sizes.map((s) => s.id) : []),
        sizeNames: (input.sizeIds ?? [])
          .map((id) => sizeNames[id])
          .filter(Boolean),
        userId: proSessions.get(req.headers.authorization)?.id ?? profile.id,
        storeId: req.headers["x-store-id"] || null,
      }
      listings.push(listing)
      return json(res, 200, {
        ...listing,
        liked: isLiked(listing, req.headers.authorization),
      })
    }

    default:
      break
  }

  const relatedControl = pathname.match(/^\/__test\/listing-related\/([^/]+)$/)
  if (relatedControl && req.method === "POST") {
    listingRelatedControls.set(relatedControl[1], body)
    return json(res, 200, {})
  }

  const relatedMatch = pathname.match(
    /^\/api\/listings\/([^/]+)\/(suggestions|publisher-listings)$/,
  )
  if (relatedMatch && req.method === "GET") {
    const source = findListing(decodeURIComponent(relatedMatch[1]))
    if (!source || source.status !== "AVAILABLE")
      return apiError(res, 404, "NOT_FOUND", "Listing not found", pathname)
    const page = Number(query.get("page") ?? "0")
    const size = Number(query.get("size") ?? "4")
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 24
    )
      return apiError(res, 400, "BAD_REQUEST", "Invalid pagination", pathname)
    const control = listingRelatedControls.get(source.id)?.[relatedMatch[2]]
    if (control?.delayMs)
      await new Promise((resolve) => setTimeout(resolve, control.delayMs))
    if (control?.failuresRemaining > 0 && (control.failPage ?? 0) === page) {
      control.failuresRemaining--
      return apiError(res, 503, "UNAVAILABLE", "Temporary failure", pathname)
    }
    const sharedCity = (item) =>
      (item.cityIds ?? []).some((id) => (source.cityIds ?? []).includes(id))
    const tier = (item) =>
      item.categoryId === source.categoryId
        ? similarity(item) >= 0.3
          ? sharedCity(item)
            ? 0
            : 1
          : sharedCity(item)
            ? 2
            : 3
        : 4
    const trigrams = (title) =>
      new Set(
        (
          title
            .toLowerCase()
            .replace(/\b(t[- ]?shirts?|tees?)\b/g, "tshirt")
            .match(/[\p{L}\p{N}]+/gu) ?? []
        ).flatMap((word) => {
          const chars = [...`  ${word} `]
          return chars
            .slice(0, -2)
            .map((_, index) => chars.slice(index, index + 3).join(""))
        }),
      )
    const sourceTrigrams = trigrams(source.title)
    const similarity = (item) => {
      const other = trigrams(item.title)
      const common = [...other].filter((word) =>
        sourceTrigrams.has(word),
      ).length
      return common / (sourceTrigrams.size + other.size - common || 1)
    }
    const newest = (a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? "") ||
      b.id.localeCompare(a.id)
    const publisherCounts = new Map()
    const candidates = listings
      .filter((item) => item.id !== source.id && item.status === "AVAILABLE")
      .filter((item) =>
        relatedMatch[2] === "publisher-listings"
          ? item.userId === source.userId
          : item.categoryId === source.categoryId || sharedCity(item),
      )
      .sort((a, b) =>
        relatedMatch[2] === "publisher-listings"
          ? newest(a, b)
          : tier(a) - tier(b) || similarity(b) - similarity(a) || newest(a, b),
      )
      .filter((item) => {
        if (relatedMatch[2] === "publisher-listings") return true
        const count = publisherCounts.get(item.userId) ?? 0
        if (count >= 2) return false
        publisherCounts.set(item.userId, count + 1)
        return true
      })
    const items = candidates
      .slice(page * size, (page + 1) * size)
      .map((listing) => listingSummary(listing, req.headers.authorization))
    return json(res, 200, {
      items,
      page,
      size,
      totalElements: candidates.length,
      totalPages: Math.ceil(candidates.length / size),
    })
  }

  const soldMatch = pathname.match(/^\/api\/listings\/([^/]+)\/sold$/)
  if (soldMatch && ["POST", "DELETE"].includes(req.method)) {
    const token = req.headers.authorization
    if (!token)
      return apiError(
        res,
        401,
        "ERR_UNAUTHORIZED",
        "Authentication required",
        pathname,
      )
    const listing = findListing(decodeURIComponent(soldMatch[1]))
    if (!listing)
      return apiError(
        res,
        404,
        "ERR_RESOURCE_NOT_FOUND",
        "Listing not found",
        pathname,
      )
    const actor = mockActor(req)
    const selectedStoreId = req.headers["x-store-id"] || null
    const owns = Boolean(
      actor &&
        (selectedStoreId
          ? listing.storeId === selectedStoreId
          : !listing.storeId && listing.userId === actor.id),
    )
    if (!owns)
      return apiError(
        res,
        403,
        "ERR_FORBIDDEN",
        "Unauthorized listing action",
        pathname,
      )
    const targetStatus = req.method === "POST" ? "SOLD" : "AVAILABLE"
    const allowedStatus = req.method === "POST" ? "AVAILABLE" : "SOLD"
    if (listing.status !== targetStatus) {
      if (listing.status !== allowedStatus)
        return apiError(
          res,
          400,
          "ERR_LISTING_NOT_AVAILABLE",
          "Listing is not available",
          pathname,
        )
      listing.status = targetStatus
    }
    return json(res, 200, {
      ...listing,
      liked: isLiked(listing, token),
    })
  }

  const listingMatch = pathname.match(/^\/api\/listings\/([^/]+)$/)
  if (listingMatch) {
    const id = decodeURIComponent(listingMatch[1])
    const listing = findListing(id)

    if (req.method === "GET") {
      if (!listing) {
        return apiError(res, 404, "NOT_FOUND", "Listing not found", pathname)
      }
      return json(res, 200, {
        ...listing,
        liked: isLiked(listing, req.headers.authorization),
      })
    }

    if (req.method === "PUT") {
      if (!listing) {
        return apiError(res, 404, "NOT_FOUND", "Listing not found", pathname)
      }
      const input = typeof body === "object" && body ? body : {}
      const updated = {
        ...listing,
        ...input,
        id: listing.id,
        cityIds:
          input.cityIds ??
          (Array.isArray(input.cities)
            ? input.cities.map((c) => c.id)
            : listing.cityIds),
        categoryId:
          input.categoryId ?? input.category?.id ?? listing.categoryId,
        sizeIds:
          input.sizeIds ??
          (Array.isArray(input.sizes)
            ? input.sizes.map((s) => s.id)
            : listing.sizeIds),
      }
      delete updated.category
      delete updated.cities
      delete updated.sizes
      Object.assign(listing, updated)
      return json(res, 200, {
        ...listing,
        liked: isLiked(listing, req.headers.authorization),
      })
    }

    if (req.method === "DELETE") {
      const index = listings.findIndex((l) => l.id === id)
      if (index === -1) {
        return apiError(res, 404, "NOT_FOUND", "Listing not found", pathname)
      }
      listings.splice(index, 1)
      for (const ids of favoriteIdsByAccount.values()) ids.delete(id)
      res.writeHead(204)
      return res.end()
    }
  }

  return apiError(res, 404, "NOT_FOUND", `No mock route for ${route}`, pathname)
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`)
  handle(req, res, url.pathname, url.searchParams).catch((error) => {
    // Never crash the mock; surface JSON errors that match the backend shape.
    console.error("[mock-backend] unhandled error:", error)
    if (!res.headersSent) {
      apiError(res, 500, "MOCK_ERROR", "Mock backend error", url.pathname)
    } else {
      res.end()
    }
  })
})

// Node's default keepAliveTimeout (5s) lets the server close an idle
// keep-alive socket right before a client (Next's fetch) reuses it, which
// surfaces as sporadic ECONNRESET in the client. Keep sockets open longer
// than any realistic test idle gap, and headersTimeout above that.
server.keepAliveTimeout = 90_000
server.headersTimeout = 95_000

server.listen(PORT, () => {
  console.log(`[mock-backend] listening on http://localhost:${PORT}`)
})
