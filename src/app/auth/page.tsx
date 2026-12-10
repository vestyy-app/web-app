import AuthPage from "@/components/auth/AuthPage"

export default async function AuthenticationPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>
}) {
  const { mode } = await searchParams
  return <AuthPage initialMode={mode === "register" ? "register" : "login"} />
}
