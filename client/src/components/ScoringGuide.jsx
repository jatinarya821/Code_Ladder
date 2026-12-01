import { useEffect, useState } from 'react'
import { scoring } from '../data/practice'

const apiBase = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '/api/v1' : '')

export default function ScoringGuide() {
  const [catalog, setCatalog] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!apiBase) return
    const controller = new AbortController()
    async function loadCatalog() {
      try {
        const response = await fetch(apiBase.replace(/\/$/, '') + '/catalog', { signal: controller.signal })
        if (!response.ok) throw new Error('Catalog unavailable')
        const data = await response.json()
        if (data.version !== 1 || ![data.platforms, data.topics, data.difficulties].every(Array.isArray)) {
          throw new Error('Unsupported catalog')
        }
        setCatalog(data)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    loadCatalog()
    return () => controller.abort()
  }, [])

  return <section className="panel side-card" id="scoring" aria-labelledby="guide-title">
    <h2 id="guide-title">Scoring guide</h2>
    <p>Each solve earns points based on difficulty.</p>
    <dl className="difficulty-list">{(catalog?.difficulties || scoring).map(({ label, points, key }) =>
      <div key={key}><dt><i className={'difficulty dot-' + key} />{label}</dt><dd>{points} {points === 1 ? 'point' : 'points'}</dd></div>)}</dl>
    {catalog && <details className="catalog">
      <summary>Platforms and topics</summary>
      <h3>Platforms</h3><p>{catalog.platforms.map(item => item.label).join(', ')}</p>
      <h3>Topics</h3><p>{catalog.topics.map(item => item.label).join(', ')}</p>
    </details>}
    {failed && <p role="status">Catalog unavailable. Showing sample scoring.</p>}
  </section>
}
