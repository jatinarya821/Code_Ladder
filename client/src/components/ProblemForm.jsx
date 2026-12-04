import { useState } from 'react'
import { categories } from '../api'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now())

export function Choices({ items }) {
  return items.map(({ key, label }) => <option key={key} value={key}>{label}</option>)
}

export default function ProblemForm({ entry, catalog, request, onSaved, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')
    try {
      await request('/me/problems' + (entry ? '/' + entry._id : ''), { method: entry ? 'PATCH' : 'POST', body })
      form.reset()
      onSaved(entry ? 'Changes saved.' : 'Problem logged.')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <section className="panel student-card" id="problem-editor">
    <h2>{entry ? 'Edit problem' : 'Log a solved problem'}</h2>
    <form className="field-grid" onSubmit={submit}>
      <label>Problem title<input name="title" required maxLength="200" defaultValue={entry?.title} /></label>
      <label>Problem link<input name="url" type="url" required maxLength="2048" placeholder="https://" defaultValue={entry?.url} /></label>
      <div className="field-row">{categories.map(([name, label, key]) => <label key={name}>{label}
        <select name={name} defaultValue={entry?.[name] || ''} required>
          <option value="">Choose {label.toLowerCase()}</option><Choices items={catalog[key]} />
        </select></label>)}</div>
      <label>Solved on (India time)<input type="date" name="solvedOn" max={today()} required defaultValue={entry?.solvedOn || today()} /></label>
      {error && <p role="alert">{error}</p>}
      <div className="actions"><button className="primary" disabled={busy}>{entry ? 'Save changes' : 'Log problem'}</button>
        {entry && <button type="button" className="secondary" onClick={onCancel} disabled={busy}>Cancel</button>}</div>
    </form>
  </section>
}
