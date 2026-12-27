<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Loading states

Use `src/components/shared/Spinner.tsx` for loading indicators and the shared `Button` component’s `loading` prop for pending buttons. Do not display “Loading…” or other progress text as a loading indicator. Keep translated loading descriptions in accessible labels only.

## Project context and agent sync

- Frontend observability uses Vercel Analytics, Speed Insights and the existing `@vercel/otel`
  server instrumentation alongside production Grafana Faro (80% session sampling).
  Browser app `vestyy-web-app` and server `vestyy-nextjs-server` share namespace
  `vestyy` with the backend. Matched page responses carry active trace context in
  `Server-Timing`. See `doc/observability.md` for OTLP export and graph prerequisites.
  User/store IDs enrich application logs and new spans through invocation/API-call
  OTel context, never process-wide server state. Token subjects are correlation
  hints only; backend authorization remains authoritative. Browser Faro identity
  comes from authenticated profile/store reads and resets on auth changes. Keep
  identity off server metric labels and preserve personal/store API separation.
- In the combined Vestyy workspace, read `../AGENTS.md` for the current cross-repository contracts. Read `doc/business.md`, `doc/testing.md` and `doc/styling.md` before changing the related behavior.
- Store roles are Owner and Manager. Only owners edit store details/pictures or delete stores; team additions require invitation acceptance. Pro status enables creation, while Regular users can manage invited stores.
- Keep personal/store selection in the existing HttpOnly-cookie and `X-Store-Id` flow. Login/logout clear selection, refresh preserves it, and switching uses full navigation. Profile, notification and tour calls omit store context.
- Preserve separate Regular/Pro onboarding completion, per-user state and replay. Keep translations aligned across French, English and Arabic, including RTL.
- Use Node 22. Validate with `npx tsc --noEmit`, targeted Playwright coverage and `npx oxfmt --check <changed-files>` as appropriate. `npm run lint` checks formatting with oxfmt (Next.js 16 removed `next lint`). E2E owns ports 8081/3100 and its isolated Next output directory; follow `doc/testing.md`.
  Dedicated logger/telemetry test suites are omitted at the user's request.
- Keep store schemas, mock API behavior and shared-core invitation fixtures aligned. Update this context and the relevant guides when contracts change.

- Categories use API `code`/`slug`; keep `src/i18n/categories.json` aligned with backend Liquibase catalog data. Render localized labels from codes and build links from explicit slugs. Preserve legacy French category redirects and filter queries. `CategorySchema` accepts `null` as well as omitted/empty `subCategories` so older backends cannot break catalog parsing.
- Giveaway counts use the optional personal profile field `monthlyGiveawayEntries`. Keep campaign details in `src/constants/giveaway.ts` and never infer entries from listings.

- Public catalog results are cached before per-request headers are generated;
  keep `X-Request-Id` on actual backend calls. Browser catalog and category groups
  use versioned localStorage plus matching fetch-timestamp cookies for three
  hours, with expiry refresh and recovery when either record is absent/invalid.
  Categories, cities, sizes and groups use independent `/api/catalog/{resource}`
  GETs and per-resource browser records. Category navigation/filter loading never
  waits for cities or sizes.
  Catalog queries expose synchronous snapshots/subscriptions to `useApiQuery` so
  warm client mounts bypass skeletons and scheduled refreshes update mounted UI.
  Keep the server snapshot empty for hydration consistency.
  See `doc/api/API_LAYER.md`; never persist account/store data in this cache.

- `/` redirects to `/welcome`, shared by guests and signed-in users. Welcome listing and giveaway controls receive the current session state; first-visit tours recognize this canonical entry page and the mobile identity summary.
- Welcome initial listings are streamed from Server Components;
  welcome popular-category links also exist in server HTML. ProductGrid consumes
  initial results without a page-one mount refetch. Keep public SEO markup and
  existing pagination/liked contracts intact.
- SessionBootstrap renders page content while renewing cookies. Header user
  controls and categories have independent skeletons. Private browser queries,
  realtime, invitations and tours wait for session readiness; catalogs do not.
  Initial public server listing reads may defer missing-token refresh and reconcile
  viewer state through a route refresh after bootstrap. Browser reads retain refresh.
- AccountIdentityProvider shares one private no-store identity GET for header/Faro;
  profile/current-store reads run in parallel and remain backend-authorized.
  Keep identity only in the mounted provider, clear it on auth/store changes and
  ignore stale replies. Server memoization is request-scoped, never cross-user.

- Offer refusals use `offer-refused` with the shared typed payload, localized FR/EN/AR text and a Sent offers panel action. Sent offers refresh for acceptance/refusal events. Invitation acceptance/refusal identify the responding user and store for the original inviter.

- Store member removal uses a confirmation naming the member and a `store-member-removed` notification for the removed account. Seller refusal requires confirmation explaining acceptance-gated chat and resubmission. Refused offer history permits a new offer; pending/accepted offers remain unique per buyer/listing. Keep FR/EN/AR copy, private notification channels and HTTP mocks aligned.

- Sold/relist behavior uses `POST` and `DELETE /api/listings/{id}/sold` with selected-store or personal context, localized sold badges and confirmations, reachable `noindex` sold detail pages without offers/related sections, favorites that keep removal while blocking new saves, offers that hide received Accept and sent Edit actions until relisting, and `listing-sold` notifications linking to the sold listing. Own listings merge available and sold pages so managers can relist; keep schema, mocks, `tests/fixtures/listing-sold-event.json` and `tests/e2e/listings/sold-status.spec.ts` aligned.
