"use client"
// The upper end represents no price limit; expand it for saved filters.
import { useEffect, useState } from "react"
import FilterApplyButton from "./FilterApplyButton"
import * as Slider from "@radix-ui/react-slider"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { localeDirection, type Locale } from "@/i18n/config"

function price(value?: string) {
  if (!value?.trim()) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

export default function PriceRangeFilter({
  minPrice,
  maxPrice,
  onChange,
}: {
  minPrice?: string
  maxPrice?: string
  onChange?: (range: {
    minimum: number
    maximum: number | undefined
    dirty: boolean
  }) => void
}) {
  const t = useTranslations()
  const format = useFormatter()
  const locale = useLocale() as Locale
  const initialMin = price(minPrice) ?? 0
  const initialMax = price(maxPrice)
  const [ceiling, setCeiling] = useState(
    Math.ceil(Math.max(5000, initialMin + 1000, initialMax ?? 0) / 1000) * 1000,
  )
  const [minimumInput, setMinimumInput] = useState(minPrice ?? "")
  const [maximumInput, setMaximumInput] = useState(maxPrice ?? "")
  const minimumValue = price(minimumInput) ?? 0
  const maximumValue = price(maximumInput)
  const unlimited = maximumValue === undefined
  const values = [minimumValue, Math.max(minimumValue, maximumValue ?? ceiling)]
  const dirty = minimumValue !== initialMin || maximumValue !== initialMax
  useEffect(() => {
    onChange?.({ minimum: minimumValue, maximum: maximumValue, dirty })
  }, [minimumValue, maximumValue, dirty, onChange])
  const expandRange = (value: string) => {
    const next = price(value)
    if (next !== undefined) {
      setCeiling((current) => Math.max(current, Math.ceil(next / 1000) * 1000))
    }
  }
  const inputClass =
    "mt-1 min-h-10 w-full min-w-0 rounded-lg border border-primary/15 bg-white px-2.5 py-2 text-sm font-semibold tabular-nums outline-none transition focus:border-deep-accent focus:ring-2 focus:ring-deep-accent/15"
  const amount = (value: number) =>
    `${format.number(value)} ${t("common.currency")}`
  const maximum = unlimited ? t("filters.noPriceLimit") : amount(values[1])

  return (
    <fieldset className="min-w-0">
      <legend className="float-start mb-3 w-full text-sm font-bold">
        {t("filters.price", { currency: t("common.currency") })}
      </legend>
      <div className="clear-both grid grid-cols-2 gap-3 text-sm">
        <label className="min-w-0">
          <span className="block text-xs text-primary/55">
            {t("filters.min")}
          </span>
          <input
            type="number"
            inputMode="decimal"
            name="minPrice"
            min={0}
            max={maximumValue}
            step="any"
            value={minimumInput}
            placeholder="0"
            onChange={(event) => {
              setMinimumInput(event.target.value)
              expandRange(event.target.value)
            }}
            className={inputClass}
          />
        </label>
        <label className="min-w-0">
          <span className="block text-xs text-primary/55">
            {t("filters.max")}
          </span>
          <input
            type="number"
            inputMode="decimal"
            name="maxPrice"
            min={minimumValue}
            step="any"
            value={maximumInput}
            placeholder={t("filters.noPriceLimit")}
            onChange={(event) => {
              setMaximumInput(event.target.value)
              expandRange(event.target.value)
            }}
            className={inputClass}
          />
        </label>
      </div>
      <Slider.Root
        data-price-slider
        dir={localeDirection(locale)}
        min={0}
        max={ceiling}
        step={1}
        minStepsBetweenThumbs={0}
        preserveThumbOrder
        value={values}
        onValueChange={(next) => {
          setMinimumInput(next[0] === 0 ? "" : String(next[0]))
          if (next[1] !== values[1]) {
            setMaximumInput(next[1] === ceiling ? "" : String(next[1]))
          }
        }}
        className="relative mt-2 flex h-11 w-full touch-none select-none items-center"
      >
        <Slider.Track className="relative h-1.5 grow rounded-full bg-primary/12">
          <Slider.Range className="absolute h-full rounded-full bg-deep-accent" />
        </Slider.Track>
        <Slider.Thumb
          aria-label={t("filters.min")}
          aria-valuetext={amount(values[0])}
          className="block size-6 cursor-grab rounded-full border-2 border-deep-accent bg-white shadow-sm outline-none transition-shadow hover:ring-4 hover:ring-deep-accent/10 focus-visible:ring-4 focus-visible:ring-deep-accent/20 active:cursor-grabbing"
        />
        <Slider.Thumb
          aria-label={t("filters.max")}
          aria-valuetext={maximum}
          className="block size-6 cursor-grab rounded-full border-2 border-deep-accent bg-white shadow-sm outline-none transition-shadow hover:ring-4 hover:ring-deep-accent/10 focus-visible:ring-4 focus-visible:ring-deep-accent/20 active:cursor-grabbing"
        />
      </Slider.Root>
      <div
        aria-hidden="true"
        className="flex justify-between text-[11px] text-primary/45"
      >
        <span>{format.number(0)}</span>
        <span>{format.number(ceiling)}+</span>
      </div>
      <FilterApplyButton visible={dirty} />
    </fieldset>
  )
}
