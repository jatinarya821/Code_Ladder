import { students, week } from '../data/practice'

export default function WeeklyActivity() {
  const total = week.reduce((sum, { count }) => sum + count, 0)
  const highest = Math.max(...week.map(({ count }) => count))
  return <section className="activity" aria-labelledby="weekly-activity">
    <div className="activity-copy">
      <h2 id="weekly-activity"><span className="activity-dot" />Weekly activity</h2>
      <strong className="hero-number">{total}</strong>
      <p>problems solved</p>
      <div className="active-students">{students.length} students practiced this week</div>
    </div>
    <div className="plot" aria-label="Problems solved by day">
      {week.map(({ day, count }) => <div className="bar-column" key={day}>
        <div className={'bar ' + (count === highest ? 'peak' : '')}
          style={{ height: (count / highest * 75) + '%' }}>
          <span>{count}</span>
        </div>
        <small>{day}</small>
      </div>)}
    </div>
  </section>
}
