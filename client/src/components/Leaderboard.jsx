import { useState } from 'react'
import { rankStudents, students } from '../data/practice'

const groupTypes = [['batch', 'Batch'], ['section', 'Section'], ['club', 'Club']]

export default function Leaderboard() {
  const [group, setGroup] = useState('all')
  const [expanded, setExpanded] = useState(false)
  const ranked = rankStudents(group)
  const visible = expanded ? ranked : ranked.slice(0, 5)

  function changeGroup(event) {
    setGroup(event.target.value)
    setExpanded(false)
  }

  return <section id="leaderboard" className="panel board" aria-labelledby="board-title">
    <div className="board-head">
      <div><h2 id="board-title">Leaderboard</h2><p>Ranked by points earned this week</p></div>
      <select value={group} onChange={changeGroup} aria-label="Filter leaderboard by group">
        <option value="all">All students</option>
        {groupTypes.map(([field, label]) => <optgroup label={label} key={field}>
          {[...new Set(students.map(student => student[field]))].sort().map(value =>
            <option value={field + ':' + value} key={value}>{field === 'club' ? value : label + ' ' + value}</option>)}
        </optgroup>)}
      </select>
    </div>
    <table><caption className="sr-only">Weekly student rankings</caption>
      <thead><tr><th scope="col">Rank</th><th scope="col">Student</th><th scope="col">Solved</th><th scope="col">Points</th></tr></thead>
      <tbody>{visible.map(student => <tr key={student.name}>
        <td><span className={'rank ' + (student.rank <= 3 ? 'medal medal-' + student.rank : '')}>{student.rank}</span></td>
        <th scope="row"><div className="student"><span className={'avatar ' + student.color} aria-hidden="true">{student.name.split(' ').map(part => part[0]).join('')}</span>
          <span>{student.name}<small>Batch {student.batch} · Section {student.section}</small></span></div></th>
        <td>{student.solved}</td><td className="score">{student.points}</td>
      </tr>)}</tbody>
    </table>
    <div className="board-foot"><span aria-live="polite">{visible.length} of {ranked.length} students</span>
      {ranked.length > 5 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Show top 5' : 'View all students'} <span aria-hidden="true">{expanded ? '↑' : '↓'}</span>
      </button>}
    </div>
  </section>
}
