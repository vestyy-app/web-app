import Link from "next/link"
import { useTranslations } from "next-intl"
import GiveawayBlock from "./GiveawayBlock"
import SellingTips from "./SellingTips"
import { UserIcon } from "@/components/shared/Icons"

export default function BrowseSidebar({
  authenticated,
}: {
  authenticated: boolean
}) {
  const t = useTranslations()

  return (
    <div
      data-browse-sidebar
      className="order-2 w-full shrink-0 space-y-4 lg:order-0 lg:w-72 lg:self-start"
    >
      <GiveawayBlock authenticated={authenticated} />
      <SellingTips />
      {!authenticated && (
        <section
          data-browse-login
          aria-labelledby="browse-login-title"
          className="rounded-2xl border border-primary/10 bg-white p-5"
        >
          <div
            aria-hidden="true"
            className="mb-4 grid size-11 place-items-center rounded-full bg-deep-accent/8 text-deep-accent"
          >
            <UserIcon className="size-5" />
          </div>
          <h2 id="browse-login-title" className="text-lg font-black">
            {t("home.browseLogin.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-primary/65">
            {t("home.browseLogin.description")}
          </p>
          <Link
            href="/auth"
            className="mt-5 flex min-h-11 items-center justify-center rounded-full bg-deep-accent px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent"
          >
            {t("header.login")}
          </Link>
          <Link
            href="/auth?mode=register"
            className="mt-2 flex min-h-11 items-center justify-center rounded-full border border-primary/15 px-4 py-2.5 text-sm font-bold transition hover:border-deep-accent hover:text-deep-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent"
          >
            {t("header.createAccount")}
          </Link>
        </section>
      )}
    </div>
  )
}
