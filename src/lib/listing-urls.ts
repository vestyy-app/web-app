const listingIdPattern = /(?:^|-)([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i

export function listingSlug(title: string) {
  return (
    title
      .normalize("NFKD")
      .replace(/\p{Mark}/gu, "")
      .toLowerCase()
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 100)
      .replace(/-$/, "") || "article"
  )
}

export function listingHref(id: string, title?: string) {
  return `/listings/${
    title ? `${encodeURIComponent(listingSlug(title))}-` : ""
  }${encodeURIComponent(id)}`
}

export function listingIdFromSegment(segment: string) {
  return segment.match(listingIdPattern)?.[1]
}
