import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { api, loadCatalog, useRequest } from './api'
import AccountForm from './components/AccountForm'
import StudentDashboard from './components/StudentDashboard'
import Header from './components/Header'
import Community from './components/Community'
import Admin from './components/Admin'
import { PublicProfile } from './components/Progress'
import './App.css'

function ProfilePage({ id }) {
  const catalog = useRequest(loadCatalog, 'catalog')
  if (catalog.data) return <PublicProfile id={id} catalog={catalog.data} />
  return <main className="frame">{catalog.error ? <><p role="alert">{catalog.error}</p><button className="secondary" onClick={catalog.retry}>Retry</button></> : <p>Loading profile…</p>}</main>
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
  const accountPage = ['#signin', '#signup', '#me', '#admin'].includes(hash)
  const profileId = hash.startsWith('#profile/') ? hash.slice(9) : ''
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
    <Header user={session?.user} signOut={signOut} darkMode={darkMode} toggleTheme={() => setDarkMode(value => !value)} hash={hash} />
    <div id="main-content" tabIndex="-1">
      {profileId ? <ProfilePage id={profileId} /> : accountPage ? session
        ? hash === '#admin' ? <Admin request={request} /> : <StudentDashboard user={session.user} request={request} onUser={user => setSession(prev => prev && ({ ...prev, user }))} />
        : <AccountForm key={hash} register={hash === '#signup'} onSession={signedIn} notice={notice} />
        : <Community />}
    </div>
  </>
}
