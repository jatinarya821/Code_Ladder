// An archived sample week, Monday 16 November through Sunday 22 November 2026.
// Each letter is one solve: E = Easy, M = Medium, H = Hard.
const sample = [
  ['Ananya Sharma', '2028', 'A', 'Algo Club', 'mint', ['EMM', 'MH', 'EH', 'MMH', 'EH', 'MH', 'EMH']],
  ['Kabir Mehta', '2028', 'B', 'Code Society', 'coral', ['MM', 'ME', 'M', 'EHH', 'M', 'MMH', 'EM']],
  ['Riya Patel', '2027', 'A', 'Algo Club', 'lilac', ['EM', 'EEM', 'M', 'HH', 'ME', 'EMM', 'M']],
  ['Dev Malhotra', '2028', 'A', 'Code Society', 'sky', ['E', 'EM', 'ME', 'ME', 'E', 'MMH', 'EM']],
  ['Isha Nair', '2027', 'B', 'Algo Club', 'sand', ['ME', 'ME', 'M', 'EM', 'E', 'H', 'EM']],
  ['Aarav Joshi', '2028', 'B', 'Algo Club', 'mint', ['E', 'E', 'E', 'M', 'EE', 'M', 'EH']],
  ['Meera Rao', '2027', 'A', 'Code Society', 'coral', ['M', '', 'M', 'E', 'E', 'E', 'H']],
  ['Aditya Singh', '2028', 'A', 'Algo Club', 'sky', ['E', 'E', '', 'E', 'M', 'E', 'M']],
]

export const scoring = [
  { key: 'E', label: 'Easy', points: 1 },
  { key: 'M', label: 'Medium', points: 2 },
  { key: 'H', label: 'Hard', points: 3 },
]

const weights = Object.fromEntries(scoring.map(({ key, points }) => [key, points]))
export const students = sample.map(([name, batch, section, club, color, days]) => {
  const solves = [...days.join('')]
  return {
    name, batch, section, club, color, days,
    solved: solves.length,
    points: solves.reduce((total, difficulty) => total + weights[difficulty], 0),
  }
})

export const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => ({
  day, count: students.reduce((sum, student) => sum + student.days[index].length, 0),
}))

export function rankStudents(group) {
  const [field, value] = group.split(':')
  const rows = students.filter(student => !value || student[field] === value)
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
  let rank = 0
  return rows.map((student, index) => {
    if (index === 0 || student.points !== rows[index - 1].points) rank = index + 1
    return { ...student, rank }
  })
}
