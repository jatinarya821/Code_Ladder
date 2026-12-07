import { useState } from 'react'

export default function Header({ user, signOut, darkMode, toggleTheme, hash }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return <header className="site-header">
    <div className="frame header-row">
      <a className="brand" href="#overview" aria-label="Code Ladder overview">
        <span className="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        Code Ladder
      </a>
      <div className="header-controls">
        <button type="button" className="secondary theme-toggle" onClick={toggleTheme}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
          <span aria-hidden="true">{darkMode ? '☀' : '☾'}</span>
        </button>
      <button type="button" className="mobile-menu-toggle secondary" aria-expanded={menuOpen}
        aria-controls="header-navigation" onClick={() => setMenuOpen(open => !open)}>
        {menuOpen ? 'Close' : 'Menu'}
        <span className="menu-icon" aria-hidden="true">{menuOpen ? '\u00d7' : '\u2630'}</span>
      </button>
      </div>
      <div id="header-navigation" className={'header-navigation' + (menuOpen ? ' is-open' : '')}
        onClick={event => { if (event.target.closest('a')) closeMenu() }}>
      <nav aria-label="Dashboard sections">
        <a className="nav-link" href="#overview" aria-current={!hash || hash === '#overview' ? 'page' : undefined}>Overview</a>
        <a className="nav-link" href="#leaderboard" aria-current={hash === '#leaderboard' ? 'location' : undefined}>Leaderboard</a>
      </nav>
      <div className="account-actions">
        <a className="nav-link" href="#scoring" aria-current={hash === '#scoring' ? 'location' : undefined}>Scoring guide</a>
        {user && <a className="nav-link" href={'#profile/' + user._id} aria-current={hash === '#profile/' + user._id ? 'page' : undefined}>My public profile</a>}
        {user?.role === 'admin' && <a className="nav-link" href="#admin" aria-current={hash === '#admin' ? 'page' : undefined}>Admin</a>}
        <a className="nav-link account-link" href={user ? '#me' : '#signin'} aria-current={user ? (hash === '#me' ? 'page' : undefined) : (hash === '#signin' || hash === '#signup' ? 'page' : undefined)}>
          {!user && <span className="profile-icon" aria-hidden="true" />}
          {user ? 'My practice' : 'Sign in'}
        </a>
        {user && <button className="secondary" onClick={() => { closeMenu(); signOut() }}>Sign out</button>}
      </div>
      </div>
    </div>
  </header>
}
