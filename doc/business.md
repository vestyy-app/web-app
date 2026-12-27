# Business behavior

This document describes the behavior implemented in the web client. The backend owns authorization, persistence, and valid state transitions. Mock responses and browser checks do not replace those guarantees.

## Product and participants

Vestyy is a Moroccan community marketplace for second-hand and new fashion and related categories. People browse by category and city, publish listings, negotiate offers, and discuss accepted offers. French, English and Arabic are supported, including right-to-left layout for Arabic. Prices are normally presented in Moroccan dirhams; accepted-offer events may carry an explicit currency.

A visitor can discover and search listings and view a public listing detail. Authentication enables personal features such as favorites, listing publication and management, offers, chat, notifications, and profile settings. Listing owners see management controls where buyers see offer actions. Client-side visibility is a usability rule; server actions and backend ownership checks must still authorize every mutation.

## Discovery

Welcome, signed-in home, latest, search and category pages show up to 40 listings per page. `/welcome` presents discovery content with one masonry gallery sourced from the latest-listings endpoint, with a separate Popular categories section above it using sample rankings and live catalog links. It has no Load more button; its numbered pagination and next-page controls navigate to the matching `/latest` page; `/` adapts to authentication. `/search` and `/categories/[...slugs]` provide filtered browsing. Filters include query, city, category, price range, size, condition, color, contact mode, and gender where supported.

Initial welcome and signed-in home listings are fetched on the server and streamed
as real listing markup, including titles and detail links, before browser queries
run. Welcome's popular-category links are server-rendered too. Interactive galleries
reuse the initial data without refetching page one on mount; pagination keeps its
existing behavior. Home chooses its authenticated view from server cookies rather
than hiding all content until a browser authentication check completes.

Session refresh runs alongside page content. Header account controls have their
own skeleton and retry state; categories have a separate skeleton. Logo, search,
public links and server-rendered results stay available while either is pending.
Authenticated browser queries, notifications, invitations and tours wait for session
bootstrap; favorite mutations are disabled during that wait. Initial public
listing reads with no access token can render guest results while bootstrap
refreshes the cookies, then a route refresh reconciles viewer-specific saved state.
Browser-initiated reads keep their existing token-refresh behavior.

Category URLs use readable paths. Legacy category identifiers and repeated filter parameters are normalized while preserving selections. Parent categories can include descendants. Size options follow the selected category's applicable size groups; changing category preserves compatible sizes and clears incompatible selections.

Multiple values within a filter represent alternatives. The current header city control selects one city and replaces that part of the search; the horizontal filter bar supports multiple cities. Other active filters should survive a header search. The price slider supports an unrestricted maximum and preserves saved high or fractional values. Pagination retains filters and provides a way back from an empty shared page. Filters sit above the listing grid on search, category, and authenticated home pages. The desktop layout has a left column with a giveaway invitation and selling tips for everyone, plus login and registration links for guests. On mobile this sidebar follows the results. Each pill opens its controls, with one dropdown open at a time; Escape or an outside click dismisses it. The color dropdown shows all colors immediately in three columns. Changed filters expose an apply button inside their dropdown, and submission preserves selections from closed dropdowns. The bar wraps on smaller screens.

## Listings and favorites

A listing includes a title, description, price, category, city selections, condition, contact modes, optional sizes/colors, quantity, and image assets. Domain values are defined in `src/lib/api/schemas.ts`; UI labels come from the dictionaries. Contact modes include `MEETUP`, `DELIVERY`, and `PARCEL`.

Owners and selected-store managers can mark an available listing as sold and relist it later through confirmation dialogs on the listing detail page or own listings. Sold listings show localized badges on cards, detail and favorites, remain reachable at their canonical detail URL with `noindex`, hide offers and related/publisher sections, and are excluded from public browsing, search, profiles and store listings. Favorites include sold items and still allow removal, while adding a sold item to favorites is blocked in the UI and by `ERR_LISTING_NOT_AVAILABLE`. Own listings combine available and sold pages and expose a Relist action on sold cards. Offers show the sold state and hide received Accept and sent Edit actions until relisting; refusal, cancellation, edit/delete and relisting remain available as specified by the backend contract. Stale offer or favorite actions map `ERR_LISTING_NOT_AVAILABLE` to localized refresh feedback. Relisting resumes pending offers and browsing visibility.

Creation and publication are separate steps. `listing-created` indicates pending image preparation. `listing-published` indicates the listing is ready and available. The pending-listings view refreshes when publication events arrive. Image keys resolve to listing renditions with fallbacks when a cover is absent or unavailable.

Owner management supports opening a Manage menu, editing prefilled details, and deleting with explicit confirmation. Successful deletion returns to the profile. Guests cannot use the edit form. Keep mutations scoped to the selected listing and preserve backend errors in the UI.

Favorites are persisted through authenticated API operations and remain saved after reload. Guests opening `/favorites` are sent to login. The account menu provides the favorites link on desktop and mobile. Removing the final favorite shows the empty state and a link back to browsing.

## Offers

A buyer submits an amount and supported contact/delivery choices for a listing, with an optional message. The offers panel separates received and sent offers. A seller can accept or refuse a pending received offer. Refusal requires confirmation explaining that buyers can message only after acceptance and must send a new offer after refusal. A buyer can edit or cancel a pending sent offer. Completed offers do not retain pending-action controls. Refused offers remain in history, and the buyer can submit a new offer for the same listing. A pending or accepted offer blocks another active offer for that buyer/listing. Cancellation continues deleting a pending offer.

Mutations disable duplicate submissions while a request is in flight. A recoverable request failure leaves actions available for retry. A backend `ERR_OFFER_NOT_PENDING` response means the displayed state is stale; refresh persisted state instead of applying another decision locally.

Acceptance enables a conversation between buyer and owner. `offer-sent`, `offer-accepted`, and `offer-refused` notifications carry structured display data. Refusal notifies the buyer who sent the offer and opens Sent offers; it creates no conversation. Render amounts, names and listing titles through the shared resolvers and locale-aware formatters. Invalid or unsupported event payloads use a generic fallback without an unsafe action.

## Panels and chat

Offers, chat and notification history are panels over the current page. They preserve the underlying page and URL, coordinate browser Back/Forward, restore panel state on reload, and return focus on dismissal. `/chats`, `/chats/:id`, `/offers`, `/offers/sent`, and `/offers/received` are removed page routes and return 404; navigation should use panel actions.

Chat provides persisted conversation lists, paginated messages, system messages, and text sending through authenticated Server Actions. Desktop shows a list beside the selected conversation. Mobile shows one pane at a time and provides a back-to-conversations control. Enter sends; Shift+Enter adds a line.

Consecutive regular messages from the same sender share one sender label and timestamp while retaining individual bubbles. A group spans at most ten minutes from its first message; sender changes and system messages start a new group. Timestamps originate in UTC and are displayed in the browser timezone, with local today/yesterday/date labels.

## Notifications and realtime

Saved notification history and read status are backend state. The bell uses the server's unread count; read-one and read-all operations persist. Received-offer badges use the authenticated `/api/notifications/unread-offers` endpoint, which returns compact `{id, offerId}` references across unread incoming offers without scanning general notification pages. Viewed offers can be marked read. The notification feed loads only the latest five once per session and remains capped at five as AppSync events arrive. There is no history pagination or automatic REST refetch on focus, reconnect, delivery, or read actions. Failed initial loads can be retried explicitly. Deploy the backend endpoint before the web consumer; this describes local source.

AppSync updates the notification snapshot and badges directly. Validated event IDs deduplicate repeated delivery. Reconnect restores subscriptions without fetching notification history; missed events and read changes from other devices reconcile on the next page/session load. Authentication changes clear prior-user activity and invalidate previous-session work.

Live notification and incoming-chat events can show dismissible alerts for eight seconds. Hover or keyboard focus pauses expiry. At most three unique alerts are visible; a new one replaces the oldest without resetting surviving timers. Saved-history loads are silent, and self-sent chat messages do not create incoming-message alerts.

Chat unread counts are browser-tab state stored in `sessionStorage` per user, rather than a server-backed cross-device history. Viewing a focused, visible conversation clears its count after messages successfully load. Preserve that distinction when adding badges or analytics.

## Accounts and boundaries

Authentication uses access and refresh cookies, plus an authenticated indicator for UI state. Expired or missing access tokens can be renewed with a valid refresh token. Rejected refresh credentials clear the session; protected flows redirect or request sign-in. Profile editing includes preferences, city and profile-image upload, with validation and visible failure recovery.

### Stores, invitations and identity

Every authenticated user has a personal identity. Pro status enables store creation;
it does not represent a subscription or require a store for personal activity.
Regular and Pro users can manage stores through accepted invitations. `/stores`
lets users choose personal identity or an accessible store; `/stores/new` creates a
store, `/stores/[slug]` is public and `/stores/[slug]/settings` manages it.

Store roles are Owner and Manager. Both can manage listings, offers, conversations
and the team; only owners edit store details/pictures or delete the store. Existing
Editor memberships and invitations are migrated to Manager. Adding someone creates
a pending invitation, including for an email with no account. `/stores/invitations`
lets the verified recipient accept or decline. No access is granted before acceptance,
and both acceptance and refusal notify the original inviter, including Manager
inviters. Acceptance notifies only that inviter; refusal also retains recipient
confirmation. There is no invitation expiry or cancellation state.

The selected store is held in an HttpOnly cookie and forwarded as `X-Store-Id`;
omitting it means personal identity. Login/logout clear selection, refresh preserves
it and switching identities performs full navigation. Profile, notification and tour
calls omit store context. The header account avatar and dropdown follow the selected
identity on desktop and mobile: store mode shows the store photo (or initials),
name, public profile and store settings; personal mode restores the personal
avatar, profile and preferences. Favorites links in the header and account menu
are visible only in personal mode. Store listings belong to the store seller, with separate
creator attribution; losing store permission removes access to those creations too.
The switch confirmation highlights the target identity and explains that marketplace
actions (listings, offers and messages) use it until the next switch. Both Regular
and Pro walkthroughs explain this for store mode and returning to personal mode.

### Guided onboarding

First-visit tours keep separate Regular and Pro completion through the profile tour
API, with local per-user/type completion as a fallback. Preserve replay from the
account controls, auth-change cleanup, mobile positioning and Arabic RTL behavior.

The web client contains no checkout/payment flow among its current app routes. Do not infer payment completion, escrow, delivery fulfillment, revenue rules, or moderation guarantees from offer acceptance. Define new product rules with backend contracts and relevant tests before presenting them as implemented behavior.

## Implementation references

- `src/lib/api/schemas.ts`: domain shapes and enums.
- `src/lib/actions/`: authenticated mutations and public reads.
- `src/components/events/resolvers/`: event wording and action targets.
- `src/lib/events/realtime-event-resolver.ts`: event validation.
- `src/components/shared/RealtimeProvider.tsx`: realtime coordination.
- Feature panel providers: focus, dismissal, history and session lifecycle.
- [testing.md](testing.md): mocks, persistence assertions, and regression coverage.

Account settings include a Delete account action using the shared `Modal`. The dialog explains permanent removal of the profile, photos, listings, saved items, preferences, offers, chats, messages, and notifications, with Cancel focused by default. Only explicit confirmation calls `DELETE /api/profile`; dismissal and cancellation do not send a request. While deletion runs, confirmation and dismissal are disabled. Failures keep the dialog open for retry. Successful deletion clears all authentication cookies and client authentication tracking, then replaces the current route with `/welcome`. The backend derives ownership from the authenticated subject; no target user ID is sent.

On a listing detail page, the shadcn/ui breadcrumb appears directly below the back-to-listings link, above the listing card. Its final item is the current listing title, marked with `aria-current="page"`; the title follows listing edits. Items stay on one aligned row, with long labels truncated visually while retaining their full accessible text and title tooltip.

Empty collections and missing-resource pages use the shared shadcn/ui `Empty` component, including listing results, favorites, pending listings, offers, chats, notifications, and search previews. Each view keeps its existing message and relevant navigation or action. Loading placeholders and request errors render through their respective states.

Listing card prices have a light grey inline tag icon aligned to the price baseline. Hovering or focusing the seller identity opens a shadcn/ui Hover Card with a larger avatar, full name, joined month and year, and linked Open profile badge. The joined date comes from account creation time and is loaded when the preview opens; listing counts are not shown in the hover preview. Clicking a personal seller opens the canonical `/users/:slug`, available to guests. Legacy ID/name routes redirect to the canonical slug. Email, phone, and account settings remain private. Store sellers link to their public store page.

Category browse pages use the shared shadcn/ui breadcrumb, starting with All categories (`/latest`), followed by linked ancestors and the current category as the active item. They do not show a Search results label in the breadcrumb.

The public seller profile header displays the name, joined month and year, and total available product count across all pages. The count uses the listing response total and is omitted if listings cannot be loaded.

Pending filter edits also reveal an Apply button at the end of the horizontal filter bar. It submits all draft selections, including price edits, and stays accessible after dropdowns close. Existing per-filter Apply buttons remain available. Reverting every edit hides the toolbar Apply button.

The price filter pill reflects its draft range as inputs or slider values change (for example, 50–300 DH or 50+ DH without a maximum). Its active styling follows the draft range; clearing it restores the default price label.

Filter pills use the shared shadcn/ui Button with an outline variant and rounded shape; selection counts use Badge. Native expandable sections retain one-open-at-a-time behavior, keyboard activation, Escape dismissal, and persistent form inputs.

The shared Modal is backed by shadcn/ui Dialog and retains its title, description, dismissal guard, and default/full-screen sizes. It provides focus containment, restores the opening control on close, locks background scrolling, and blocks dismissal during pending mutations. Confirmation dialogs keep explicit dismissal controls; clicking the backdrop does not confirm or dismiss them. Dialogs opened inside native side panels portal into that panel to remain visible in its top layer.

The listing detail seller identity uses the same hover preview as listing cards, while retaining the listing publication date underneath the name. Seller identities and Open profile badges link to `/users/{id}/{full-name}`. ID-only links and outdated name segments redirect to the current name URL; identity is always resolved by ID and pagination keeps the name segment.

Search filters, category-page filters, and subcategory navigation all use the shared FilterPill component backed by shadcn Button. Their padding, borders, typography, and active styling come from one source. Filter controls have transparent backgrounds; subcategory navigation pills remain white. The filter controls continue sharing FilterPanel across browse routes.

The browse sidebar includes a giveaway invitation above the guest login block, visible to signed-in users and guests on search, category pages, and authenticated home. It asks users to publish an article to participate. The action opens `/listings/new` for signed-in users and `/auth` for guests, with a sign-in hint. Copy is translated in French, English, and Arabic. This block promotes participation; giveaway entry tracking, prizes, and winner selection are not implemented by this UI.

The giveaway uses a photo dialog on desktop and a bottom sheet on mobile. Escape and the close control return focus to the trigger. One winner receives 1,000 DH each month. The prize amount, contact and payment placeholders, and official rules URL live in `src/constants/giveaway.ts`. Until a URL is supplied the rules link reveals the provided terms in the dialog. Listing photos fall back to local clothing photos.

An optional nonnegative integer `monthlyGiveawayEntries` from the personal profile supplies the current month's eligible count. A positive value enables the localized count and the publish-another action. If absent, the UI does not infer eligibility from listing totals.

Only the welcome page galleries use two to five responsive masonry columns from four listings onward. Columns balance their photo heights to finish at an even bottom edge, retaining varied frames and consistent gaps. Smaller collections keep column-sized photos with natural heights and a minimum height for the overlay. Empty galleries offer category browsing. Load more appends results for the current filters while numbered page controls still support direct navigation. Photos fill varied frames with the title, sizes, price and linked seller over a bottom gradient. Home, search, latest, category and other listing pages use the default standard grid cards with a uniform height. Titles, the single condition/size row, colors, and price stay compact at the top; titles stay on one line with an ellipsis, retaining the full title as accessible text and a hover tooltip. Spare height appears after the price, above the separator of the bottom-aligned seller footer. Extra sizes collapse into a +N badge whose tooltip lists the hidden sizes. Missing colors or sizes do not shorten the card. Listing cards and detail pages hide empty and duplicate color values, matching case, whitespace and Unicode compatibility variants while preserving the first color’s display order. Color swatches show a translated color-name tooltip on hover or keyboard focus.

Below the giveaway, a compact selling-tips block recommends clear photos, a description of condition and size, and an attractive price. It appears for guests and signed-in users and is translated in French, English, and Arabic.

Categories expose stable English `code` values and explicit English URL `slug` segments. Display labels for French, English and Arabic live in `src/i18n/categories.json`, keyed by code; category names and descriptions are not stored in the API category contract. UUIDs, parent relationships and size groups remain authoritative. Legacy French slug paths redirect to canonical English paths while retaining filters. Backend listings expose `categoryCode` and `categorySlug`. Add translations alongside backend Liquibase catalog additions before deployment. Deploy the backend migration/API and this frontend together: the new frontend requires `code`/`slug` responses, and the previous frontend expects category names.

Listing detail gallery tiles use the processor's responsive 480px/960px thumbnails.
The zoom viewer requests a 2560px original only for the currently selected photo;
its navigation strip uses 480px thumbnails. Flat and legacy nested image paths
remain supported. Failed preview images try other preview renditions before the
placeholder, without downloading originals. If a zoom original is unavailable,
the viewer can show an available thumbnail. Supplied image URLs remain unchanged.

Listing detail and summary responses include `liked`, computed by the backend for
the optional authenticated viewer and false for guests. Public listing reads omit
store context and bypass shared caching. Cards and detail use this inline flag and
update locally after save/unsave, without a separate favorite-status request. The
Favorites page retains its paginated summary read. Deploy backend before web; this
describes local source.

Removing a store member requires a confirmation naming the person and explaining
the loss of access. Successful removal sends that user a localized
`store-member-removed` notification, whose action opens their accessible stores.
Cancellation sends no removal request. Listing deletion retains its confirmation,
with cancellation preserving the listing and a pending spinner during deletion.
