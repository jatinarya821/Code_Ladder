export default function Header() {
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
      <a className="scoring-link" href="#scoring">Scoring guide <span aria-hidden="true">↘</span></a>
    </div>
  </header>
}
