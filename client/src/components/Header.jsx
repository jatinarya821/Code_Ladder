export default function Header({ user, signOut, darkMode, toggleTheme }) {
  return <header className="site-header">
    <div className="frame header-row">
      <a className="brand" href="#overview" aria-label="Code Ladder overview">
        <span className="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        Code Ladder
      </a>
      <nav aria-label="Dashboard sections">
        <a href="#overview">Overview</a>
        <a href="#leaderboard">Leaderboard</a>
      </nav>
      <div className="account-actions">
        <button type="button" className="secondary theme-toggle" onClick={toggleTheme} aria-pressed={darkMode}>
          {darkMode ? 'Light mode' : 'Dark mode'}
        </button>
        <a className="scoring-link" href="#scoring">Scoring guide</a>
        {user && <a className="scoring-link" href={'#profile/' + user._id}>My public profile</a>}
        {user?.role === 'admin' && <a className="scoring-link" href="#admin">Admin</a>}
        <a className="primary" href={user ? '#me' : '#signin'}>{user ? 'My practice' : 'Sign in'}</a>
        {user && <button className="secondary" onClick={signOut}>Sign out</button>}
      </div>
    </div>
  </header>
}
