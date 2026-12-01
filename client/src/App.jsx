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
