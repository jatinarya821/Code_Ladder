import { fail, textField } from './validation.js'

// Each expression extracts the identifiers that name one exercise on its platform.
const platforms = {
  leetcode: {
    hosts: ['leetcode.com'], pattern: /^\/problems\/([\w-]+)(?:\/(?:description|submissions|editorial|solutions|discussion)(?:\/.*)?)?\/?$/,
    path: slug => '/problems/' + slug,
  },
  hackerrank: {
    hosts: ['hackerrank.com'], pattern: /^\/(?:contests\/([\w-]+)\/)?challenges\/([\w-]+)(?:\/(?:problem|submissions|leaderboard|forum|editorial))?\/?$/,
    path: (contest, slug) => (contest && contest !== 'master' ? '/contests/' + contest : '') + '/challenges/' + slug,
  },
  codeforces: {
    hosts: ['codeforces.com'], pattern: /^\/(?:(?:problemset\/problem\/(\d+)|contest\/(\d+)\/problem|gym\/(\d+)\/problem))\/([a-z]\d*)\/?$/i,
    path: (set, contest, gym, index) => (gym ? '/gym/' + gym + '/problem/' : '/problemset/problem/' + (set || contest) + '/') + index.toUpperCase(),
  },
  codechef: {
    hosts: ['codechef.com'], pattern: /^\/(?:practice\/course\/(?:[\w-]+\/)+|[\w-]+\/)?problems\/([\w-]+)\/?$/,
    path: code => '/problems/' + code.toUpperCase(),
  },
  geeksforgeeks: {
    hosts: ['geeksforgeeks.org', 'practice.geeksforgeeks.org'], pattern: /^\/problems\/([\w-]+)(?:\/\d+)?\/?$/,
    path: slug => '/problems/' + slug,
  },
}

export function problemUrl(value, platform) {
  const url = textField(value, 'problem link', 2048)
  const spec = Object.hasOwn(platforms, platform) && platforms[platform]
  let parsed
  try { parsed = new URL(url) } catch { fail(400, 'Enter a valid problem URL.') }
  const host = parsed.hostname.replace(/^www\./, '')
  if (!spec || parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || !spec.hosts.includes(host)) {
    fail(400, 'Use an HTTPS problem link from the selected platform.')
  }
  const match = spec.pattern.exec(parsed.pathname)
  if (!match) fail(400, 'Use the direct link to the exercise on the selected platform.')
  const canonicalUrl = 'https://' + spec.hosts[0] + spec.path(...match.slice(1))
  return { url, canonicalUrl }
}
