import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { AUTH_INDICATOR_COOKIE } from "./constants/auth"
import { isPublicPath } from "./constants/routes"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isStorePath = pathname === "/stores" || pathname.startsWith("/stores/")

  // Allow public paths
  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  // Check auth
  const authIndicator = request.cookies.get(AUTH_INDICATOR_COOKIE)
  const hasAuth = authIndicator?.value === "1"

  if (!hasAuth) {
    const url = request.nextUrl.clone()
    url.pathname =
      pathname === "/favorites" || pathname.startsWith("/pro/") || isStorePath
        ? "/auth"
        : "/welcome"
    if (
      pathname.startsWith("/pro/") ||
      (isStorePath && pathname !== "/stores/invitations")
    ) {
      url.searchParams.set("next", "pro")
    }
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
