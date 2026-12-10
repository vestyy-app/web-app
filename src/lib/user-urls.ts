/** Profile slugs are allocated and persisted by the backend. */
export function userProfileHref(slug: string) {
  return `/users/${encodeURIComponent(slug)}/profile`
}
