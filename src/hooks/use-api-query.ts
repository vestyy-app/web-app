"use client"

/**
 * Options for {@link useApiQuery}.
 */
/** Dependencies that trigger a refetch (like `useEffect` deps) */
/** Set to false to delay the request (default: true) */
/** Re-runs the query manually */

/**
 * Runs a server action automatically and exposes its loading/data/error state.
 *
 * Use this for reads that should happen on mount or when dependencies change.
 * It removes the repeated `useState` + `useEffect` + `setLoading` boilerplate
 * from every page/component.
 *
 * @example
 * ```ts
 * const { data: categories, loading } = useApiQuery(
 *   profileApi.getCategories,
 *   { critical: true, loading: false } // must-have data: failure shows a severe error and goes to /error
 * );
 *
 * const { data: listings, loading } = useApiQuery(
 *   () => listingsApi.list(page - 1, limit),
 *   { deps: [page, limit] }
 * );
 * ```
 */
// `deps` intentionally controls when the query re-runs.
// eslint-disable-next-line react-hooks/exhaustive-deps
// The server snapshot stays empty for hydration. Client mounts can use valid
// browser cache data immediately, without waiting for the asynchronous action.

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type DependencyList,
} from "react"
import {
  useApiAction,
  type UseApiActionOptions,
  type UseApiActionResult,
} from "@/hooks/use-api-action"
import type { ApiResult } from "@/lib/api/result"
import { useSessionState } from "@/components/shared/SessionBootstrap"
import type { CachedMetadata } from "@/lib/api/metadata-cache"

const emptySnapshot = () => null
const emptySubscribe = () => () => {}

interface QueryAction<T> extends Partial<CachedMetadata<T>> {
  sessionIndependent?: boolean
  (): Promise<ApiResult<T>>
}

export interface UseApiQueryOptions<T> extends UseApiActionOptions<T> {
  deps?: DependencyList
  enabled?: boolean
}

export interface UseApiQueryResult<T> extends UseApiActionResult<[], T> {
  refetch: () => Promise<ApiResult<T>>
}
export function useApiQuery<T>(
  action: QueryAction<T>,
  options: UseApiQueryOptions<T> = {},
): UseApiQueryResult<T> {
  const { deps = [], enabled = true, ...actionOptions } = options
  const { ready } = useSessionState()
  const sessionReady = ready || action.sessionIndependent === true
  const cachedData = useSyncExternalStore(
    action.subscribe ?? emptySubscribe,
    enabled ? (action.getSnapshot ?? emptySnapshot) : emptySnapshot,
    emptySnapshot,
  )

  const { execute, ...state } = useApiAction(action, {
    ...actionOptions,
    initialData: actionOptions.initialData ?? cachedData,
    initialLoading:
      actionOptions.initialLoading ?? (enabled && cachedData === null),
  })

  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  useEffect(() => {
    if (enabledRef.current && sessionReady) {
      void execute()
    }
  }, [...deps, sessionReady])

  return {
    ...state,
    data: cachedData ?? state.data,
    loading: cachedData === null && state.loading,
    execute,
    refetch: execute,
  }
}
