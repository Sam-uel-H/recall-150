import { mergeProgress } from '../src/sync.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { topics, problems } from '../src/problems.ts'
import {
  clean,
  setReviewHold,
  analyze,
  put,
  remove,
  shift,
  days,
  monday,
  parseData,
  backup,
  pace,
  schedule,
} from '../src/model.ts'

const today = '2026-03-11'
let id = 0
function attempt(result = 'comfortable', n = 0, problem = 217) {
  return { id: String(++id), result, problem, date: shift(today, n), notes: '', minutes: undefined }
}
function study(...attempts) {
  return { ...clean(), attempts }
}

test('snoozing moves the due date without changing solve, streak or review history', () => {
  const data = study(attempt('hints', -48), attempt('comfortable', -40, 1))
  const held = setReviewHold(data, [217, 1], shift(today, 7))
  const restored = parseData(backup(held), today)
  assert.deepEqual(restored, held)
  const stats = analyze(restored, today)
  assert.equal(stats.held.length, 2)
  assert.equal(stats.due.length, 0)
  assert.equal(stats.completed.length, 2)
  assert.equal(stats.solo, 1)
  assert.equal(stats.reviewed, 0)
  assert.equal(stats.streak, 0)
  assert.deepEqual(held.attempts, data.attempts)
  assert.equal(analyze(restored, shift(today, 7)).due.length, 2)
  assert.equal(analyze(setReviewHold(restored, [217]), today).due[0].due, shift(today, -46))
})

test('pause survives sync and edits, ends on a new log, and clears with the last deletion', () => {
  const first = attempt('imported', -60)
  const data = setReviewHold(study(first), [217], 'paused')
  const synced = mergeProgress(data, { lc: { rows: [{ id: 217, date: today }] } }, today).data
  assert.equal(analyze(synced, shift(today, 100)).due.length, 0)
  assert.equal(analyze(put(data, { ...first, notes: 'edit' }), today).held.length, 1)
  const logged = put(data, attempt('comfortable'))
  assert.equal(logged.reviewHolds, undefined)
  assert.equal(analyze(logged, today).items.find(i => i.id === 217).due, shift(today, 7))
  assert.equal(remove(data, first.id).reviewHolds, undefined)
  assert.deepEqual(setReviewHold(data, [217]), study(first))
})

test('legacy backups remain valid and malformed review holds are rejected', () => {
  const data = study(attempt())
  assert.deepEqual(parseData(backup(data), today), data)
  for (const reviewHolds of [null, [], 'pause', { 217: '2026-02-30' }, { 1: 'paused' }])
    assert.throws(() => parseData(backup({ ...data, reviewHolds }), today))
})

test('official NeetCode 150 coverage and unique problem URLs', () => {
  assert.equal(problems.length, 150)
  for (const key of ['id', 'name', 'leetcode', 'neetcode'])
    assert.equal(new Set(problems.map((p) => p[key])).size, 150)
  for (const p of problems) {
    assert.match(p.leetcode, /^https:\/\/leetcode\.com\/problems\/[\w-]+\/$/)
    assert.match(p.neetcode, /^https:\/\/neetcode\.io\/problems\/[\w-]+\/question$/)
  }
  assert.deepEqual(
    topics.map((t) => problems.filter((p) => p.topic === t).length),
    [9, 5, 6, 7, 11, 6, 15, 3, 10, 7, 13, 6, 12, 11, 8, 6, 7, 8],
  )
  assert.deepEqual(
    ['Easy', 'Medium', 'Hard'].map((d) => problems.filter((p) => p.difficulty === d).length),
    [28, 101, 21],
  )
})
test('calendar math spans DST, leap days and Monday boundaries', () => {
  assert.equal(shift('2024-02-28', 2), '2024-03-01')
  assert.equal(shift('2026-03-08', 1), '2026-03-09')
  assert.equal(days('2026-11-02', '2026-10-31'), 2)
  assert.equal(monday('2027-01-03'), '2026-12-28')
})
test('initial intervals, reset rules, maintenance cap and mastery', () => {
  const run = []
  for (const [i, offset] of [-121, -114, -100, -70, -10].entries()) {
    run.push(attempt('comfortable', offset))
    assert.equal(schedule(run).interval, [7, 14, 30, 60, 60][i])
    assert.equal(schedule(run).mastered, i >= 2)
  }
  for (const [r, n] of Object.entries({ solution: 1, hints: 2, difficult: 4, unfinished: 1 })) {
    const next = [...run, attempt(r, -1)]
    assert.equal(schedule(next).due, shift(today, n - 1))
    assert.equal(schedule(next).mastered, false)
    assert.equal(schedule([...next, attempt()]).interval, 7)
  }
})
test('same-day repetitions and short gaps do not grant mastery', () => {
  const repeat = [attempt(), attempt(), attempt()]
  assert.equal(schedule(repeat).interval, 7)
  assert.equal(schedule(repeat).mastered, false)
  assert.equal(schedule([-14, -13, 0].map((n) => attempt('comfortable', n))).mastered, false)
})
test('overdue items survive the daily cap, with struggling problems first on ties', () => {
  let data = study(
    attempt('comfortable', -10, 217),
    attempt('solution', -4, 242),
    attempt('difficult', -7, 1),
    attempt('hints', -5, 49),
    attempt('unfinished', -9, 42),
  )
  let s = analyze(data, today)
  assert.deepEqual(
    s.due.map((i) => i.id),
    [42, 242, 49, 1, 217],
  )
  assert.equal(s.cap, 3)
  data = put(data, attempt('solution', 0, 242))
  s = analyze(data, today)
  assert.equal(s.cap, 2)
  assert.equal(s.due.length, 4)
  assert.equal(analyze(data, shift(today, 3)).due.length, 5)
})
test('clean start, manual topic, auto advance, and no recommendation of Hard by default', () => {
  const data = clean()
  assert.deepEqual(
    analyze(data, today).fresh.map((i) => i.id),
    [217, 242],
  )
  data.settings.topic = 'Two Pointers'
  assert.deepEqual(
    analyze(data, today).fresh.map((i) => i.id),
    [125, 167],
  )
  for (const i of [125, 167, 15, 11]) data.attempts.push(attempt('solution', -2, i))
  assert.equal(analyze(data, today).topic, 'Sliding Window')
  data.settings.hideHard = false
  assert.deepEqual(
    analyze(data, today).fresh.map((i) => i.id),
    [42],
  )
})
test('unfinished is due tomorrow, unique completions and daily goals update once', () => {
  let data = study(attempt('unfinished', -1))
  let s = analyze(data, today)
  assert.equal(s.due[0].id, 217)
  assert.equal(s.completed.length, 0)
  assert.deepEqual(
    s.fresh.map((i) => i.id),
    [242, 1],
  )
  data = put(put(data, attempt('hints')), attempt())
  s = analyze(data, today)
  assert.equal(s.completed.length, 1)
  assert.equal(s.solo, 1)
  assert.equal(s.newToday, 1)
  assert.equal(s.reviewed, 1)
  assert.equal(s.streak, 2)
  assert.deepEqual(
    s.fresh.map((i) => i.id),
    [242],
  )
  assert.equal(analyze(put(data, attempt('difficult', 0, 242)), today).fresh.length, 0)
})
test('backdating, editing and deletion rebuild the review date, rates and weekly counts', () => {
  const a = attempt('solution', -20),
    b = attempt('comfortable', -1)
  let data = study(b, a)
  let s = analyze(data, today)
  assert.equal(s.thisWeek, 0)
  assert.equal(s.items[0].due, shift(today, 6))
  data = put(data, { ...a, result: 'comfortable' })
  assert.equal(data.attempts.length, 2)
  assert.equal(analyze(data, today).items[0].due, shift(today, 13))
  data = remove(data, a.id)
  assert.equal(analyze(data, today).thisWeek, 1)
  assert.equal(analyze(data, today).reviews.length, 0)
  assert.equal(analyze(remove(data, b.id), today).completed.length, 0)
})
test('validated backup round trip is idempotent and rejects bad fields', () => {
  const data = study({ ...attempt(), notes: 'dict.get() 🐍', minutes: 20 })
  const restore = (d) => parseData(backup(d), today)
  assert.deepEqual(restore(restore(data)), data)
  assert.throws(() => parseData('{', today))
  assert.throws(() => restore({ ...data, settings: { ...data.settings, goal: -1 } }))
  assert.throws(() => restore(study(data.attempts[0], data.attempts[0])))
  for (const bad of [
    { problem: 99999 },
    { date: '2025-02-29' },
    { date: shift(today, 1) },
    { minutes: 0 },
    { result: 'toString' },
    { notes: 4 },
  ])
    assert.throws(() => restore(study({ ...attempt(), ...bad })))
})
test('goal includes the current day, never divides by zero and handles expired dates', () => {
  const s = clean().settings
  s.deadline = shift(today, 2)
  assert.match(pace(s, 40, today), /^4 new/)
  assert.match(pace(s, 40, s.deadline), /^10 new/)
  assert.match(pace(s, 40, shift(today, 3)), /passed/)
  assert.equal(pace(s, 51, today), 'Goal reached')
})
