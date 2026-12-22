import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getTranslations } from "next-intl/server"
import NotificationProvider from "@/components/shared/NotificationProvider"
import GlobalLoadingProvider from "@/components/shared/GlobalLoadingProvider"
import SessionBootstrap from "@/components/shared/SessionBootstrap"
import AccountIdentityProvider from "@/components/shared/AccountIdentityProvider"
import TelemetryIdentity from "@/components/shared/TelemetryIdentity"
import RealtimeProvider from "@/components/shared/RealtimeProvider"
import ChatPanelProvider from "@/components/chats/ChatPanelProvider"
import ChatDrawer from "@/components/chats/ChatDrawer"
import OffersPanelProvider from "@/components/offers/OffersPanelProvider"
import OffersDrawer from "@/components/offers/OffersDrawer"
import NotificationsPanelProvider from "@/components/notifications/NotificationsPanelProvider"
import NotificationsDrawer from "@/components/notifications/NotificationsDrawer"
import { AUTH_INDICATOR_COOKIE, AUTH_TOKEN_COOKIE } from "@/constants/auth"
import { localeDirection, type Locale } from "@/i18n/config"
import { TooltipProvider } from "@/components/ui/tooltip"
import { IconiMotionProvider } from "iconimotion"
import FirstVisitTour from "@/components/onboarding/FirstVisitTour"
import StoreInvitationsProvider from "@/components/pro/StoreInvitationsProvider"
import "./globals.css"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")

  return {
    title: t("title"),
    description: t("description"),
    icons: {
      icon: [
        { url: "/favicon/favicon.ico" },
        {
          url: "/favicon/favicon-16x16.png",
          sizes: "16x16",
          type: "image/png",
        },
        {
          url: "/favicon/favicon-32x32.png",
          sizes: "32x32",
          type: "image/png",
        },
      ],
      apple: {
        url: "/favicon/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = (await getLocale()) as Locale
  const cookieStore = await cookies()
  const authenticated = cookieStore.get(AUTH_INDICATOR_COOKIE)?.value === "1"
  const needsRefresh =
    authenticated && !cookieStore.get(AUTH_TOKEN_COOKIE)?.value

  return (
    <html lang={locale} dir={localeDirection(locale)}>
      <body>
        <Analytics />
        <SpeedInsights />
        <NextIntlClientProvider>
          <IconiMotionProvider>
            <TooltipProvider>
              <GlobalLoadingProvider>
                <ChatPanelProvider>
                  <OffersPanelProvider>
                    <NotificationsPanelProvider>
                      <NotificationProvider>
                        <SessionBootstrap
                          needsRefresh={needsRefresh}
                          initialAuthenticated={authenticated}
                        >
                          <AccountIdentityProvider>
                            <TelemetryIdentity />
                            <RealtimeProvider>
                              <StoreInvitationsProvider>
                                <FirstVisitTour />
                                {children}
                                <ChatDrawer />
                                <OffersDrawer />
                                <NotificationsDrawer />
                              </StoreInvitationsProvider>
                            </RealtimeProvider>
                          </AccountIdentityProvider>
                        </SessionBootstrap>
                      </NotificationProvider>
                    </NotificationsPanelProvider>
                  </OffersPanelProvider>
                </ChatPanelProvider>
              </GlobalLoadingProvider>
            </TooltipProvider>
          </IconiMotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
