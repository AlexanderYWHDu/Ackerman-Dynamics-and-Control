// Race rules, shared by keyboard driving and player code: one lap from a standing start.

import { rearSlip, restState, stepCar } from './car.js'
import { locate, pointAt } from './track.js'

export const TICK = 0.02 // s, one control period
export const TIME_LIMIT = 90 // s
export const GATES = 12 // checkpoints per lap, the last one is the finish line
// Increase after changing the car, a track or these rules: old lap records are then dropped
export const SIM_VERSION = 1

const SKID_SLIP = 0.17 // rad

function frameOf(car) {
  const skid = Math.abs(rearSlip(car)) > SKID_SLIP && Math.hypot(car.vx, car.vy) > 0.8
  return [car.x, car.y, car.psi, car.delta, skid ? 1 : 0]
}

export function newRace(track) {
  const start = pointAt(track, 0)
  const car = restState(start.x, start.y, start.psi)
  return {
    track, car, t: 0,
    place: { s: 0, offset: 0 }, onTrack: true,
    nextGate: 1, missed: false,
    status: 'racing', // 'racing' | 'finished' | 'dnf'
    time: null,
    frames: [frameOf(car)]
  }
}

/** Signed distance along the lap from gate to s, in [-length/2, length/2). */
function pastGate(track, s, gate) {
  const { length } = track
  const d = s - (gate / GATES) * length
  return ((((d + length / 2) % length) + length) % length) - length / 2
}

/** Advances the race by one tick. */
export function stepRace(race, controls) {
  if (race.status !== 'racing') return
  const { track } = race
  const before = race.place
  race.car = stepCar(race.car, controls, race.onTrack ? 'road' : 'grass', TICK)
  race.place = locate(track, race.car.x, race.car.y)
  race.onTrack = Math.abs(race.place.offset) <= track.width / 2
  const ticks = race.frames.push(frameOf(race.car)) - 1
  race.t = ticks * TICK

  const from = pastGate(track, before.s, race.nextGate)
  const to = pastGate(track, race.place.s, race.nextGate)
  // The size limit rejects jumps between two parts of the track that lie next to each other
  const passed = from < 0 && to >= 0 && to - from < 1 && Math.abs(race.place.offset) < track.width
  if (passed && race.nextGate === GATES) {
    race.status = 'finished'
    race.time = race.t - (TICK * to) / (to - from)
    return
  }
  if (passed) race.nextGate++
  // Stays set until the gate is passed, even when the car is more than half a lap further on
  race.missed = !passed && (race.missed || to >= 0)
  if (ticks >= Math.round(TIME_LIMIT / TICK)) race.status = 'dnf'
}

/** Pose at time t, interpolated between recorded frames and clamped to the first and last one. */
export function poseAt(frames, t) {
  const u = Math.max(0, Math.min(frames.length - 1, t / TICK))
  const i = Math.floor(u)
  const a = frames[i]
  const b = frames[Math.min(i + 1, frames.length - 1)]
  const mix = (k) => a[k] + (u - i) * (b[k] - a[k])
  const turn = Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2]))
  return { x: mix(0), y: mix(1), psi: a[2] + (u - i) * turn, delta: mix(3) }
}
