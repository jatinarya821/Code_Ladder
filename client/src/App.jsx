import Header from './components/Header'
import WeeklyActivity from './components/WeeklyActivity'
import Leaderboard from './components/Leaderboard'
import { scoring, students } from './data/practice'
import './App.css'

function ScoringGuide() {
  return <section className="panel side-card" id="scoring" aria-labelledby="guide-title">
    <h2 id="guide-title">Scoring guide</h2>
    <p>Each solve earns points based on difficulty.</p>
    <dl className="difficulty-list">{scoring.map(({ label, points, key }) =>
      <div key={key}><dt><i className={'difficulty dot-' + key} />{label}</dt><dd>{points} {points === 1 ? 'point' : 'points'}</dd></div>)}</dl>
  </section>
}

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

export default function App() {
  return <>
    <a className="skip" href="#overview">Skip to dashboard</a>
    <Header />
    <main id="overview" className="frame">
      <div className="page-heading"><div><h1>Community dashboard</h1>
        <p>Explore coding activity and compare progress across your batch, section or club.</p></div>
        <div className="period"><strong>16–22 Nov 2026</strong><span>Sample week</span></div>
      </div>
      <WeeklyActivity />
      <div className="dashboard-grid"><Leaderboard /><aside><DifficultyBreakdown /><ScoringGuide /></aside></div>
    </main>
  </>
}
