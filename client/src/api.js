import { useEffect, useState } from 'react'

export const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '/api/v1' : '')).replace(/\/$/, '')

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  if (!apiBase) throw new Error('The API address has not been configured.')
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = 'Bearer ' + token
  const response = await fetch(apiBase + path, { method, headers, body: JSON.stringify(body), signal })
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const localProxyFailed = import.meta.env.DEV && apiBase === '/api/v1' && response.status >= 500 && !data
    const message = localProxyFailed
      ? 'The local API is unavailable. Check that the server is listening on port 4000, then retry.'
      : 'The service is unavailable. Please try again.'
    throw Object.assign(new Error(data?.error || message), { status: response.status })
  }
  return data
}

export function useRequest(load, key) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, load, attempt, data })
    }).catch(err => {
      if (!controller.signal.aborted) setResult({ key, load, attempt, error: err.message })
    })
    return () => controller.abort()
  }, [load, key, attempt])
  const current = result?.key === key && result.load === load && result.attempt === attempt ? result : {}
  return { ...current, retry: () => setAttempt(n => n + 1) }
}

export async function loadGroups(signal) {
  const groups = []
  for (let page = 1; ; page++) {
    const data = await api('/groups?limit=100&page=' + page, { signal })
    groups.push(...data.items)
    if (!data.hasMore) return groups
  }
}
export const loadCatalog = signal => api('/catalog', { signal })
export const categories = [['platform', 'Platform', 'platforms'], ['topic', 'Topic', 'topics'], ['difficulty', 'Difficulty', 'difficulties']]
