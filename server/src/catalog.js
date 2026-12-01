function choices(labels) {
  return labels.map(label => ({ key: label.toLowerCase().replaceAll(' ', '-'), label }))
}

export const catalog = {
  version: 1,
  platforms: choices(['LeetCode', 'HackerRank', 'Codeforces', 'CodeChef', 'GeeksforGeeks']),
  topics: choices([
    'Arrays', 'Strings', 'Hashing', 'Linked Lists', 'Stacks', 'Queues', 'Trees', 'Graphs',
    'Sorting', 'Binary Search', 'Recursion', 'Backtracking', 'Greedy', 'Dynamic Programming',
    'Two Pointers', 'Sliding Window', 'Math',
  ]),
  difficulties: [
    { key: 'easy', label: 'Easy', points: 1 },
    { key: 'medium', label: 'Medium', points: 2 },
    { key: 'hard', label: 'Hard', points: 3 },
  ],
}
