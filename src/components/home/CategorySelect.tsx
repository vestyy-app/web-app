"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { useTranslations } from "next-intl"
import SelectInput, {
  type SelectOption,
} from "@/components/shared/forms/SelectInput"
import type { Category } from "@/lib/api/schemas"
import { categorySlug } from "@/lib/category-utils"

function categoryOptions(
  categories: Category[],
  label: (name: string) => string,
  names: string[] = [],
): SelectOption[] {
  return categories.flatMap((category) => {
    const path = [...names, category.name]
    return [
      {
        value: path.map(categorySlug).join("/"),
        label: path.map(label).join(" / "),
      },
      ...categoryOptions(category.subCategories ?? [], label, path),
    ]
  })
}

export default function CategorySelect({
  categories,
  value,
  onChange,
  disabled = false,
}: {
  categories: Category[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const t = useTranslations()
  const label = useMetadataLabel()
  const groups = categories.map((category) => ({
    label: label(category.name),
    options: categoryOptions([category], label),
  }))
  return (
    <div data-category-select>
      <SelectInput
        name="category"
        label={t("filters.categories")}
        options={groups}
        value={value}
        onChange={onChange}
        disabled={disabled}
        classNamePrefix="category-select"
      />
    </div>
  )
}
