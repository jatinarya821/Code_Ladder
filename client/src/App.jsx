import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { api } from './api'
import AccountForm from './components/AccountForm'
import StudentDashboard from './components/StudentDashboard'
import Header from './components/Header'
import WeeklyActivity from './components/WeeklyActivity'
import Leaderboard from './components/Leaderboard'
import ScoringGuide from './components/ScoringGuide'
import { scoring, students } from './data/practice'
import './App.css'

function DifficultyBreakdown() {
  const solves = students.flatMap(student => [...student.days.join('')])
  const counts = scoring.map(level => ({ ...level, count: solves.filter(key => key === level.key).length }))
  return <section className="panel side-card" aria-labelledby="difficulty-title">
    <h2 id="difficulty-title">Difficulty breakdown</h2><p>This week’s solved problems</p>
    <div className="distribution" aria-hidden="true">{counts.map(({ key, count }) =>
      <i key={key} className={'dot-' + key} style={{ flex: count }} />)}</div>
    <dl className="difficulty-list compact">{counts.map(({ key, label, count }) =>
      <div key={key}><dt><i className={'difficulty dot-' + key} />{label}</dt><dd>{count}</dd></div>)}</dl>
  </section>
}

function Community() {
  return <main id="overview" className="frame">
      <div className="page-heading"><div><h1>Community dashboard</h1>
        <p>Explore coding activity and compare progress across your batch, section or club.</p></div>
        <div className="period"><strong>16–22 Nov 2026</strong><span>Sample week</span></div>
      </div>
      <WeeklyActivity />
      <div className="dashboard-grid"><Leaderboard /><aside><DifficultyBreakdown /><ScoringGuide /></aside></div>
  </main>
}

function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}
const currentHash = () => window.location.hash

export default function App() {
  const hash = useSyncExternalStore(subscribe, currentHash)
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('code-ladder-theme') === 'dark' }
    catch { return false }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
    try { localStorage.setItem('code-ladder-theme', darkMode ? 'dark' : 'light') }
    catch { /* The theme still works for this visit when storage is unavailable. */ }
  }, [darkMode])
  const [session, setSession] = useState(null)
  const [notice, setNotice] = useState('')
  const token = session?.token
  const request = useCallback(async (path, options) => {
    try { return await api(path, { ...options, token }) }
    catch (err) {
      if (err.status === 401) {
        setSession(null)
        setNotice('Your session expired. Sign in again.')
        window.location.hash = 'signin'
      }
      throw err
    }
  }, [token])
  const accountPage = ['#signin', '#signup', '#me'].includes(hash)
  function signedIn(data) {
    setSession(data)
    setNotice('')
    window.location.hash = 'me'
  }
  function signOut() {
    setSession(null)
    setNotice('')
    window.location.hash = 'overview'
  }
  return <>
    <a className="skip" href="#main-content" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to dashboard</a>
    <Header user={session?.user} signOut={signOut} darkMode={darkMode} toggleTheme={() => setDarkMode(value => !value)} />
    <div id="main-content" tabIndex="-1">
      {accountPage ? session
        ? <StudentDashboard user={session.user} request={request} onUser={user => setSession(prev => prev && ({ ...prev, user }))} />
        : <AccountForm key={hash} register={hash === '#signup'} onSession={signedIn} notice={notice} />
        : <Community />}
    </div>
  </>
}
