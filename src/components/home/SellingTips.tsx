import { useId } from "react"
import { useTranslations } from "next-intl"
import { CameraIcon, FileTextIcon, TagIcon } from "lucide-react"

const tips = [
  { key: "photos", icon: CameraIcon },
  { key: "description", icon: FileTextIcon },
  { key: "price", icon: TagIcon },
] as const

export default function SellingTips() {
  const t = useTranslations("home.sellingTips")
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      data-selling-tips
      className="border border-primary/10 bg-white px-5 pt-5 pb-2"
    >
      <h2 id={titleId} className="mb-2 text-lg font-black">
        {t("title")}
      </h2>
      <ul className="divide-y divide-primary/8">
        {tips.map(({ key, icon: Icon }) => (
          <li key={key} className="flex items-start gap-3 py-3">
            <Icon
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-primary/45"
            />
            <span className="text-sm leading-relaxed text-primary/75">
              {t(key)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
