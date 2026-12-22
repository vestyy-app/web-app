import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import AuthenticatedHome from "@/components/home/AuthenticatedHome"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"

export default async function Page() {
  if ((await cookies()).get(AUTH_INDICATOR_COOKIE)?.value !== "1")
    redirect("/welcome")
  return (
    <div className="min-h-screen bg-background text-primary selection:bg-accent selection:text-white">
      <Header />
      <main className="main-container page-main">
        <AuthenticatedHome />
      </main>
      <Footer />
    </div>
  )
}
