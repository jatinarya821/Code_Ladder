import { useState } from 'react'

export default function GoalForm({ user, request, onSave }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    try {
      const updated = await request('/me/goals', { method: 'PATCH', body: {
        dailyGoal: Number(form.get('dailyGoal')), weeklyTarget: Number(form.get('weeklyTarget')),
      } })
      onSave(updated)
      setMessage('Goals saved.')
    } catch (err) { setMessage(err.message) }
    finally { setBusy(false) }
  }
  return <section className="panel student-card"><h2>Practice goals</h2>
    <form onSubmit={submit} className="field-grid">
      <label>Daily goal<input type="number" name="dailyGoal" min="1" required defaultValue={user.dailyGoal} /></label>
      <label>Weekly target<input type="number" name="weeklyTarget" min="1" required defaultValue={user.weeklyTarget} /></label>
      <button className="secondary" disabled={busy}>Save goals</button>
      {message && <p role="status">{message}</p>}
    </form>
  </section>
}
