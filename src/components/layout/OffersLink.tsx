"use client"

import MenuTooltip from "./MenuTooltip"

import PanelButton from "@/components/shared/PanelButton"
import { useTranslations } from "next-intl"
import { OfferIcon } from "@/components/shared/Icons"
import { TagIcon as AnimatedOfferIcon } from "iconimotion"
import { headerActionClassName } from "./header-styles"
import { useOffersPanel } from "@/components/offers/OffersPanelProvider"
import { useRealtimeNotifications } from "@/components/shared/RealtimeProvider"

interface OffersLinkProps {
  menu?: boolean
  onNavigate?: () => void
}

export default function OffersLink({
  menu = false,
  onNavigate,
}: OffersLinkProps) {
  const t = useTranslations("offers")
  const { panel } = useOffersPanel()
  const { unreadOffers } = useRealtimeNotifications()
  const count = unreadOffers.length
  return (
    <MenuTooltip label={t("title")} disabled={menu || Boolean(panel)}>
      <PanelButton
        panel={{ type: "offers" }}
        onClick={onNavigate}
        aria-label={count ? t("badge", { count }) : t("title")}
        data-offers-trigger
        aria-haspopup="dialog"
        aria-expanded={Boolean(panel)}
        aria-current={panel ? "page" : undefined}
        className={
          menu
            ? "flex items-center gap-3 px-4 py-4 text-primary/70 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
            : `${headerActionClassName} hidden w-auto gap-2 px-3.5 pt-0 text-sm font-semibold lg:flex lg:w-auto`
        }
      >
        {menu && <AnimatedOfferIcon size={20} className="shrink-0" />}
        <span className="inline-flex items-center gap-2" dir="ltr">
          {count > 0 && (
            <span
              aria-hidden="true"
              data-offers-badge
              className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold leading-none text-white"
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
          <span dir="auto">{t("title")}</span>
        </span>
      </PanelButton>
    </MenuTooltip>
  )
}
