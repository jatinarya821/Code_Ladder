import { api, useRequest } from '../api'
import Leaderboard from './Leaderboard'
import ScoringGuide from './ScoringGuide'
const load = signal => api('/community', { signal })
export default function Community() {
  const activity = useRequest(load, 'community')
  return <main id="overview" className="frame">
    <div className="page-heading"><div><h1>Community dashboard</h1><p>Explore coding activity and compare progress across your batch, section or club.</p></div>
      {activity.data && <div className="period"><strong>Week of {activity.data.start}</strong><span>India time</span></div>}</div>
    {activity.error && <p role="alert">{activity.error} <button className="secondary" onClick={activity.retry}>Retry activity</button></p>}
    {!activity.error && !activity.data && <p>Loading activity…</p>}
    {activity.data && <section className="activity"><div className="activity-copy"><h2>Weekly activity</h2>
      <strong className="hero-number">{activity.data.days.reduce((n, day) => n + day.count, 0)}</strong>
      <p>problems solved</p><div className="active-students">{activity.data.students} students practiced this week</div></div>
      <div className="plot" aria-label="Problems solved by day">
        {activity.data.days.map((day, i) => <div className="bar-column" key={day.date}>
          <div className="bar" style={{ height: (day.count / Math.max(1, ...activity.data.days.map(d => d.count)) * 75) + '%' }}><span>{day.count}</span></div>
          <small>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</small></div>)}</div></section>}
    <div className="dashboard-grid"><Leaderboard /><aside>
      {activity.data && <section className="panel side-card"><h2>Difficulty breakdown</h2><p>This week's solved problems</p>
        <dl className="difficulty-list">{Object.entries(activity.data.difficulties).map(([level, count]) => <div key={level}><dt>{level[0].toUpperCase() + level.slice(1)}</dt><dd>{count}</dd></div>)}</dl></section>}
      <ScoringGuide /></aside></div>
  </main>
}
