// Turns pressed keys into smooth controls. The car itself is the same as for player code.

import { RACER } from './car.js'

const STEER_RATE = 5 // 1/s, while a key is held
const RETURN_RATE = 9 // 1/s, back to the center or to the other side
const PEDAL_RATE = 6 // 1/s
// Full key steering is limited to a turn that needs this lateral acceleration, a bit more than the tires give
const MAX_LATERAL = 13 // m/s²

const approach = (x, target, step) => x + Math.max(-step, Math.min(step, target - x))

/** keys: { up, down, left, right }. prev: the controls returned for the previous tick. */
export function keyboardControls(prev, keys, speed, dt) {
  const limit = Math.min(1, Math.atan(((RACER.lf + RACER.lr) * MAX_LATERAL) / Math.max(speed ** 2, 0.01)) / RACER.maxSteer)
  const side = (keys.left ? 1 : 0) - (keys.right ? 1 : 0)
  const turningIn = side !== 0 && side * prev.steer >= 0
  const pedal = (keys.up ? 1 : 0) - (keys.down ? 1 : 0)
  return {
    steer: approach(prev.steer, side * limit, (turningIn ? STEER_RATE : RETURN_RATE) * dt),
    throttle: approach(prev.throttle, pedal, PEDAL_RATE * dt)
  }
}
