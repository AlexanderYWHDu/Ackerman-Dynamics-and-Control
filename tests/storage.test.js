import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTrack, saveTrack } from '../docs/.vitepress/game/storage.js'
import { SIM_VERSION } from '../docs/.vitepress/sim/race.js'

const memory = (data = {}) => ({ data, getItem: (k) => data[k] ?? null, setItem(k, v) { data[k] = v } })
const EMPTY = { draft: null, manual: null, code: null }
const lap = { time: 12.512345678, frames: [[0, 0, 0, 0, 0], [1, 2, 0.5, 0.1, 1]] }

test('data survives saving and loading, separately for each track', () => {
  const storage = memory()
  const data = { draft: 'x', manual: lap, code: { ...lap, source: 'y' } }
  assert.equal(saveTrack(storage, 'oval', data), true)
  assert.deepEqual(loadTrack(storage, 'oval'), data)
  assert.deepEqual(loadTrack(storage, 'esses'), EMPTY)
})

test('records from another simulation version are dropped, the draft is kept', () => {
  const storage = memory()
  saveTrack(storage, 'oval', { draft: 'x', manual: lap, code: { ...lap, source: 'y' } })
  const [key] = Object.keys(storage.data)
  storage.data[key] = JSON.stringify({ ...JSON.parse(storage.data[key]), version: SIM_VERSION + 1 })
  assert.deepEqual(loadTrack(storage, 'oval'), { ...EMPTY, draft: 'x' })
})

test('damaged data is ignored', () => {
  const storage = memory()
  saveTrack(storage, 'oval', EMPTY)
  const [key] = Object.keys(storage.data)
  const bad = [
    '{', 'null', '[]', '5',
    JSON.stringify({ version: SIM_VERSION, draft: 5, manual: { time: 'x', frames: [] }, code: { time: 1, frames: [[1]], source: 'y' } }),
    JSON.stringify({ version: SIM_VERSION, manual: { time: 1, frames: [] }, code: lap })
  ]
  for (const text of bad) {
    storage.data[key] = text
    assert.deepEqual(loadTrack(storage, 'oval'), EMPTY, text)
  }
})

test('unavailable storage does not throw', () => {
  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('full') } }
  for (const storage of [broken, null]) {
    assert.deepEqual(loadTrack(storage, 'oval'), EMPTY)
    assert.equal(saveTrack(storage, 'oval', EMPTY), false)
  }
})
