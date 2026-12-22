"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import RealtimeListener from "@/components/shared/RealtimeListener"
import {
  chatNamespace,
  type ChatMessage,
  type Notification,
  type RealtimeEvent,
} from "@/lib/realtime-events"
import {
  getNotificationsAction,
  getUnreadOffersAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from "@/lib/actions/notifications"
import { useSessionState } from "./SessionBootstrap"
import { isAuthenticated } from "@/lib/auth"
import { resolveRealtimeEvent } from "@/lib/events/realtime-event-resolver"
import { useNotifications } from "@/components/shared/NotificationProvider"
import { useEventToastResolver } from "@/components/events/resolvers/event-toast-resolver"
import { useChatActivity } from "@/hooks/use-chat-activity"

type UnreadOffer = {
  id: string
  offerId: string | null
}

interface InboxState {
  notifications: Notification[]
  unreadOffers: UnreadOffer[]
  unreadCount: number
  loading: boolean
  saving: boolean
  error: boolean
}
interface RealtimeContextValue extends InboxState {
  retry: () => void
  markRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  markOffersRead: (offerIds: string[]) => Promise<void>
}
const empty: InboxState = {
  notifications: [],
  unreadOffers: [],
  unreadCount: 0,
  loading: false,
  saving: false,
  error: false,
}
const RealtimeContext = createContext<RealtimeContextValue | null>(null)
interface ChatEventsState {
  messages: ChatMessage[]
  revision: number
  session: number
}
interface ChatContextValue extends ChatEventsState {
  unreadByChat: Record<string, number>
  unreadCount: number
  watchChat: (id: string) => () => void
}
const ChatEventsContext = createContext<ChatContextValue | null>(null)

function mergeOffers(current: UnreadOffer[], incoming: UnreadOffer[]) {
  return [
    ...new Map(
      [...current, ...incoming].map((item) => [item.id, item]),
    ).values(),
  ]
}

function offerReference(item: Notification): UnreadOffer {
  return {
    id: item.id,
    offerId:
      typeof item.payload.offerId === "string" ? item.payload.offerId : null,
  }
}

function merge(current: Notification[], incoming: Notification[]) {
  const byId = new Map(current.map((item) => [item.id, item]))
  for (const item of incoming) byId.set(item.id, item)
  return [...byId.values()].sort(
    (a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      b.id.localeCompare(a.id),
  )
}

export default function RealtimeProvider({
  children,
}: {
  children: ReactNode
}) {
  const { ready } = useSessionState()
  const sessionReady = useRef(ready)
  sessionReady.current = ready
  const { notify } = useNotifications()
  const resolveToast = useEventToastResolver()
  const toastResolver = useRef(resolveToast)
  toastResolver.current = resolveToast
  const {
    unreadByChat,
    unreadCount: unreadChats,
    connect,
    incoming,
    watchChat,
    reset: resetChatActivity,
  } = useChatActivity()
  const seenEvents = useRef(new Set<string>())
  const pendingNotifications = useRef(new Map<string, Notification>())
  const markReadRef = useRef<(id: string) => Promise<void>>(async () => {})
  const [state, setState] = useState<InboxState>(empty)
  const [chatEvents, setChatEvents] = useState<ChatEventsState>({
    messages: [],
    revision: 0,
    session: 0,
  })
  const stateRef = useRef(state)
  stateRef.current = state
  const mounted = useRef(true)
  const session = useRef(0)
  const request = useRef(0)
  const mutating = useRef(false)
  const retryRead = useRef<(() => Promise<void>) | null>(null)

  const initialized = useRef<number | null>(null)
  const initializing = useRef<{
    session: number
    promise: Promise<void>
  } | null>(null)
  const loadInitial = useCallback(() => {
    if (
      !sessionReady.current ||
      !isAuthenticated() ||
      initialized.current === session.current
    )
      return Promise.resolve()
    if (initializing.current?.session === session.current)
      return initializing.current.promise
    const current = ++request.current
    const currentSession = session.current
    const flight = { session: currentSession, promise: Promise.resolve() }
    initializing.current = flight
    setState((value) => ({ ...value, loading: true, error: false }))
    flight.promise = (async () => {
      try {
        const [result, offers] = await Promise.all([
          getNotificationsAction(),
          getUnreadOffersAction(),
        ])
        if (
          !mounted.current ||
          current !== request.current ||
          currentSession !== session.current
        )
          return
        if (!isAuthenticated()) {
          setState(empty)
          return
        }
        if (!result.success || !offers.success) {
          setState((value) => ({ ...value, error: true }))
          return
        }
        const data = result.data
        for (const item of data.items) {
          pendingNotifications.current.delete(item.id)
          seenEvents.current.add(`notification:${item.id}`)
        }
        const pending = [...pendingNotifications.current.values()]
        initialized.current = currentSession
        const next: InboxState = {
          ...stateRef.current,
          notifications: merge(
            stateRef.current.notifications,
            data.items,
          ).slice(0, 5),
          unreadOffers: mergeOffers(
            offers.data,
            pending
              .filter((item) => item.type === "offer-sent" && !item.readAt)
              .map(offerReference),
          ),
          unreadCount:
            data.unreadCount + pending.filter((item) => !item.readAt).length,
        }
        stateRef.current = next
        setState(next)
        pendingNotifications.current.clear()
      } catch {
        if (mounted.current && current === request.current)
          setState((value) => ({ ...value, error: true }))
      } finally {
        if (mounted.current && current === request.current)
          setState((value) => ({ ...value, loading: false }))
        if (initializing.current === flight) initializing.current = null
      }
    })()
    return flight.promise
  }, [])
  const retry = useCallback(() => {
    if (initialized.current === session.current) void retryRead.current?.()
    else void loadInitial()
  }, [loadInitial])
  const reset = useCallback(() => {
    ++session.current
    ++request.current
    initialized.current = null
    mutating.current = false
    retryRead.current = null
    stateRef.current = empty
    seenEvents.current.clear()
    pendingNotifications.current.clear()
    resetChatActivity()
    setState(empty)
    setChatEvents((value) => ({
      messages: [],
      revision: value.revision + 1,
      session: value.session + 1,
    }))
    void loadInitial()
  }, [loadInitial, resetChatActivity])

  useEffect(() => {
    mounted.current = true
    void loadInitial()
    return () => {
      mounted.current = false
      ++session.current
      ++request.current
    }
  }, [loadInitial, ready])

  const receive = useCallback(
    (event: RealtimeEvent) => {
      if (!isAuthenticated()) return
      const resolved = resolveRealtimeEvent(event)
      if (!resolved) return
      const eventId =
        resolved.type === "chat"
          ? `chat:${resolved.message.id}`
          : `notification:${resolved.notification.id}`
      if (seenEvents.current.has(eventId)) return
      seenEvents.current.add(eventId)
      if (resolved.type === "chat") {
        const message = resolved.message
        const recipientId = event.channel.split("/").pop()!
        connect(recipientId)
        if (message.system || message.senderId !== recipientId) {
          incoming(message.chatId)
          notify.event(toastResolver.current(resolved))
        }
        setChatEvents((value) =>
          value.messages.some((item) => item.id === message.id)
            ? value
            : {
                ...value,
                messages: [...value.messages, message].slice(-100),
                revision: value.revision + 1,
              },
        )
        return
      }
      const item = resolved.notification
      const known = stateRef.current.notifications.find(
        (notification) => notification.id === item.id,
      )
      if (!known && initialized.current !== session.current)
        pendingNotifications.current.set(item.id, item)
      if (!item.readAt && !known?.readAt) {
        const toast = toastResolver.current(resolved)
        notify.event({
          ...toast,
          action: toast.action
            ? {
                ...toast.action,
                onClick: () => {
                  void markReadRef.current(item.id)
                },
              }
            : undefined,
        })
      }
      setState((value) =>
        value.notifications.some((notification) => notification.id === item.id)
          ? value
          : {
              ...value,
              notifications: merge(value.notifications, [item]).slice(0, 5),
              unreadOffers:
                item.type === "offer-sent" && !item.readAt
                  ? mergeOffers(value.unreadOffers, [offerReference(item)])
                  : value.unreadOffers,
              unreadCount: value.unreadCount + (item.readAt ? 0 : 1),
            },
      )
    },
    [connect, incoming, notify],
  )

  const subscribed = useCallback(
    (channel: string) => {
      if (channel.startsWith(`/${chatNamespace}/`)) {
        connect(channel.split("/").pop()!)
        setChatEvents((value) => ({ ...value, revision: value.revision + 1 }))
      }
    },
    [connect],
  )

  const updateRead = useCallback(
    async (ids?: string[]) => {
      if (!isAuthenticated() || mutating.current) return
      mutating.current = true
      const currentSession = session.current
      await loadInitial()
      if (!mounted.current || currentSession !== session.current) return
      const knownUnreadIds = new Set([
        ...stateRef.current.notifications
          .filter((item) => !item.readAt)
          .map((item) => item.id),
        ...stateRef.current.unreadOffers.map((item) => item.id),
      ])
      const unreadAtStart = stateRef.current.unreadCount
      retryRead.current = () => updateRead(ids)
      const knownIds = new Set(
        [
          ...stateRef.current.notifications,
          ...stateRef.current.unreadOffers,
        ].map((item) => item.id),
      )
      setState((value) => ({
        ...value,
        saving: true,
        loading: false,
        error: false,
      }))
      try {
        let readFailed = false
        if (ids) {
          const results = await Promise.all(ids.map(markNotificationReadAction))
          if (!mounted.current || currentSession !== session.current) return
          const read = results.flatMap((result) =>
            result.success ? [result.data] : [],
          )
          const readIds = new Set(read.map((item) => item.id))
          readFailed = results.some((result) => !result.success)
          for (const id of readIds) pendingNotifications.current.delete(id)
          setState((value) => ({
            ...value,
            error: readFailed,
            notifications: value.notifications.map(
              (item) => read.find((updated) => updated.id === item.id) ?? item,
            ),
            unreadCount: Math.max(
              0,
              value.unreadCount -
                [...readIds].filter((id) => knownUnreadIds.has(id)).length,
            ),
            unreadOffers: value.unreadOffers.filter(
              (item) => !readIds.has(item.id),
            ),
          }))
        } else {
          const result = await markAllNotificationsReadAction()
          if (!mounted.current || currentSession !== session.current) return
          if (!result.success) {
            setState((value) => ({ ...value, error: true }))
            return
          }
          for (const id of knownIds) pendingNotifications.current.delete(id)
          setState((value) => ({
            ...value,
            notifications: value.notifications.map((item) =>
              knownIds.has(item.id)
                ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
                : item,
            ),
            unreadOffers: value.unreadOffers.filter(
              (item) => !knownIds.has(item.id),
            ),
            unreadCount: Math.max(0, value.unreadCount - unreadAtStart),
          }))
        }
        if (!readFailed) retryRead.current = null
      } catch {
        if (mounted.current && currentSession === session.current)
          setState((value) => ({ ...value, error: true }))
      } finally {
        if (mounted.current && currentSession === session.current) {
          mutating.current = false
          setState((value) => ({ ...value, saving: false }))
        }
      }
    },
    [loadInitial],
  )
  const markRead = useCallback((id: string) => updateRead([id]), [updateRead])
  const markAllRead = useCallback(() => updateRead(), [updateRead])
  const markOffersRead = useCallback(
    (offerIds: string[]) => {
      const visible = new Set(offerIds)
      const ids = stateRef.current.unreadOffers
        .filter((item) => item.offerId !== null && visible.has(item.offerId))
        .map((item) => item.id)
      return ids.length ? updateRead(ids) : Promise.resolve()
    },
    [updateRead],
  )
  markReadRef.current = markRead

  return (
    <RealtimeContext.Provider
      value={{
        ...state,
        retry,
        markRead,
        markAllRead,
        markOffersRead,
      }}
    >
      {ready && (
        <RealtimeListener
          onEvent={receive}
          onSessionChanged={reset}
          onSubscribed={subscribed}
        />
      )}
      <ChatEventsContext.Provider
        value={{
          ...chatEvents,
          unreadByChat,
          unreadCount: unreadChats,
          watchChat,
        }}
      >
        {children}
      </ChatEventsContext.Provider>
    </RealtimeContext.Provider>
  )
}

export function useRealtimeChat() {
  const value = useContext(ChatEventsContext)
  if (!value) throw new Error("useRealtimeChat requires RealtimeProvider")
  return value
}

export function useRealtimeNotifications() {
  const value = useContext(RealtimeContext)
  if (!value)
    throw new Error("useRealtimeNotifications requires RealtimeProvider")
  return value
}
