import { useState } from 'react'
import { api, loadGroups, useRequest } from '../api'

function RegistrationGroups() {
  const { data: groups, error, retry } = useRequest(loadGroups, 'groups')
  const [batch, setBatch] = useState('')
  if (!groups) return <div role="status">{error || 'Loading registration groups…'}
    {error && <button type="button" className="secondary" onClick={retry}>Retry groups</button>}</div>
  const batches = groups.filter(g => g.type === 'batch' && groups.some(s => s.parentBatchId === g._id))
  if (!batches.length) return <p role="status">Registration opens when a batch and section are available.</p>
  const options = rows => rows.map(g => <option key={g._id} value={g._id}>{g.name}</option>)
  return <>
    <label>Batch<select name="batchId" required value={batch} onChange={e => setBatch(e.target.value)}>
      <option value="">Choose batch</option>{options(batches)}
    </select></label>
    <label>Section<select key={batch} name="sectionId" required defaultValue="" disabled={!batch}>
      <option value="">Choose section</option>{options(groups.filter(g => g.type === 'section' && g.parentBatchId === batch))}
    </select></label>
    <label>Club (optional)<select name="clubId" defaultValue=""><option value="">No club</option>
      {options(groups.filter(g => g.type === 'club'))}</select></label>
  </>
}

export default function AccountForm({ register, onSession, notice }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (register && (!body.batchId || !body.sectionId)) {
      setError('Select an available batch and section to register.')
      return
    }
    if (!body.clubId) delete body.clubId
    setBusy(true)
    setError('')
    try { onSession(await api('/auth/' + (register ? 'register' : 'login'), { method: 'POST', body })) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <main id="account" className="frame account-page">
    <section className="panel student-card account-form">
      <h1>{register ? 'Create your account' : 'Sign in'}</h1>
      <form onSubmit={submit} className="field-grid">
        {register && <label>Name<input name="name" autoComplete="name" maxLength="100" required /></label>}
        <label>Email<input type="email" name="email" autoComplete="username" maxLength="254" required /></label>
        <label>Password<input type="password" name="password" minLength={register ? 8 : 1} maxLength="128"
          autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        {register && <><small>Use at least 8 characters.</small><RegistrationGroups /></>}
        {(error || notice) && <p role="alert">{error || notice}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      </form>
      <a className="text-action" href={register ? '#signin' : '#signup'}>{register ? 'Already registered? Sign in' : 'Create a student account'}</a>
    </section>
  </main>
}
