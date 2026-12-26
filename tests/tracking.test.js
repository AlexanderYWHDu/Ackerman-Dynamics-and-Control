import test from 'node:test'
import assert from 'node:assert/strict'
import { CAR, figureEight, crossTrack, initialState, step, wrapAngle } from '../docs/.vitepress/sim/tracking.js'

const path = figureEight()
const base = { v: 1, lookahead: 0.6, k: 2, tau: 0 }

/** Runs for 40 s. Returns the largest errors after a 5 s settling time and the number of path points passed. */
function run(params) {
  let s = initialState(path)
  let eRear = 0, eFront = 0, progress = 0
  for (let i = 0; i < 4000; i++) {
    const prev = s.rearIdx
    s = step(path, s, params)
    let d = s.rearIdx - prev
    if (d < -path.length / 2) d += path.length
    if (d > path.length / 2) d -= path.length
    progress += d
    assert.ok(Math.abs(s.delta) <= CAR.maxSteer + 1e-12)
    if (s.t > 5) {
      eRear = Math.max(eRear, Math.abs(s.eRear))
      eFront = Math.max(eFront, Math.abs(s.eFront))
    }
  }
  return { eRear, eFront, progress }
}

test('angle wrapping and error sign', () => {
  assert.ok(Math.abs(wrapAngle(3 * Math.PI / 2) + Math.PI / 2) < 1e-12)
  assert.equal(crossTrack({ x: 0, y: 1, psi: 0 }, { x: 0, y: 0 }), 1)
})

test('Pure Pursuit converges and completes laps', () => {
  const r = run({ ...base, method: 'pp' })
  assert.ok(r.eRear < 0.1, `rear error ${r.eRear}`)
  assert.ok(r.progress > 2 * path.length)
})

test('Stanley front axle converges and completes laps', () => {
  const r = run({ ...base, method: 'stanley' })
  assert.ok(r.eFront < 0.05, `front error ${r.eFront}`)
  assert.ok(r.progress > 2 * path.length)
})

test('a longer lookahead cuts corners more', () => {
  const near = run({ ...base, method: 'pp', lookahead: 0.5 })
  const far = run({ ...base, method: 'pp', lookahead: 1.4 })
  assert.ok(far.eRear > near.eRear)
})
