import { useCallback, useState } from 'react'
import { api, loadGroups, useRequest } from '../api'

export default function Leaderboard() {
  const [group, setGroup] = useState('')
  const [period, setPeriod] = useState('weekly')
  const [page, setPage] = useState(1)
  const groups = useRequest(loadGroups, 'groups')
  const search = new URLSearchParams({ period, page, limit: 10, ...(group ? { groupId: group } : {}) }).toString()
  const load = useCallback(signal => api('/leaderboards?' + search, { signal }), [search])
  const result = useRequest(load, search)
  return <section id="leaderboard" className="panel board" aria-labelledby="board-title">
    <div className="board-head"><div><h2 id="board-title">Leaderboard</h2><p>Ranked by points</p></div>
      <div className="actions">
        <select aria-label="Leaderboard period" value={period} onChange={e => { setPeriod(e.target.value); setPage(1) }}>
          <option value="weekly">This week</option><option value="all">All time</option>
        </select>
        <select aria-label="Filter leaderboard by group" value={group} onChange={e => { setGroup(e.target.value); setPage(1) }}>
          <option value="">All students</option>
          {['batch', 'section', 'club'].map(type => <optgroup label={type[0].toUpperCase() + type.slice(1)} key={type}>
            {groups.data?.filter(g => g.type === type).map(g => <option key={g._id} value={g._id}>
              {g.name}{g.type === 'section' ? ' · ' + (groups.data.find(b => b._id === g.parentBatchId)?.name || 'Batch') : ''}
            </option>)}</optgroup>)}
        </select>
      </div>
    </div>
    {groups.error && <div className="board-foot" role="alert">Groups could not be loaded. <button onClick={groups.retry}>Retry</button></div>}
    {result.error && <div className="board-foot" role="alert">{result.error} <button onClick={result.retry}>Retry</button></div>}
    {!result.error && !result.data && <p className="board-foot">Loading rankings…</p>}
    {result.data && <><table><caption className="sr-only">Student rankings</caption>
      <thead><tr><th scope="col">Rank</th><th scope="col">Student</th><th scope="col">Solved</th><th scope="col">Points</th></tr></thead>
      <tbody>{result.data.items.map(row => <tr key={row.id}>
        <td>{row.rank}</td><th scope="row"><a className="solve-title" href={'#profile/' + row.id}>{row.name}</a></th>
        <td>{row.solved}</td><td className="score">{row.points}</td>
      </tr>)}</tbody>
    </table>
    {!result.data.items.length && <p className="board-foot">No students in this group yet.</p>}
    <div className="board-foot actions"><span>{result.data.total} students</span>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page}</span><button disabled={!result.data.hasMore} onClick={() => setPage(page + 1)}>Next</button>
    </div></>}
  </section>
}
