"use client"

// Sample popularity order until the catalog supplies a ranking.

import { HugeiconsIcon } from "@hugeicons/react"
import useEmblaCarousel from "embla-carousel-react"
import { useLocale, useTranslations } from "next-intl"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import { useApiQuery } from "@/hooks/use-api-query"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import type { Category } from "@/lib/api/schemas"
import type categories from "@/i18n/categories.json"
import { profileApi } from "@/lib/api"
import { categoryHref } from "@/lib/category-utils"

const ranking = [
  "women",
  "men",
  "accessories",
  "kids",
  "beauty",
  "home",
  "women_dresses",
  "accessories_bags",
  "women_shoes",
  "beauty_perfumes",
] satisfies Array<keyof typeof categories>

export default function PopularCategories({
  initialCategories,
}: {
  initialCategories?: Category[]
}) {
  const t = useTranslations()
  const label = useMetadataLabel()
  const { data } = useApiQuery(profileApi.getCategories, {
    loading: false,
    enabled: initialCategories === undefined,
    initialData: initialCategories,
    initialLoading: initialCategories === undefined,
  })
  const locale = useLocale()
  const [viewport, carousel] = useEmblaCarousel({
    align: "start",
    direction: locale === "ar" ? "rtl" : "ltr",
    containScroll: "trimSnaps",
  })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  useEffect(() => {
    if (!carousel) return
    function update() {
      setCanPrev(!!carousel?.canScrollPrev())
      setCanNext(!!carousel?.canScrollNext())
    }
    update()
    carousel.on("select", update).on("reInit", update)
    return () => {
      carousel.off("select", update).off("reInit", update)
    }
  }, [carousel])

  const roots = data?.filter((item) => !item.parentId) ?? []
  const popular = ranking.flatMap((code) => {
    const root = roots.find(
      (item) =>
        item.code === code ||
        item.subCategories?.some((child) => child.code === code),
    )
    if (!root) return []
    const child = root.subCategories?.find((item) => item.code === code)
    return [
      {
        category: child ?? root,
        href: child ? categoryHref(root, child) : categoryHref(root),
      },
    ]
  })
  if (!popular.length) return null

  return (
    <section aria-label={t("home.categories.popular")} className="mb-5 lg:mb-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
          {t("home.categories.popular")}
        </h2>
        {(canPrev || canNext) && (
          <div className="flex shrink-0 gap-2">
            {(["previous", "next"] as const).map((action) => (
              <button
                key={action}
                type="button"
                aria-label={t(`common.${action}`)}
                onClick={() =>
                  action === "previous"
                    ? carousel?.scrollPrev()
                    : carousel?.scrollNext()
                }
                disabled={action === "previous" ? !canPrev : !canNext}
                className="grid size-10 place-items-center rounded-full border border-primary/10 bg-white text-primary enabled:hover:text-deep-accent focus-visible:outline-accent disabled:opacity-40"
              >
                <HugeiconsIcon
                  icon={ArrowRight02Icon}
                  aria-hidden="true"
                  size={20}
                  className={
                    action === "previous" ? "ltr:rotate-180" : "rtl:rotate-180"
                  }
                />
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={viewport} className="overflow-hidden">
        <ol className="flex touch-pan-y gap-3">
          {popular.map(({ category, href }, index) => (
            <li
              key={category.id}
              className="min-w-0 flex-[0_0_46%] sm:basis-[30%] lg:basis-[22%] xl:basis-[18%]"
            >
              <Link
                href={href}
                className="flex h-full min-h-24 flex-col justify-between gap-1 rounded-2xl border border-black/10 bg-transparent px-4 py-3 font-bold text-black transition-colors hover:border-black/30 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent lg:min-h-28 lg:px-5 lg:py-4"
              >
                <span
                  aria-hidden="true"
                  dir="ltr"
                  className="text-left text-sm"
                >
                  #{index + 1}
                </span>
                <span className="text-right text-xl leading-tight [overflow-wrap:anywhere] lg:text-2xl">
                  {label(category.code)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
