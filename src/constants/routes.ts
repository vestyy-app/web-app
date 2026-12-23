export const PUBLIC_PATHS = [
  "/",
  "/welcome",
  "/search",
  "/latest",
  "/users",
  "/categories",
  "/auth",
  "/login",
  "/register",
  "/confirm-email",
  "/forgot-password",
  "/reset-password",
  "/error",
  "/faq",
  "/contact",
  "/trust-and-safety",
  "/meetup-tips",
  "/terms",
]

export function isPublicPath(pathname: string) {
  if (/^\/stores\/(?!new\/?$|invitations\/?$)[^/]+\/?$/.test(pathname))
    return true

  if (/^\/listings\/(?!new$|pending$)[^/]+$/.test(pathname)) return true

  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(path + "/"),
  )
}
