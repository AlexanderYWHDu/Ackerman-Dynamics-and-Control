import test from 'node:test'
import assert from 'node:assert/strict'
import { TRACKS, pointAt } from '../docs/.vitepress/sim/track.js'
import { GATES, TICK, TIME_LIMIT, newRace, poseAt, stepRace } from '../docs/.vitepress/sim/race.js'

const [oval] = TRACKS
const STILL = { steer: 0, throttle: 0 }

/** Puts the car on the center line at s, moving along it at 5 m/s, then advances one tick. */
function visit(race, s, offset = 0) {
  const p = pointAt(race.track, s)
  Object.assign(race.car, {
    x: p.x - offset * Math.sin(p.psi), y: p.y + offset * Math.cos(p.psi), psi: p.psi, vx: 5, vy: 0, r: 0
  })
  stepRace(race, STILL)
}

/** Drives along the center line at 5 m/s from one distance to another. */
function follow(race, from, to, offset = 0) {
  for (let s = from; s < to && race.status === 'racing'; s += 5 * TICK) visit(race, s, offset)
}

test('a full lap finishes, with the time interpolated within the tick', () => {
  const race = newRace(oval)
  follow(race, 0, oval.length + 1)
  assert.equal(race.status, 'finished')
  assert.ok(Math.abs(race.time - oval.length / 5) < 0.03, `time ${race.time}`)
  assert.notEqual(race.time, race.t)
})

test('skipping part of the track does not count as a lap', () => {
  const race = newRace(oval)
  follow(race, 0, oval.length * 0.3)
  follow(race, oval.length * 0.6, oval.length * 0.7)
  assert.ok(race.missed)
  follow(race, oval.length * 0.7, oval.length + 1)
  assert.equal(race.status, 'racing')
  assert.ok(race.missed, 'the warning stays until the gate is passed')
  assert.equal(race.nextGate, Math.ceil(0.3 * GATES))
})

test('going back to a missed gate makes the lap valid again', () => {
  const race = newRace(oval)
  follow(race, 0, oval.length * 0.3)
  follow(race, oval.length * 0.6, oval.length * 0.7)
  assert.ok(race.missed)
  follow(race, oval.length * 0.29, oval.length + 1)
  assert.equal(race.status, 'finished')
})

test('backing over the start line does not finish the lap', () => {
  const race = newRace(oval)
  for (let i = 0; i < 100; i++) stepRace(race, { steer: 0, throttle: -1 })
  for (let i = 0; i < 100; i++) stepRace(race, { steer: 0, throttle: 1 })
  assert.equal(race.status, 'racing')
  assert.ok(!race.missed)
})

test('a small excursion does not lose a gate, but the car is off the track', () => {
  const race = newRace(oval)
  follow(race, 0, oval.length / 2, oval.width / 2 + 0.2)
  assert.equal(race.onTrack, false)
  assert.ok(!race.missed)
})

test('the race ends after the time limit', () => {
  const race = newRace(oval)
  for (let i = 0; i < TIME_LIMIT / TICK + 5; i++) stepRace(race, STILL)
  assert.equal(race.status, 'dnf')
  assert.ok(Math.abs(race.t - TIME_LIMIT) < 1e-6)
})

test('poses are interpolated the short way around and clamped at the end', () => {
  const frames = [[0, 0, 3.1, 0, 0], [1, 2, -3.1, 0.2, 0]]
  const mid = poseAt(frames, TICK / 2)
  assert.ok(Math.abs(mid.x - 0.5) < 1e-9 && Math.abs(mid.delta - 0.1) < 1e-9)
  assert.ok(Math.abs(Math.abs(mid.psi) - Math.PI) < 0.01, `psi ${mid.psi}`)
  assert.equal(poseAt(frames, 99).x, 1)
})
