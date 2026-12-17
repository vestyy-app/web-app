/** Upgrade redirects stay inside the app and never return to the upgrade page itself. */
export function getProUpgradeReturnPath(value?: string | string[]): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\u0000-\u001f\u007f\\]/.test(value)
  ) {
    return "/"
  }
  try {
    const target = new URL(value, "https://vestyy.internal")
    if (
      target.origin !== "https://vestyy.internal" ||
      target.pathname.startsWith("//") ||
      target.pathname.replace(/\/+$/, "") === "/pro/upgrade"
    ) {
      return "/"
    }
    return target.pathname + target.search + target.hash
  } catch {
    return "/"
  }
}

export function getProUpgradeHref(returnTo: string): string {
  return `/pro/upgrade?${new URLSearchParams({ returnTo: getProUpgradeReturnPath(returnTo) })}`
}
