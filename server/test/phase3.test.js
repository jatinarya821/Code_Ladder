import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import test from 'node:test'
import mongoose from 'mongoose'
import { problemUrl } from '../src/problem-url.js'
import { indiaToday, summarize, weekStart } from '../src/progress.js'

test('progress uses India calendar dates and Monday weeks', () => {
  assert.equal(indiaToday(new Date('2026-12-06T18:29:59Z')), '2026-12-06')
  assert.equal(indiaToday(new Date('2026-12-06T18:30:00Z')), '2026-12-07')
  assert.equal(weekStart('2026-12-07'), '2026-12-07')
  assert.equal(weekStart('2026-12-06'), '2026-11-30')
  const entries = ['2026-12-01', '2026-12-02', '2026-12-05', '2026-12-06'].map(solvedOn => ({ solvedOn, topic:'arrays', difficulty:'easy' }))
  const result = summarize(entries, '2026-12-07')
  assert.equal(result.currentStreak, 2)
  assert.equal(result.longestStreak, 2)
  assert.equal(result.weekly, 0)
  assert.equal(result.topics.arrays, 4)
  assert.equal(summarize(entries, '2026-12-08').currentStreak, 0)
})

test('platform aliases preserve the exercise identity', () => {
  const same = (platform, a, b) => assert.equal(problemUrl(a, platform).canonicalUrl, problemUrl(b, platform).canonicalUrl)
  same('leetcode', 'https://leetcode.com/problems/two-sum/description/?x=1', 'https://www.leetcode.com/problems/two-sum')
  same('hackerrank', 'https://www.hackerrank.com/contests/master/challenges/a/problem', 'https://hackerrank.com/challenges/a')
  same('codeforces', 'https://codeforces.com/contest/123/problem/a', 'https://codeforces.com/problemset/problem/123/A')
  same('codechef', 'https://www.codechef.com/START123/problems/ABC', 'https://codechef.com/problems/ABC')
  same('codechef', 'https://www.codechef.com/practice/course/arrays/ARRAYS/problems/ABC', 'https://codechef.com/problems/ABC')
  same('geeksforgeeks', 'https://practice.geeksforgeeks.org/problems/example/1', 'https://www.geeksforgeeks.org/problems/example/')
  assert.notEqual(problemUrl('https://codeforces.com/gym/123/problem/A', 'codeforces').canonicalUrl,
    problemUrl('https://codeforces.com/contest/123/problem/A', 'codeforces').canonicalUrl)
})

test('registration, role checks, independent logs and goals', { timeout: 60000 }, async t => {
  const cwd = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const dbName = 'code_ladder_test_' + randomUUID().replaceAll('-', '')
  const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/?replicaSet=rs0'
  const testUri = new URL(uri)
  testUri.pathname = '/' + dbName
  const env = { ...process.env, MONGODB_URI: testUri.toString(), JWT_SECRET: randomBytes(32).toString('hex'), PORT: '0', CLIENT_ORIGIN: 'http://localhost:5173' }
  const client = new mongoose.mongo.MongoClient(testUri.toString(), { serverSelectionTimeoutMS: 3000 })
  await client.connect()
  const db = client.db(dbName)
  t.after(async () => { try { await db.dropDatabase() } finally { await client.close() } })
  const server = spawn(process.execPath, ['src/index.js'], { env, cwd, windowsHide: true, stdio: ['ignore','pipe','inherit'] })
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) { const exited = once(server, 'exit'); server.kill(); await exited }
  })
  const port = await new Promise((done, reject) => {
    server.once('error', reject)
    server.once('exit', code => reject(new Error('Server exited: ' + code)))
    server.stdout.on('data', data => {
      const port = /listening on port (\d+)/.exec(String(data))?.[1]
      if (port) done(port)
    })
  })
  const base = 'http://127.0.0.1:' + port + '/api/v1'
  async function call(path, { method = 'GET', token, body, status = 200 } = {}) {
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = 'Bearer ' + token
    const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) })
    const result = response.status === 204 ? null : await response.json()
    assert.equal(response.status, status, method + ' ' + path + ': ' + (result?.error || response.status))
    return result
  }
  const operator = (...args) => promisify(execFile)(process.execPath, ['src/operator.js', ...args], { env, cwd, windowsHide:true })
  await operator('groups', '2028', 'A', 'Algo Club')
  await operator('groups', '2028', 'A')
  await operator('groups', '2027', 'B')
  const { items } = await call('/groups')
  const group = (name, parentBatchId = null) => items.find(g => g.name === name && g.parentBatchId === parentBatchId)._id
  for (let year = 2024; year <= 2029; year++) assert.ok(group('A', group(String(year))))
  assert.equal(items.length, 14)
  const body = { name: 'First', email: 'FIRST@example.org ', password: 'two yellow notebooks', batchId: group('2028'), sectionId: group('A', group('2028')) }
  const register = (data, status) => call('/auth/register', { method: 'POST', body: data, status })
  await register({ ...body, role:'admin' }, 400)
  await register({ ...body, sectionId: group('B', group('2027')) }, 400)
  const first = await register(body, 201)
  assert.equal(first.user.email, 'first@example.org')
  assert.equal(first.user.dailyGoal, 2)
  assert.equal(first.user.weeklyTarget, 10)
  assert.equal(first.user.role, 'student')
  assert.ok(!('passwordHash' in first.user))
  await register(body, 409)
  const second = await register({ ...body, email: 'second@example.org', clubId: group('Algo Club') }, 201)
  await call('/auth/login', { method:'POST', body:{ email:body.email, password:'wrong' }, status:401 })
  const { token } = await call('/auth/login', { method:'POST', body:{ email:body.email, password:body.password } })
  await call('/me', { status:401 })
  await call('/admin/users', { token, status:403 })
  await operator('promote', first.user._id)
  await operator('promote', first.user._id)
  assert.equal((await call('/admin/users', { token })).items.length, 2)
  const goal = await call('/me/goals', { method:'PATCH', token, body:{ dailyGoal:4 } })
  assert.equal(goal.dailyGoal, 4)
  assert.equal(goal.weeklyTarget, 10)
  await call('/me/goals', { method:'PATCH', token, body:{ weeklyTarget:0 }, status:400 })
  assert.equal((await call('/me', { token:second.token })).dailyGoal, 2)
  const problem = { title:'Two Sum', url:'https://leetcode.com/problems/two-sum/', platform:'leetcode', topic:'arrays', difficulty:'easy', solvedOn:'2025-03-04' }
  const create = (body, token, status) => call('/me/problems', { method:'POST', token, body, status })
  const entry = await create(problem, token, 201)
  assert.equal((await call('/me/dashboard', { token })).total, 1)
  await create({ ...problem, url:problem.url+'description/' }, token, 409)
  await create(problem, second.token, 201)
  const ranking = await call('/leaderboards?period=all')
  assert.equal(ranking.items.length, 2)
  assert.deepEqual(ranking.items.map(row => row.rank), [1, 1])
  await register({ ...body, name:'Third', email:'third@example.org', batchId:group('2027'), sectionId:group('B', group('2027')) }, 201)
  assert.deepEqual((await call('/leaderboards?period=all')).items.map(row => row.rank), [1, 1, 3])
  const publicProfile = await call('/profiles/' + first.user._id)
  assert.equal(publicProfile.total, 1)
  assert.ok(!('email' in publicProfile))
  await call('/admin/groups', { token:second.token, status:403 })
  const club = await call('/admin/groups', { method:'POST', token, body:{ type:'club', name:'Test club' }, status:201 })
  await call('/admin/groups/' + club._id, { method:'PATCH', token, body:{ active:false } })
  assert.ok(!(await call('/groups?type=club')).items.some(g => g._id === club._id))
  const usedBatch = '/admin/groups/' + group('2028')
  const usedSection = '/admin/groups/' + group('A', group('2028'))
  const batchUsage = await call(usedBatch + '/usage', { token })
  assert.equal(batchUsage.members, 2)
  assert.equal(batchUsage.sections, 1)
  await call(usedBatch, { method:'DELETE', token, status:409 })
  await call(usedSection, { method:'DELETE', token, status:409 })
  await call('/admin/groups/' + club._id, { method:'DELETE', token:second.token, status:403 })
  await call('/admin/groups/' + club._id, { method:'DELETE', token, status:204 })
  await call('/admin/groups/' + club._id + '/usage', { token, status:404 })
  const unused = await call('/admin/groups', { method:'POST', token, body:{ type:'batch', name:'Unused' }, status:201 })
  const reservation = db.collection('groups')
  await reservation.updateOne({ _id: new mongoose.Types.ObjectId(unused._id) }, { $set:{ pendingReferences:1 } })
  await call('/admin/groups/' + unused._id, { method:'DELETE', token, status:409 })
  await reservation.updateOne({ _id: new mongoose.Types.ObjectId(unused._id) }, { $set:{ pendingReferences:0 } })
  await call('/admin/groups/' + unused._id, { method:'DELETE', token, status:204 })
  // Racing a registration with section deletion must never create a dangling reference.
  const raceBatch = await call('/admin/groups', { method:'POST', token, body:{ type:'batch', name:'Race batch' }, status:201 })
  const raceSection = await call('/admin/groups', { method:'POST', token, body:{ type:'section', name:'Race section', parentBatchId:raceBatch._id }, status:201 })
  const raceBody = { ...body, email:'race@example.org', batchId:raceBatch._id, sectionId:raceSection._id }
  const [signupResponse, deleteResponse] = await Promise.all([
    fetch(base + '/auth/register', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(raceBody) }),
    fetch(base + '/admin/groups/' + raceSection._id, { method:'DELETE', headers:{ Authorization:'Bearer ' + token } }),
  ])
  assert.ok([201, 400].includes(signupResponse.status), 'Unexpected signup status: ' + signupResponse.status)
  assert.ok([204, 409].includes(deleteResponse.status), 'Unexpected deletion status: ' + deleteResponse.status)
  const raceUser = await db.collection('users').findOne({ email:'race@example.org' })
  const remainingSection = await db.collection('groups').findOne({ _id:new mongoose.Types.ObjectId(raceSection._id) })
  assert.ok(!raceUser || remainingSection, 'Registered account must not reference a deleted section')
  assert.equal(Boolean(raceUser), signupResponse.status === 201)
  assert.equal(!remainingSection, deleteResponse.status === 204)

  const parent = await call('/admin/groups', { method:'POST', token, body:{ type:'batch', name:'Parent race' }, status:201 })
  const [createSectionResponse, deleteParentResponse] = await Promise.all([
    fetch(base + '/admin/groups', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + token }, body:JSON.stringify({ type:'section', name:'Concurrent', parentBatchId:parent._id }) }),
    fetch(base + '/admin/groups/' + parent._id, { method:'DELETE', headers:{ Authorization:'Bearer ' + token } }),
  ])
  assert.ok([201, 400].includes(createSectionResponse.status))
  assert.ok([204, 409].includes(deleteParentResponse.status))
  const parentId = new mongoose.Types.ObjectId(parent._id)
  const childCount = await reservation.countDocuments({ parentBatchId:parentId })
  const parentExists = await reservation.findOne({ _id:parentId })
  assert.ok(!childCount || parentExists, 'Section must not reference a deleted batch')
  assert.equal(childCount === 1, createSectionResponse.status === 201)
  assert.equal(!parentExists, deleteParentResponse.status === 204)

  // An interrupted transaction must leave no persistent reservation or account.
  const interrupted = client.startSession()
  interrupted.startTransaction()
  const raceId = new mongoose.Types.ObjectId(raceBatch._id)
  await reservation.updateOne({ _id:raceId }, { $inc:{ pendingReferences:1 } }, { session:interrupted })
  await interrupted.abortTransaction()
  await interrupted.endSession()
  assert.equal((await reservation.findOne({ _id:raceId })).pendingReferences, 0)

  await create({ ...problem, platform:'codechef' }, token, 400)
  await create({ ...problem, topic:'unknown' }, token, 400)
  await create({ ...problem, solvedOn:'2999-01-01' }, token, 400)
  const path = '/me/problems/' + entry._id
  await call(path, { method:'PATCH', token:second.token, body:{ title:'Other' }, status:404 })
  await call(path, { method:'DELETE', token:second.token, status:404 })
  const updated = await call(path, { method:'PATCH', token, body:{ difficulty:'medium' } })
  assert.equal(updated.difficulty, 'medium')
  const editedDashboard = await call('/me/dashboard', { token })
  assert.equal(editedDashboard.points, 2)
  assert.equal(editedDashboard.difficulties.medium, 1)
  assert.equal((await call('/leaderboards?period=all')).items.find(row => row.id === first.user._id).points, 2)
  const extra = await create({ ...problem, url:'https://leetcode.com/problems/other/' }, token, 201)
  await call('/me/problems/' + extra._id, { method:'PATCH', token, body:{ url:problem.url }, status:409 })
  await call('/me/problems/' + extra._id, { method:'DELETE', token, status:204 })
  assert.equal((await call('/me/problems?difficulty=medium&topic=arrays&platform=leetcode', { token })).items.length, 1)
  assert.equal((await call('/me/problems?difficulty=easy', { token })).items.length, 0)
  await call(path, { method:'DELETE', token, status:204 })
  assert.equal((await call('/me/problems', { token })).items.length, 0)
  const secondProblems = await call('/me/problems', { token:second.token })
  assert.equal(secondProblems.items.length, 1)
  await call('/admin/problems/' + secondProblems.items[0]._id, { method:'DELETE', token, status:204 })
  assert.equal((await call('/me/dashboard', { token:second.token })).total, 0)
  assert.equal((await call('/leaderboards?period=all')).items.find(row => row.id === second.user._id).points, 0)
  const preflight = await fetch(base+'/me/goals', { method:'OPTIONS', headers:{ Origin:env.CLIENT_ORIGIN, 'Access-Control-Request-Method':'PATCH' } })
  assert.equal(preflight.status,204)
  assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization/)
})
