# API Layer

```
src/lib/api/
├── request.ts        # Server-only HTTP client
├── call.ts           # Client-side wrapper
├── action-result.ts  # ActionResult<T> type
├── errors.ts         # Error utilities
├── schemas.ts        # Domain shapes and enums
└── index.ts          # Endpoint definitions
```

## `request.ts` (server-only)

- Resolves base URL from `API_URL` → `NEXT_PUBLIC_API_URL` → `http://localhost:8080`.
- Attaches `Authorization: Bearer <token>` from `AUTH_TOKEN_COOKIE` when `includeAuth` is true.
- On 401: deletes all auth cookies, throws `ApiError`.
- Logs every request/response as a single structured line (`API_REQUEST`), level `INFO`/`WARN`/`ERROR`.
- Returns typed `T`; handles JSON, text, and 204 No Content.

## `call.ts` (client)

Wraps `request()` for use in Client Components. Handles 401 (shows re-login prompt if the user was authenticated), and supports `critical: true` to navigate to `/500` on failure. Per-error-code overrides suppress the default toast/redirect for handled codes.

## `index.ts`

All endpoint functions are defined here and re-exported through `src/lib/api.ts`. Add new endpoints here, typed with `request<T>()`.

## `schemas.ts`

Domain enums and shapes (listing statuses, contact modes, offer directions, etc.). Use these as the source of truth for domain values — don't hardcode string literals elsewhere.

## `ActionResult<T>`

```
{ ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> }
```

Used by all server actions. See [ACTIONS.md](../modules/ACTIONS.md).

## Public catalog caching

Categories, cities, sizes and category groups use `src/lib/api/catalog.ts` to
cache successful public results in Next.js for one hour, tagged `metadata`.
The cache key includes the API origin, endpoint and catalog contract. Backend
requests run only on cache misses/revalidation and retain a fresh `X-Request-Id`;
per-request headers are generated inside the cached callback, outside its key.
Failures are handled by the action boundary rather than stored as cached results.
These reads never include authentication or store context.

Browser catalog reads use independent public GETs at `/api/catalog/{resource}`
for `categories`, `cities`, `sizes` and `category-groups`. This avoids the browser
Server Action queue, and each result is cached independently. Header category
navigation and category filter controls wait only for categories; city/size
controls become available when their own results arrive. Full-catalog callers
may explicitly use `getStaticData`, which composes the independent readers.

Each resource stores `{ fetchedAt, data }` in localStorage under
`vestyy:catalog:{resource}:v1`, with a matching timestamp cookie named
`vestyy_catalog_{resource}_fetched_at` (hyphens become underscores in cookie names).
Entries expire after three hours and an open tab schedules a refresh at expiry.
A missing/mismatched cookie, missing/corrupt payload, invalid schema or expired
timestamp triggers a new read and recreates both records after success. Cookies
use Path=/, SameSite=Lax, a three-hour Max-Age and Secure on HTTPS. They track
public catalog freshness only, never identity. Unavailable browser storage falls
back to in-memory caching. Concurrent readers of the same resource share the
pending request and failed reads remain retryable.

Catalog query functions expose stable synchronous snapshots and subscriptions.
`useApiQuery` reads these through `useSyncExternalStore`: a fresh browser cache
provides data immediately on client mounts and suppresses catalog skeletons while
its async read settles. The server/hydration snapshot remains empty because
localStorage is browser-only; initial server HTML can still contain skeletons.
Scheduled refreshes notify mounted consumers so updated catalog data appears.

## Account identity and session bootstrap

`AccountIdentityProvider` shares one `/api/account/identity` GET between the header
and Faro. The endpoint reads the authenticated personal profile and, when selected,
the authorized current store in parallel. It returns only the header display fields
and normalized telemetry IDs. Backend calls retain request IDs; personal profile
reads omit store context. The response is `private, no-store`, and the browser
keeps it only in the mounted provider. Auth/store changes immediately invalidate
it; old asynchronous results cannot restore a previous identity. In-flight reads
are shared across effect replays. Failed reads expose a header retry.

Server `readAccountIdentity` uses React's request-scoped cache, never a shared
cross-user cache. Existing header/telemetry actions delegate to that same reader.
`useApiQuery` waits for session readiness except for explicitly session-independent
public catalog queries. Session bootstrap always renders page content and refreshes
viewer data after successful cookie renewal. Initial server listing actions may
explicitly defer missing-token refresh for their public reads; subsequent browser
reads retain normal refresh behavior. Authenticated listing reads remain uncached.
