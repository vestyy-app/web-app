"use client"

import { ArrowIcon, PinIcon, SearchIcon } from "@/components/shared/Icons"
import { useApiQuery } from "@/hooks/use-api-query"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { profileApi } from "@/lib/api"
import { useTranslations } from "next-intl"
import Form from "next/form"
import Link from "next/link"
import MoroccoNetwork from "./MoroccoNetwork"

export default function Hero() {
  const t = useTranslations()
  const label = useMetadataLabel()
  const { data: cities, loading: citiesLoading } = useApiQuery(
    profileApi.getCities,
  )

  return (
    <div className="main-container">
      <section className="relative isolate flex flex-col items-center justify-center pt-10 pb-6 text-center text-[#151515] sm:pt-14 sm:pb-8">
        <MoroccoNetwork />
        <div className="relative w-full">
          <h1 className="mx-auto max-w-5xl text-[clamp(2.15rem,5.2vw,4.5rem)] leading-[1.06] font-black tracking-[-0.055em] text-balance">
            {t("home.hero.titleLine1")}{" "}
            <span className="text-[#173fdb]">{t("home.hero.titleLine2")}</span>{" "}
            {t("home.hero.titleLine3")}
          </h1>
          <Form
            action="/search"
            role="search"
            aria-label={t("header.searchAria")}
            className="mx-auto mt-10 flex w-full max-w-4xl flex-wrap items-center gap-2 rounded-[2rem] border border-[#173fdb]/40 bg-transparent p-2 focus-within:border-[#173fdb] focus-within:ring-2 focus-within:ring-[#173fdb]/15 sm:flex-nowrap sm:gap-4 sm:rounded-full sm:ps-5"
          >
            <label className="flex w-full items-center gap-2 border-b border-[#173fdb]/20 px-3 py-3 text-sm sm:w-auto sm:max-w-52 sm:shrink-0 sm:border-e sm:border-b-0 sm:pe-4 sm:ps-0">
              <PinIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-[#173fdb]"
              />
              <select
                name="cityIds"
                aria-label={t("header.allCities")}
                disabled={citiesLoading}
                defaultValue=""
                className="min-w-0 flex-1 bg-transparent py-1 pe-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#173fdb]"
              >
                <option value="">{t("header.allCities")}</option>
                {(cities ?? []).map((city) => (
                  <option key={city.id} value={city.id}>
                    {label(city.name)}
                  </option>
                ))}
              </select>
            </label>
            <SearchIcon
              aria-hidden="true"
              className="ms-3 size-5 shrink-0 text-[#173fdb] sm:ms-0 sm:size-6"
            />
            <input
              type="search"
              name="query"
              aria-label={t("header.searchAria")}
              placeholder={t("header.searchPlaceholder")}
              className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-black/50 sm:h-14 sm:text-base"
            />
            <button
              type="submit"
              aria-label={t("search.submit")}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-[#173fdb] text-white transition-colors hover:bg-[#1233b5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173fdb] sm:size-14"
            >
              <ArrowIcon aria-hidden="true" className="size-5 rtl:rotate-180" />
            </button>
          </Form>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-4 text-xs font-bold sm:text-sm">
            <a
              href="#shop"
              className="group flex flex-col gap-1 py-2 text-start hover:text-[#173fdb]"
            >
              <span className="inline-flex items-center gap-2">
                {t("home.hero.explore")}
                <ArrowIcon
                  aria-hidden="true"
                  className="size-4 rtl:rotate-180"
                />
              </span>
              <span className="text-xs font-normal text-black/65 group-hover:text-[#173fdb]">
                {t("home.hero.exploreSubtitle")}
              </span>
            </a>
            <Link
              href="/auth?mode=register"
              className="group flex flex-col gap-1 py-2 text-start hover:text-[#173fdb]"
            >
              <span className="inline-flex items-center gap-2">
                {t("home.hero.emptyCloset")}
                <ArrowIcon
                  aria-hidden="true"
                  className="size-4 rtl:rotate-180"
                />
              </span>
              <span className="text-xs font-normal text-black/65 group-hover:text-[#173fdb]">
                {t("header.sellItem")}
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
