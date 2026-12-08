export function userProfileSlug(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/\p{Mark}/gu, "")
      .toLowerCase()
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 100)
      .replace(/-$/, "") || "seller"
  )
}

export function userProfileHref(id: string, name: string) {
  return `/users/${encodeURIComponent(id)}/${encodeURIComponent(userProfileSlug(name))}`
}
