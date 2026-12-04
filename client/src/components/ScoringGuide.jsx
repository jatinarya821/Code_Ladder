import { useEffect, useState } from 'react'
import { scoring } from '../data/practice'

import { apiBase, loadCatalog } from '../api'

export default function ScoringGuide() {
  const [catalog, setCatalog] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!apiBase) return
    const controller = new AbortController()
    async function load() {
      try {
        const data = await loadCatalog(controller.signal)
        if (data.version !== 1 || ![data.platforms, data.topics, data.difficulties].every(Array.isArray)) {
          throw new Error('Unsupported catalog')
        }
        setCatalog(data)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    load()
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
