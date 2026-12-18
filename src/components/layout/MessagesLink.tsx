"use client"

import MenuTooltip from "./MenuTooltip"

import PanelButton from "@/components/shared/PanelButton"
import { useChatPanel } from "@/components/chats/ChatPanelProvider"
import { useTranslations } from "next-intl"
import { MessageIcon } from "@/components/shared/Icons"
import { MessagesIcon as AnimatedMessagesIcon } from "iconimotion"
import CountBadge from "@/components/shared/CountBadge"
import { useRealtimeChat } from "@/components/shared/RealtimeProvider"
import { headerActionClassName } from "./header-styles"

interface MessagesLinkProps {
  menu?: boolean
  onNavigate?: () => void
}

export default function MessagesLink({
  menu = false,
  onNavigate,
}: MessagesLinkProps) {
  const t = useTranslations("chats")
  const { panel } = useChatPanel()
  const { unreadCount } = useRealtimeChat()
  return (
    <MenuTooltip label={t("title")} disabled={menu || Boolean(panel)}>
      <PanelButton
        panel={{ type: "chat" }}
        onClick={onNavigate}
        aria-label={
          unreadCount ? t("badge", { count: unreadCount }) : t("title")
        }
        aria-current={panel ? "page" : undefined}
        data-tour="messages"
        data-chat-trigger
        className={
          menu
            ? "relative flex items-center gap-3 px-4 py-4 text-primary/70 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
            : `${headerActionClassName} hidden lg:flex`
        }
      >
        <AnimatedMessagesIcon size={20} className="shrink-0" />
        {menu && t("title")}
        <CountBadge count={unreadCount} inline={menu} />
      </PanelButton>
    </MenuTooltip>
  )
}
