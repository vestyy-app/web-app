/** Keep display order while hiding repeated or empty API color values. */
export function uniqueListingColors(colors?: string[] | null): string[] {
  const seen = new Set<string>()
  return (colors ?? []).flatMap((color) => {
    const value = color.normalize("NFKC").trim().replace(/\s+/g, " ")
    const key = value.toLowerCase()
    if (!key || seen.has(key)) return []
    seen.add(key)
    return [value]
  })
}
