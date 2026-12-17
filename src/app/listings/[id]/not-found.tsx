import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { SearchIcon } from "@/components/shared/Icons"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"

export default async function ListingNotFound() {
  const t = await getTranslations("listingDetail")

  return (
    <main className="main-container page-main grid min-h-[60vh] place-items-center pb-12">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchIcon />
          </EmptyMedia>
          <EmptyTitle>
            <h1>{t("missingTitle")}</h1>
          </EmptyTitle>
          <EmptyDescription>{t("missingDescription")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link
            href="/search"
            className="inline-block rounded-full bg-primary px-6 py-3 text-sm font-bold text-white"
          >
            {t("back")}
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  )
}
