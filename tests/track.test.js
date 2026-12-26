import test from 'node:test'
import assert from 'node:assert/strict'
import { TRACKS, locate, pointAt } from '../docs/.vitepress/sim/track.js'
import { RACER } from '../docs/.vitepress/sim/car.js'

test('there are three tracks', () => {
  assert.deepEqual(TRACKS.map((t) => t.id), ['oval', 'esses', 'hairpin'])
})

for (const track of TRACKS) {
  test(`${track.id}: closed, evenly sampled and drivable`, () => {
    const { points, length, width } = track
    const gap = length / points.length
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length]
      assert.ok(Math.abs(Math.hypot(q.x - p.x, q.y - p.y) - gap) < 0.05 * gap)
    })
    const tightest = 1 / Math.max(...points.map((p) => Math.abs(p.kappa)))
    const carRadius = (RACER.lf + RACER.lr) / Math.tan(RACER.maxSteer)
    assert.ok(tightest > width / 2 + 0.1 && tightest > carRadius, `radius ${tightest}`)
  })

  test(`${track.id}: separate parts do not overlap`, () => {
    const { points, length, width } = track
    for (const p of points) {
      for (const q of points) {
        const along = Math.abs(p.s - q.s)
        // Along a half circle of radius width/2 the arc is pi/2 times the chord
        if (Math.min(along, length - along) > 2.5 * width) {
          assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > width, `overlap at s=${p.s} and ${q.s}`)
        }
      }
    }
  })

  test(`${track.id}: locate inverts pointAt`, () => {
    for (let s = 0.013; s < track.length; s += 0.37) {
      for (const offset of [-0.3, 0, 0.3]) {
        const p = pointAt(track, s)
        const place = locate(track, p.x - offset * Math.sin(p.psi), p.y + offset * Math.cos(p.psi))
        const along = Math.abs(place.s - s)
        assert.ok(Math.min(along, track.length - along) < 0.02, `s ${place.s}, expected ${s}`)
        assert.ok(Math.abs(place.offset - offset) < 0.01)
      }
    }
  })
}

test('pointAt wraps around the lap', () => {
  const [track] = TRACKS
  const a = pointAt(track, 1)
  for (const s of [1 + track.length, 1 - track.length]) {
    const b = pointAt(track, s)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9)
  }
})
