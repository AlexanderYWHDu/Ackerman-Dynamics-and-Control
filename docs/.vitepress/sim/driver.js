// The interface between a drive(car) function and the race.

import { newRace, stepRace } from './race.js'
import { rearSlip } from './car.js'
import { pointAt } from './track.js'

/** The object passed to drive(). All angles and offsets are positive to the left. */
export function carView(race) {
  const { car, track, place } = race
  return {
    speed: car.vx, x: car.x, y: car.y, heading: car.psi,
    yawRate: car.r, slip: rearSlip(car),
    offset: place.offset, trackWidth: track.width, onTrack: race.onTrack, time: race.t,
    ahead(d) {
      if (!Number.isFinite(d)) throw new TypeError(`car.ahead(d) needs a finite number, got ${d}`)
      const p = pointAt(track, place.s + d)
      const [dx, dy] = [p.x - car.x, p.y - car.y]
      const angle = Math.atan2(dy, dx) - car.psi
      return {
        x: p.x, y: p.y, distance: Math.hypot(dx, dy),
        angle: Math.atan2(Math.sin(angle), Math.cos(angle)), curvature: p.kappa
      }
    }
  }
}

const clamp = (x) => Math.max(-1, Math.min(1, x))

function readControls(value) {
  if (!Number.isFinite(value?.steer) || !Number.isFinite(value?.throttle)) {
    throw new TypeError('drive() must return { steer, throttle } with two finite numbers')
  }
  return { steer: clamp(value.steer), throttle: clamp(value.throttle) }
}

/** Drives one lap. If drive() throws, status is 'error' and the frames up to that point are kept. */
export function runLap(track, drive) {
  const race = newRace(track)
  try {
    while (race.status === 'racing') stepRace(race, readControls(drive(carView(race))))
  } catch (error) {
    return { status: 'error', time: null, frames: race.frames, error }
  }
  return { status: race.status, time: race.time, frames: race.frames, error: null }
}
