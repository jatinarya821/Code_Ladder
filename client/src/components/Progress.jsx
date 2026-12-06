import { useCallback } from 'react'
import { api, useRequest } from '../api'

export function Charts({ data, catalog }) {
  return <div className="progress-charts">
    {[['Topics', 'topics'], ['Difficulty', 'difficulties']].map(([title, key]) => <section key={key}>
      <h3>{title}</h3>
      {catalog[key].map(item => <div className="chart-row" key={item.key}>
        <span>{item.label}</span><meter min="0" max={Math.max(1, data.total)} value={data[key][item.key] || 0} />
        <strong>{data[key][item.key] || 0}</strong>
      </div>)}
    </section>)}
  </div>
}

export function Summary({ data, goals }) {
  return <div className="summary-grid">
    {[[goals ? 'Today' : 'Solved', goals ? data.daily + ' / ' + data.dailyGoal : data.total],
      [goals ? 'This week' : 'Points', goals ? data.weekly + ' / ' + data.weeklyTarget : data.points],
      ['Current streak', data.currentStreak + ' days'], ['Longest streak', data.longestStreak + ' days']]
      .map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
  </div>
}
export default function Progress({ request, revision, catalog }) {
  const load = useCallback(signal => request('/me/dashboard', { signal }), [request])
  const result = useRequest(load, revision)
  return <section className="panel student-card"><h2>My progress</h2>
    {result.error && <><p role="alert">{result.error}</p><button className="secondary" onClick={result.retry}>Retry</button></>}
    {!result.error && !result.data && <p>Loading progress…</p>}
    {result.data && <><Summary data={result.data} goals /><Charts data={result.data} catalog={catalog} /></>}
  </section>
}
export function PublicProfile({ id, catalog }) {
  const load = useCallback(signal => api('/profiles/' + encodeURIComponent(id), { signal }), [id])
  const result = useRequest(load, id)
  return <main className="frame"><section className="panel student-card">
    {result.error && <><p role="alert">{result.error}</p><button className="secondary" onClick={result.retry}>Retry</button></>}
    {!result.error && !result.data && <p>Loading profile…</p>}
    {result.data && <><h1>{result.data.name}</h1><p>Public profile</p><Summary data={result.data} /><Charts data={result.data} catalog={catalog} /></>}
  </section></main>
}
