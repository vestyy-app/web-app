import type { ApiResult } from "./result"

export const METADATA_TTL_MS = 3 * 60 * 60 * 1000

interface PersistentMetadata<T> {
  key: string
  cookie: string
  parse: (data: unknown) => T
}

export interface CachedMetadata<T> {
  (): Promise<ApiResult<T>>
  getSnapshot: () => T | null
  subscribe: (listener: () => void) => () => void
}

/** Share in-flight reads and successful results; failures remain retryable. */
export function cacheMetadata<T>(
  load: () => Promise<ApiResult<T>>,
  ttlMs = METADATA_TTL_MS,
  persistent?: PersistentMetadata<T>,
): CachedMetadata<T> {
  let pending: Promise<ApiResult<T>> | undefined
  let cached: ApiResult<T> | undefined
  let expiresAt = 0
  let persistenceUnavailable = false
  let refreshTimer: ReturnType<typeof setTimeout> | undefined
  let restoredEntry: string | null = null
  const listeners = new Set<() => void>()

  const canPersist = () =>
    persistent && typeof window !== "undefined" && !persistenceUnavailable

  function scheduleRefresh() {
    if (!canPersist()) return
    clearTimeout(refreshTimer)
    refreshTimer = setTimeout(
      () => {
        void read().catch(() => undefined)
      },
      Math.max(1, expiresAt - Date.now()),
    )
  }

  function restore() {
    if (!persistent || !canPersist()) return
    try {
      const raw = localStorage.getItem(persistent.key)
      const entry = JSON.parse(raw ?? "null")
      const fetchedAt = Number(
        document.cookie
          .split("; ")
          .find((cookie) => cookie.startsWith(`${persistent.cookie}=`))
          ?.split("=")[1],
      )
      if (
        !entry ||
        !Number.isSafeInteger(entry.fetchedAt) ||
        fetchedAt !== entry.fetchedAt ||
        fetchedAt > Date.now() ||
        Date.now() - fetchedAt >= ttlMs
      ) {
        cached = undefined
        return
      }
      // React requires the same snapshot reference while the store is unchanged.
      if (raw === restoredEntry && cached) return
      cached = { success: true, data: persistent.parse(entry.data) }
      expiresAt = fetchedAt + ttlMs
      restoredEntry = raw
    } catch {
      // Malformed data is a cache miss; blocked storage falls back to memory.
      cached = undefined
    }
  }

  function persist(data: T, fetchedAt: number) {
    if (!persistent || !canPersist()) return
    try {
      const raw = JSON.stringify({ fetchedAt, data })
      localStorage.setItem(persistent.key, raw)
      restoredEntry = raw
      document.cookie = `${persistent.cookie}=${fetchedAt}; Max-Age=${Math.floor(ttlMs / 1000)}; Path=/; SameSite=Lax${
        window.location.protocol === "https:" ? "; Secure" : ""
      }`
      persistenceUnavailable = !document.cookie
        .split("; ")
        .includes(`${persistent.cookie}=${fetchedAt}`)
    } catch {
      persistenceUnavailable = true
    }
  }

  function read(): Promise<ApiResult<T>> {
    if (pending) return pending
    restore()
    if (cached && Date.now() < expiresAt) {
      scheduleRefresh()
      return Promise.resolve(cached)
    }

    pending = Promise.resolve()
      .then(load)
      .then((result) => {
        if (result.success) {
          cached = result
          const fetchedAt = Date.now()
          expiresAt = fetchedAt + ttlMs
          persist(result.data, fetchedAt)
          scheduleRefresh()
          listeners.forEach((listener) => listener())
        }
        return result
      })
      .finally(() => {
        pending = undefined
      })
    return pending
  }
  function getSnapshot(): T | null {
    if (typeof window === "undefined") return null
    restore()
    return cached?.success && Date.now() < expiresAt ? cached.data : null
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    if (getSnapshot() !== null) scheduleRefresh()
    // Another tab may refresh or remove the shared localStorage entry.
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === persistent?.key) listener()
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  }

  return Object.assign(read, { getSnapshot, subscribe })
}
