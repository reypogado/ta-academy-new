import { useCallback, useEffect, useState } from 'react'
import type { QueryConstraint } from 'firebase/firestore'
import { repo, type CollectionKey } from './firestore'
import type { BaseDoc } from '../types'

/**
 * Load a collection (optionally filtered) with loading/error state and a
 * `reload` callback. Re-runs when `deps` change.
 */
export function useCollection<T extends BaseDoc>(
  key: CollectionKey,
  constraints: QueryConstraint[] = [],
  deps: unknown[] = [],
) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await repo<T>(key).getAll(constraints))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ...deps])

  useEffect(() => {
    void reload()
  }, [reload])

  return { data, loading, error, reload, setData }
}
