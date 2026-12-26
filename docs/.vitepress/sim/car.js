// Dynamic bicycle model of the game's 1:10 car, with saturating tires.
// Position is the center of gravity. Sign conventions: docs/reference/notation.md.

const G = 9.81

export const RACER = {
  lf: 0.15, lr: 0.15, width: 0.2, // m
  mass: 3, inertia: 0.05, // kg, kg·m²
  maxSteer: Math.PI / 6, steerRate: 5, // rad, rad/s
  topSpeed: 7, reverseSpeed: 1.5, // m/s
  motorAccel: 4.6, brakeAccel: 7, brakeFront: 0.6, // m/s², share of braking at the front axle
  rolling: 0.3, // m/s²
  // Tire force = grip · load · sin(C · atan(B · slip)). A little less grip at the front keeps the car stable.
  gripFront: 0.98, gripRear: 1.05, B: 9, C: 1.4,
  grassGrip: 0.45, grassDrag: 1.5 // share of road grip, 1/s
}

const SUBSTEP = 0.002
// Below this wheel speed slip is measured against a constant, so that it stays finite at rest
const SLIP_SPEED = 0.5

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export function restState(x, y, psi) {
  return { x, y, psi, vx: 0, vy: 0, r: 0, delta: 0 }
}

/** Slip angle of the rear tires, positive when the rear slides left. */
export function rearSlip({ vx, vy, r }) {
  return Math.atan2(vy - RACER.lr * r, Math.max(Math.abs(vx), SLIP_SPEED))
}

/** Lateral tire force. The tire has one grip budget, shared with the longitudinal force. */
function sideForce(vLong, vLat, longForce, limit) {
  const slip = Math.atan2(vLat, Math.max(Math.abs(vLong), SLIP_SPEED))
  const share = Math.sqrt(Math.max(0, 1 - (longForce / limit) ** 2))
  return -limit * share * Math.sin(RACER.C * Math.atan(RACER.B * slip))
}

/** controls: { steer, throttle }, both in [-1, 1]. surface: 'road' | 'grass'. */
export function stepCar(state, controls, surface, dt) {
  const n = Math.max(1, Math.round(dt / SUBSTEP))
  let s = state
  for (let i = 0; i < n; i++) s = substep(s, controls, surface, dt / n)
  return s
}

function substep(s, { steer, throttle }, surface, dt) {
  const c = RACER
  const grass = surface === 'grass'
  const load = (c.mass * G) / 2
  const limitF = c.gripFront * load * (grass ? c.grassGrip : 1)
  const limitR = c.gripRear * load * (grass ? c.grassGrip : 1)

  const target = clamp(steer, -1, 1) * c.maxSteer
  const delta = s.delta + clamp(target - s.delta, -c.steerRate * dt, c.steerRate * dt)

  const pedal = clamp(throttle, -1, 1)
  let motor = 0
  let brake = 0
  if (pedal > 0) motor = pedal * c.motorAccel * Math.min(1, 1 - s.vx / c.topSpeed)
  else if (s.vx > 0.05) brake = pedal * c.brakeAccel
  else motor = pedal * c.motorAccel * Math.max(0, 1 + s.vx / c.reverseSpeed)
  const longF = clamp(c.mass * brake * c.brakeFront, -limitF, limitF)
  const longR = clamp(c.mass * (motor + brake * (1 - c.brakeFront)), -limitR, limitR)

  const cos = Math.cos(delta)
  const sin = Math.sin(delta)
  const frontLat = s.vy + c.lf * s.r
  const sideF = sideForce(s.vx * cos + frontLat * sin, frontLat * cos - s.vx * sin, longF, limitF)
  const sideR = sideForce(s.vx, s.vy - c.lr * s.r, longR, limitR)

  const drag = grass ? c.grassDrag : 0
  const rolling = c.rolling * Math.tanh(s.vx / 0.1)
  const ax = (longR + longF * cos - sideF * sin) / c.mass + s.r * s.vy - drag * s.vx - rolling
  const ay = (sideR + sideF * cos + longF * sin) / c.mass - s.r * s.vx - drag * s.vy
  const alpha = (c.lf * (sideF * cos + longF * sin) - c.lr * sideR) / c.inertia

  const vx = s.vx + ax * dt
  const vy = s.vy + ay * dt
  const r = s.r + alpha * dt
  const mid = s.psi + (r * dt) / 2
  const psi = s.psi + r * dt
  return {
    x: s.x + (vx * Math.cos(mid) - vy * Math.sin(mid)) * dt,
    y: s.y + (vx * Math.sin(mid) + vy * Math.cos(mid)) * dt,
    psi: Math.atan2(Math.sin(psi), Math.cos(psi)),
    vx, vy, r, delta
  }
}
