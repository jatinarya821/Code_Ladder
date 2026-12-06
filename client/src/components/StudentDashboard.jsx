import { useCallback, useState } from 'react'
import { categories, loadCatalog, useRequest } from '../api'
import GoalForm from './GoalForm'
import ProblemForm, { Choices } from './ProblemForm'
import Progress from './Progress'

function PracticeLog({ request, catalog, revision, onEdit, onDeleted }) {
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [confirmId, setConfirmId] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const search = new URLSearchParams({ ...filters, page, limit: 10 }).toString()
  const load = useCallback(signal => request('/me/problems?' + search, { signal }), [request, search])
  const list = useRequest(load, revision)
  function filter(name, value) {
    const next = { ...filters }
    if (value) next[name] = value
    else delete next[name]
    setFilters(next)
    setPage(1)
    setConfirmId('')
  }
  async function remove(id) {
    setDeleting(true)
    setError('')
    try {
      await request('/me/problems/' + id, { method: 'DELETE' })
      setConfirmId('')
      if (page > 1 && list.data?.items.length === 1) setPage(page - 1)
      onDeleted(id)
    } catch (err) { setError(err.message) }
    finally { setDeleting(false) }
  }
  const label = (group, key) => catalog[group].find(item => item.key === key)?.label || key
  return <section className="panel student-card" aria-labelledby="history-title">
    <h2 id="history-title">My practice log</h2>
    <div className="field-row log-filters">{categories.map(([name, title, group]) => <label key={name}>{title}
      <select aria-label={'Filter by ' + name} value={filters[name] || ''} onChange={e => filter(name, e.target.value)}>
        <option value="">All</option><Choices items={catalog[group]} /></select></label>)}</div>
    {(error || list.error) && <p role="alert">{error || list.error}</p>}
    {list.error && <button className="secondary" onClick={list.retry}>Retry log</button>}
    {!list.error && !list.data && <p role="status">Loading problems…</p>}
    {list.data && <>
      {!list.data.items.length && <p>{Object.keys(filters).length ? 'No problems match these filters.' : 'Your practice log is empty.'}</p>}
      <ul className="solve-list">{list.data.items.map(entry => <li key={entry._id}>
        <div><a className="solve-title" href={entry.url} target="_blank" rel="noreferrer">{entry.title}</a>
          <p>{label('platforms', entry.platform)} · {label('topics', entry.topic)} · {label('difficulties', entry.difficulty)} · {entry.solvedOn}</p></div>
        <div className="actions">{confirmId === entry._id ? <>
          <button className="secondary" disabled={deleting} onClick={() => remove(entry._id)}>Confirm delete</button>
          <button className="secondary" disabled={deleting} onClick={() => setConfirmId('')}>Cancel</button></> : <>
          <button className="secondary" onClick={() => onEdit(entry)}>Edit</button>
          <button className="secondary" onClick={() => setConfirmId(entry._id)}>Delete</button></>}</div>
      </li>)}</ul>
      {(page > 1 || list.data.hasMore) && <div className="actions">
        <button className="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span><button className="secondary" disabled={!list.data.hasMore} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </>}
  </section>
}

export default function StudentDashboard({ user, request, onUser }) {
  const [entry, setEntry] = useState(null)
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState('')
  const catalog = useRequest(loadCatalog, 'catalog')
  function refresh(message) {
    setNotice(message)
    setRevision(value => value + 1)
  }
  function edit(item) {
    setEntry(item)
    document.getElementById('problem-editor')?.scrollIntoView()
    document.querySelector('#problem-editor input')?.focus()
  }
  return <main className="frame">
    <div className="page-heading"><div><h1>My practice</h1><p>{user.name} · {user.role === 'admin' ? 'Admin' : 'Student'}</p></div></div>
    <div className="student-grid"><div className="student-stack">
      {catalog.error && <p role="alert">{catalog.error}</p>}
      {catalog.error && <button className="secondary" onClick={catalog.retry}>Retry catalog</button>}
      {!catalog.error && !catalog.data && <p>Loading catalog…</p>}
      {catalog.data && <>
        <Progress request={request} revision={revision} catalog={catalog.data} />
        <ProblemForm key={entry?._id || 'new'} entry={entry} catalog={catalog.data} request={request}
          onCancel={() => setEntry(null)} onSaved={message => { setEntry(null); refresh(message) }} />
        {notice && <p role="status">{notice}</p>}
        <PracticeLog request={request} catalog={catalog.data} revision={revision} onEdit={edit}
          onDeleted={id => { if (entry?._id === id) setEntry(null); refresh('Problem deleted.') }} />
      </>}
    </div><GoalForm user={user} request={request} onSave={updated => { onUser(updated); refresh('Goals saved.') }} /></div>
  </main>
}
