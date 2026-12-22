"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Checkbox from "@/components/shared/forms/Checkbox"
import CategorySelect from "./CategorySelect"
import MultiSelect from "@/components/shared/MultiSelect"
import PriceRangeFilter from "./PriceRangeFilter"
import FilterApplyButton from "./FilterApplyButton"
import FilterSection from "./FilterSection"
import FilterPanelSkeleton from "@/components/home/FilterPanelSkeleton"
import { useId, useState } from "react"
import Form from "next/form"
import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import { conditions, contactTypes } from "@/constants/data"
import { useApiQuery } from "@/hooks/use-api-query"
import { profileApi } from "@/lib/api"
import { findCategoryPathBySlug } from "@/lib/category-utils"
import type { Category } from "@/lib/api/schemas"
import { categorySizeGroups, sizeSystemOptions } from "@/lib/category-sizes"

const colorOptions = [
  { value: "Black", swatch: "#171717", label: "black" },
  { value: "White", swatch: "#ffffff", label: "white" },
  { value: "Gray", swatch: "#808080", label: "gray" },
  { value: "Brown", swatch: "#78452c", label: "brown" },
  { value: "Beige", swatch: "#dcc5a3", label: "beige" },
  { value: "Red", swatch: "#c62828", label: "red" },
  { value: "Orange", swatch: "#ed7822", label: "orange" },
  { value: "Yellow", swatch: "#f2ce32", label: "yellow" },
  { value: "Green", swatch: "#358343", label: "green" },
  { value: "Neon Green", swatch: "#88e52c", label: "neonGreen" },
  { value: "Blue", swatch: "#3265c9", label: "blue" },
  { value: "Purple", swatch: "#8448a4", label: "purple" },
  { value: "Pink", swatch: "#e77ca6", label: "pink" },
] as const

interface FilterPanelProps {
  query?: string
  filters?: Record<string, string>
  action?: string
  appliedCategoryPath?: Category[]
}

export default function FilterPanel({
  query = "",
  filters = {},
  action = "/search",
  appliedCategoryPath = [],
}: FilterPanelProps) {
  const t = useTranslations()
  const format = useFormatter()
  const label = useMetadataLabel()
  const filterGroup = useId()
  const [selectedColors, setSelectedColors] = useState(() => [
    ...new Set(
      (filters.colors ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
        .map(
          (value) =>
            colorOptions.find(
              (option) => option.value.toLowerCase() === value.toLowerCase(),
            )?.value ?? value,
        ),
    ),
  ])
  const appliedCategoryValue = appliedCategoryPath
    .map((category) => category.slug)
    .join("/")
  const [categoryPath, setCategoryPath] = useState(appliedCategoryValue)
  const categoryChanged = categoryPath !== appliedCategoryValue
  const [priceRange, setPriceRange] = useState(() => {
    const parse = (value?: string) => {
      const number = Number(value)
      return value?.trim() && Number.isFinite(number) && number >= 0
        ? number
        : undefined
    }
    return {
      minimum: parse(filters.minPrice) ?? 0,
      maximum: parse(filters.maxPrice),
      dirty: false,
    }
  })
  const hasPriceRange =
    priceRange.minimum > 0 || priceRange.maximum !== undefined
  const priceLabel = hasPriceRange
    ? `${format.number(priceRange.minimum)}${
        priceRange.maximum === undefined
          ? "+"
          : `–${format.number(priceRange.maximum)}`
      } ${t("common.currency")}`
    : t("filters.price", { currency: t("common.currency") })
  const [sizeIds, setSizeIds] = useState(
    filters.sizeIds?.split(",").filter(Boolean) ?? [],
  )
  const [cityIds, setCityIds] = useState(
    filters.cityIds?.split(",").filter(Boolean) ?? [],
  )
  const [selectedConditions, setSelectedConditions] = useState(
    filters.conditions?.split(",").filter(Boolean) ?? [],
  )
  const [selectedContactTypes, setSelectedContactTypes] = useState(
    filters.contactTypes?.split(",").filter(Boolean) ?? [],
  )
  const categoriesQuery = useApiQuery(profileApi.getCategories, {
    loading: false,
  })
  const citiesQuery = useApiQuery(profileApi.getCities, { loading: false })
  const sizesQuery = useApiQuery(profileApi.getSizes, { loading: false })
  const error = categoriesQuery.error || citiesQuery.error || sizesQuery.error
  const refetch = () =>
    Promise.all([
      categoriesQuery.refetch(),
      citiesQuery.refetch(),
      sizesQuery.refetch(),
    ])
  const resetParams = new URLSearchParams(query ? { query } : {})
  const resetHref = query ? `${action}?${resetParams}` : action
  const selectedCategoryPath = categoryPath
    ? findCategoryPathBySlug(
        categoriesQuery.data ?? [],
        categoryPath.split("/"),
      )
    : []
  const resolvedCategoryPath =
    !categoryChanged && !selectedCategoryPath.length
      ? appliedCategoryPath
      : selectedCategoryPath
  const selectedCategory = resolvedCategoryPath.at(-1)
  const categoryLabel = resolvedCategoryPath.length
    ? `${t("filters.categories")}: ${resolvedCategoryPath.map((category) => label(category.code)).join(" / ")}`
    : t("filters.categories")
  const sizeGroups = categorySizeGroups(selectedCategory, sizesQuery.data ?? [])

  if (categoriesQuery.loading) return <FilterPanelSkeleton />

  const changed = (selected: string[], applied = "") => {
    const normalize = (values: string[]) =>
      [
        ...new Set(
          values.map((value) => value.trim().toLowerCase()).filter(Boolean),
        ),
      ]
        .sort()
        .join(",")
    return normalize(selected) !== normalize(applied.split(","))
  }
  const activeCount = Object.values(filters).filter(Boolean).length
  const hasPendingChanges =
    categoryChanged ||
    priceRange.dirty ||
    changed(cityIds, filters.cityIds) ||
    changed(sizeIds, filters.sizeIds) ||
    changed(selectedConditions, filters.conditions) ||
    changed(selectedContactTypes, filters.contactTypes) ||
    changed(selectedColors, filters.colors)

  return (
    <aside
      aria-label={t("filters.title")}
      className="w-full min-w-0 border-b border-primary/10 pb-4"
    >
      <Form
        action={categoryChanged ? "/search" : action}
        className="relative flex flex-wrap items-start gap-2"
        onInvalidCapture={(event) => {
          const section = (event.target as HTMLElement).closest("details")
          if (section) section.open = true
        }}
      >
        {query && <input type="hidden" name="query" value={query} />}
        {filters.brandId && (
          <input type="hidden" name="brandId" value={filters.brandId} />
        )}
        {error && (
          <div role="status" className="w-full py-2 text-sm text-red-700">
            {t("search.filtersError")}{" "}
            <button
              type="button"
              onClick={() => void refetch()}
              className="font-bold underline"
            >
              {t("favorites.retry")}
            </button>
          </div>
        )}
        <FilterSection
          name="cityIds"
          group={filterGroup}
          label={t("sell.cities")}
          count={cityIds.length}
        >
          <MultiSelect
            name="cityIds"
            label={t("sell.cities")}
            options={(citiesQuery.data ?? []).map((city) => ({
              value: city.id,
              label: label(city.name),
            }))}
            value={cityIds}
            onChange={setCityIds}
            disabled={!citiesQuery.data}
            placeholder={t("header.allCities")}
          />
          <FilterApplyButton visible={changed(cityIds, filters.cityIds)} />
        </FilterSection>
        <FilterSection
          name="category"
          group={filterGroup}
          label={categoryLabel}
          active={Boolean(categoryPath)}
        >
          <CategorySelect
            categories={categoriesQuery.data ?? []}
            disabled={!categoriesQuery.data}
            value={categoryPath}
            onChange={(path) => {
              const category = path
                ? findCategoryPathBySlug(
                    categoriesQuery.data ?? [],
                    path.split("/"),
                  ).at(-1)
                : undefined
              const available = categorySizeGroups(
                category,
                sizesQuery.data ?? [],
              )
              const availableIds = new Set(
                available.flatMap((group) =>
                  group.sizes.map((size) => size.id),
                ),
              )
              if (sizesQuery.data) {
                setSizeIds((selected) =>
                  selected.filter((id) => availableIds.has(id)),
                )
              }
              setCategoryPath(path)
            }}
          />
          <FilterApplyButton visible={categoryChanged} />
        </FilterSection>
        <FilterSection
          name="price"
          group={filterGroup}
          label={priceLabel}
          active={hasPriceRange}
        >
          <PriceRangeFilter
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
            onChange={setPriceRange}
          />
        </FilterSection>
        <FilterSection
          name="sizeIds"
          group={filterGroup}
          label={t("filters.size")}
          count={sizeIds.length}
        >
          <MultiSelect
            name="sizeIds"
            label={t("filters.size")}
            options={sizeGroups.flatMap((group) => {
              const systems = sizeSystemOptions(group.sizes)
              return systems.map(({ system, sizes }) => ({
                label:
                  systems.length > 1
                    ? `${group.name} · ${t(`sell.sizeSystems.${system}`)}`
                    : group.name,
                options: sizes.map((size) => ({
                  value: size.id,
                  label: size.name,
                })),
              }))
            })}
            value={
              sizesQuery.data
                ? sizeIds.filter((id) =>
                    sizeGroups.some((group) =>
                      group.sizes.some((size) => size.id === id),
                    ),
                  )
                : sizeIds
            }
            onChange={setSizeIds}
            disabled={
              !sizesQuery.data ||
              (Boolean(selectedCategory) && sizeGroups.length === 0)
            }
            placeholder={
              selectedCategory && sizeGroups.length === 0
                ? t("sell.noSizes")
                : t("search.all")
            }
          />
          <FilterApplyButton visible={changed(sizeIds, filters.sizeIds)} />
        </FilterSection>
        <FilterSection
          name="conditions"
          group={filterGroup}
          label={t("filters.condition")}
          count={selectedConditions.length}
          alignEnd
        >
          <MultiSelect
            name="conditions"
            label={t("filters.condition")}
            options={conditions.map((condition) => ({
              value: condition,
              label: t(`conditions.${condition}.short`),
            }))}
            value={selectedConditions}
            onChange={setSelectedConditions}
          />
          <FilterApplyButton
            visible={changed(selectedConditions, filters.conditions)}
          />
        </FilterSection>
        <FilterSection
          name="colors"
          group={filterGroup}
          label={t("filters.color")}
          count={selectedColors.length}
          alignEnd
        >
          <fieldset className="min-w-0">
            <legend className="float-start mb-3 w-full text-sm font-bold">
              {t("filters.color")}
            </legend>
            <div className="grid clear-both grid-cols-3 gap-2">
              {[
                ...(selectedColors.length > 0
                  ? [{ value: "", label: t("search.all") }]
                  : []),
                ...colorOptions.map(({ value, swatch, label }) => ({
                  value,
                  swatch,
                  label: t(`filters.colors.${label}`),
                })),
                ...selectedColors
                  .filter(
                    (value) =>
                      !colorOptions.some((option) => option.value === value),
                  )
                  .map((value) => ({ value, label: value })),
              ].map((option) => (
                <label key={option.value} className="min-w-0 cursor-pointer">
                  <Checkbox
                    name={option.value ? "colors" : undefined}
                    value={option.value}
                    checked={selectedColors.includes(option.value)}
                    onChange={() =>
                      setSelectedColors((selected) =>
                        !option.value
                          ? []
                          : selected.includes(option.value)
                            ? selected.filter((color) => color !== option.value)
                            : [...selected, option.value],
                      )
                    }
                    className="peer sr-only"
                  />
                  <span className="flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/10 px-2 py-2 text-xs font-medium text-primary/70 transition hover:border-primary/25 peer-checked:border-deep-accent peer-checked:bg-deep-accent/6 peer-checked:text-deep-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-deep-accent">
                    {"swatch" in option && (
                      <span
                        aria-hidden="true"
                        className="size-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                        style={{ backgroundColor: option.swatch }}
                      />
                    )}
                    <span className="break-words">{option.label}</span>
                  </span>
                </label>
              ))}
            </div>
            <FilterApplyButton
              visible={changed(selectedColors, filters.colors)}
            />
          </fieldset>
        </FilterSection>
        <FilterSection
          name="contactTypes"
          group={filterGroup}
          label={t("sell.contact")}
          count={selectedContactTypes.length}
          alignEnd
        >
          <MultiSelect
            name="contactTypes"
            label={t("sell.contact")}
            options={contactTypes.map((type) => ({
              value: type,
              label: t(`sell.contactTypes.${type}`),
            }))}
            value={selectedContactTypes}
            onChange={setSelectedContactTypes}
          />
          <FilterApplyButton
            visible={changed(selectedContactTypes, filters.contactTypes)}
          />
        </FilterSection>
        {(activeCount > 0 || hasPendingChanges) && (
          <div
            className="ms-auto flex items-center gap-2 self-center"
            data-filter-actions
          >
            {activeCount > 0 && (
              <Link
                href={resetHref}
                className="px-3 py-2.5 text-xs font-semibold text-primary/60 transition hover:text-primary hover:underline"
              >
                {t("filters.reset")}
              </Link>
            )}
            <FilterApplyButton
              visible={hasPendingChanges}
              className="flex justify-end"
            />
          </div>
        )}
      </Form>
    </aside>
  )
}
