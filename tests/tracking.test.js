import test from 'node:test'
import assert from 'node:assert/strict'
import { CAR, figureEight, crossTrack, initialState, step, wrapAngle } from '../docs/.vitepress/sim/tracking.js'

const path = figureEight()
const base = { v: 1, lookahead: 0.6, k: 2, tau: 0 }

/** 运行 40 s，返回 5 s 收敛期之后的最大误差与经过的路径点数。 */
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

test('角度归一化与误差符号', () => {
  assert.ok(Math.abs(wrapAngle(3 * Math.PI / 2) + Math.PI / 2) < 1e-12)
  assert.equal(crossTrack({ x: 0, y: 1, psi: 0 }, { x: 0, y: 0 }), 1)
})

test('Pure Pursuit 收敛并跑完整圈', () => {
  const r = run({ ...base, method: 'pp' })
  assert.ok(r.eRear < 0.1, `后轴误差 ${r.eRear}`)
  assert.ok(r.progress > 2 * path.length)
})

test('Stanley 前轴收敛并跑完整圈', () => {
  const r = run({ ...base, method: 'stanley' })
  assert.ok(r.eFront < 0.05, `前轴误差 ${r.eFront}`)
  assert.ok(r.progress > 2 * path.length)
})

test('前视距离越大，切弯越明显', () => {
  const near = run({ ...base, method: 'pp', lookahead: 0.5 })
  const far = run({ ...base, method: 'pp', lookahead: 1.4 })
  assert.ok(far.eRear > near.eRear)
})
