import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoData } from '../src/demo.ts'
import { analyze, backup, parseData, put, setReviewHold } from '../src/model.ts'

test('demo stays usable on any day and starts fresh each time', () => {
  for (const today of ['2026-01-01', '2028-02-29', '2027-11-07']) {
    const data = demoData(today)
    const stats = analyze(parseData(backup(data), today), today)
    assert.equal(stats.due.length, 3)
    assert.equal(stats.fresh.length, 2)
    assert.equal(stats.completed.length, 24)
    assert.equal(data.sync, undefined)
    const changed = put(setReviewHold(data, [739], 'paused'), {
      id: 'new', problem: 36, date: today, notes: '', result: 'comfortable',
    })
    assert.notDeepEqual(changed, demoData(today))
    assert.deepEqual(data, demoData(today))
  }
})
