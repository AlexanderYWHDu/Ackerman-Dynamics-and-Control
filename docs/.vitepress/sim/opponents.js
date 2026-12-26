// Built-in opponents. They use the same drive(car) interface as the player.

import { RACER } from './car.js'

const L = RACER.lf + RACER.lr

/**
 * Pure Pursuit steering with braking before corners.
 * look: lookahead distance at rest (m), lookGain: extra lookahead per speed (s),
 * grip: lateral acceleration used in corners (m/s²), brake: deceleration it plans with (m/s²),
 * cut: how strongly it moves toward the inside of corners (m²)
 */
export function createRacer({ look, lookGain, grip, brake, cut = 0 }) {
  return function drive(car) {
    const target = car.ahead(look + lookGain * Math.max(0, car.speed))
    const inside = Math.max(-0.45, Math.min(0.45, cut * target.curvature)) * (car.trackWidth / 1.2)
    const angle = target.angle + Math.atan2(inside, target.distance)
    const steer = Math.atan((2 * L * Math.sin(angle)) / target.distance) / RACER.maxSteer

    let speed = RACER.topSpeed
    for (let d = 0; d < 4; d += 0.1) {
      const corner = grip / Math.max(0.05, Math.abs(car.ahead(d).curvature))
      speed = Math.min(speed, Math.sqrt(corner + 2 * brake * d))
    }
    return { steer, throttle: 2 * (speed - car.speed) }
  }
}

// Lap times are about 11.9 / 9.6 / 7.8 s (Oval), 16.1 / 12.3 / 9.3 s (Esses) and 21.3 / 16.8 / 14.1 s (Hairpin).
// Bronze and silver are meant for keyboard drivers, gold mainly for player code.
const GOLD_GRIP = { oval: 9.7, esses: 11.1, hairpin: 8 }

export const OPPONENTS = [
  { id: 'bronze', name: 'Bronze', create: () => createRacer({ look: 0.4, lookGain: 0.2, grip: 2.1, brake: 2 }) },
  { id: 'silver', name: 'Silver', create: () => createRacer({ look: 0.4, lookGain: 0.2, grip: 4, brake: 3, cut: 0.25 }) },
  { id: 'gold', name: 'Gold', create: (trackId) => createRacer({ look: 0.4, lookGain: 0.25, grip: GOLD_GRIP[trackId], brake: 5, cut: 0.7 }) }
]
