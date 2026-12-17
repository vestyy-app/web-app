import Link from "next/link"
import { getTranslations } from "next-intl/server"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"

type InformationPageName = "trust" | "meetupTips" | "terms"

export async function informationMetadata(page: InformationPageName) {
  const t = await getTranslations(`information.${page}`)
  return { title: `${t("title")} · Vestyy`, description: t("intro") }
}

export default async function InformationPage({
  page,
}: {
  page: InformationPageName
}) {
  const t = await getTranslations(`information.${page}`)
  const common = await getTranslations("information")
  const footer = await getTranslations("footer")

  return (
    <div className="min-h-screen bg-background text-primary">
      <Header />
      <main className="main-container page-main">
        <section className="border-b border-primary/10">
          <div className="w-full pb-12 sm:pb-16">
            <p className="mb-4 text-xs font-black uppercase tracking-widest text-accent">
              {footer("vestio")}
            </p>
            <h1 className="max-w-3xl font-display text-4xl font-black tracking-tight sm:text-5xl">
              {t("title")}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-primary/65">
              {t("intro")}
            </p>
          </div>
        </section>

        <div className="w-full grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-20 lg:py-16">
          <div className="min-w-0 space-y-10">
            {(["one", "two", "three", "four"] as const).map(
              (section, index) => (
                <section key={section} aria-labelledby={`${page}-${section}`}>
                  <p
                    aria-hidden="true"
                    className="mb-2 text-xs font-bold text-accent"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2
                    id={`${page}-${section}`}
                    className="font-display text-xl font-black tracking-tight sm:text-2xl"
                  >
                    {t(`${section}.title`)}
                  </h2>
                  <p className="mt-3 text-base leading-8 text-primary/70">
                    {t(`${section}.body`)}
                  </p>
                </section>
              ),
            )}
          </div>

          <aside className="h-fit rounded-3xl border border-primary/10 bg-white p-6 lg:sticky lg:top-8">
            <h2 className="mb-5 font-display text-lg font-black">
              {common("explore")}
            </h2>
            <nav aria-label={common("explore")}>
              <ul className="space-y-4 text-sm font-semibold">
                {[
                  ["trust", "/trust-and-safety"],
                  ["meetupTips", "/meetup-tips"],
                  ["terms", "/terms"],
                  ["helpCenter", "/faq"],
                ].map(([key, href]) => (
                  <li key={key}>
                    <Link
                      href={href}
                      aria-current={page === key ? "page" : undefined}
                      className="text-primary/65 transition hover:text-accent aria-[current=page]:text-accent"
                    >
                      {footer(key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-6 border-t border-primary/10 pt-6">
              <p className="mb-4 text-sm leading-6 text-primary/65">
                {common("contactPrompt")}
              </p>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
              >
                {footer("contact")}
              </Link>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
