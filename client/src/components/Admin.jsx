import { useCallback, useState } from 'react'
import { useRequest } from '../api'

function Panel({ title, path, request, render }) {
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const load = useCallback(signal => request(path + '?page=' + page + '&limit=20', { signal }), [request, path, page])
  const result = useRequest(load, revision)
  return <section className="panel student-card"><h2>{title}</h2>
    {result.error && <p role="alert">{result.error} <button className="secondary" onClick={result.retry}>Retry</button></p>}
    {!result.error && !result.data && <p>Loading…</p>}
    {result.data && <>{render(result.data.items, () => setRevision(n => n + 1))}
      <div className="actions"><button className="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span><button className="secondary" disabled={!result.data.hasMore} onClick={() => setPage(page + 1)}>Next</button></div></>}
  </section>
}
function Groups({ request }) {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const [type, setType] = useState('batch')
  const [groups, setGroups] = useState([])
  const load = useCallback(async signal => {
    let page = 1, all = []
    while (true) {
      const data = await request('/admin/groups?page=' + page + '&limit=100', { signal })
      all = all.concat(data.items)
      if (!data.hasMore) return all
      page++
    }
  }, [request])
  const result = useRequest(load, version)
  const displayed = result.data || groups
  async function create(e) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    if (body.type !== 'section') delete body.parentBatchId
    try { await request('/admin/groups', { method:'POST', body }); form.reset(); setType('batch'); setVersion(n => n + 1); setMessage('Group created.') }
    catch (err) { setMessage(err.message) }
  }
  async function change(group, update) {
    try { await request('/admin/groups/' + group._id, { method:'PATCH', body:update }); setGroups(displayed); setVersion(n => n + 1); setMessage('Group updated.') }
    catch (err) { setMessage(err.message) }
  }
  async function removeGroup(group) {
    try {
      const usage = await request('/admin/groups/' + group._id + '/usage')
      if (usage.members || usage.sections) {
        const details = ['Students enrolled: ' + usage.members]
        if (group.type === 'batch') details.push('Sections in this batch: ' + usage.sections)
        const instruction = usage.members
          ? 'Students are still linked to this group. You can archive it instead.'
          : 'Remove the unused sections in this batch before deleting it.'
        window.alert('Cannot delete ' + group.type + ' ' + group.name + '.\n\n' + details.join('\n') + '\n\n' + instruction)
        return
      }
      if (!window.confirm('Delete the unused ' + group.type + ' "' + group.name + '"?')) return
      await request('/admin/groups/' + group._id, { method:'DELETE' })
      setGroups(displayed.filter(item => item._id !== group._id))
      setVersion(n => n + 1)
      setMessage('Group deleted.')
    } catch (err) { setMessage(err.message) }
  }
  return <section className="panel student-card"><h2>Groups</h2>
    <form className="field-grid" onSubmit={create}>
      <label>Type<select name="type" value={type} onChange={e => setType(e.target.value)}><option value="batch">Batch</option><option value="section">Section</option><option value="club">Club</option></select></label>
      <label>Name<input name="name" maxLength="100" required /></label>
      {type === 'section' && <label>Parent batch<select name="parentBatchId" required defaultValue=""><option value="">Choose batch</option>{displayed.filter(g => g.type === 'batch' && g.active).map(g => <option key={g._id} value={g._id}>{g.name}</option>)}</select></label>}
      <button className="primary">Add group</button>
    </form>
    {message && <p role="status">{message}</p>}
    {result.error && <p role="alert">{result.error} <button className="secondary" onClick={result.retry}>Retry groups</button></p>}
    <ul className="solve-list">{displayed.map(group => <li key={group._id}><div><strong>{group.name}</strong><p>{group.type}{group.parentBatchId ? ' · ' + (displayed.find(g => g._id === group.parentBatchId)?.name || '') : ''} · {group.active ? 'Active' : 'Archived'}</p></div>
      <div className="actions"><button className="secondary" onClick={() => { const name = window.prompt('Rename group', group.name); if (name !== null && name.trim()) change(group, { name }) }}>Rename</button>
      <button className="secondary" onClick={() => change(group, { active: !group.active })}>{group.active ? 'Archive' : 'Restore'}</button>
      <button className="secondary" onClick={() => removeGroup(group)}>Delete</button></div></li>)}</ul>
  </section>
}
export default function Admin({ request }) {
  const [error, setError] = useState('')
  async function remove(id, refresh) {
    if (!window.confirm('Remove this problem from the student’s log?')) return
    try { await request('/admin/problems/' + id, { method:'DELETE' }); setError(''); refresh() }
    catch (err) { setError(err.message) }
  }
  return <main className="frame"><div className="page-heading"><h1>Administration</h1></div>
    {error && <p role="alert">{error}</p>}
    <div className="student-grid"><div className="student-stack">
      <Panel title="Users" path="/admin/users" request={request} render={items => <ul className="solve-list">{items.map(user => <li key={user._id}><div><strong>{user.name}</strong><p>{user.email} · {user.role}</p></div><a className="text-action" href={'#profile/' + user._id}>View profile</a></li>)}</ul>} />
      <Panel title="Problem entries" path="/admin/problems" request={request} render={(items, refresh) => <ul className="solve-list">{items.map(entry => <li key={entry._id}><div><strong>{entry.title}</strong><p>{entry.userId?.name || 'Unknown student'} · {entry.platform} · {entry.solvedOn}</p></div><button className="secondary" onClick={() => remove(entry._id, refresh)}>Remove</button></li>)}</ul>} />
    </div><Groups request={request} /></div>
  </main>
}
