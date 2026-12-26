import test from 'node:test'
import assert from 'node:assert/strict'
import { RACER, restState, stepCar } from '../docs/.vitepress/sim/car.js'

const DT = 0.02
function drive(state, controls, seconds, surface = 'road') {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    state = stepCar(state, typeof controls === 'function' ? controls(state) : controls, surface, DT)
    for (const [key, value] of Object.entries(state)) assert.ok(Number.isFinite(value), `${key} is ${value}`)
  }
  return state
}

test('a slow turn follows the kinematic radius L / tan(delta)', () => {
  const s = drive(restState(0, 0, 0), (c) => ({ steer: 0.6, throttle: c.vx < 0.6 ? 0.3 : 0 }), 4)
  const rear = s.vx / s.r
  const expected = (RACER.lf + RACER.lr) / Math.tan(0.6 * RACER.maxSteer)
  assert.ok(Math.abs(rear / expected - 1) < 0.05, `radius ${rear}, expected ${expected}`)
})

test('steering at rest does not move the car', () => {
  const s = drive(restState(1, 2, 0.5), { steer: 1, throttle: 0 }, 2)
  assert.ok(Math.hypot(s.x - 1, s.y - 2, s.psi - 0.5) < 1e-6)
})

test('full throttle reaches racing speed, and extreme inputs stay finite', () => {
  const fast = drive(restState(0, 0, 0), { steer: 0, throttle: 1 }, 6)
  assert.ok(fast.vx > 5 && fast.vx < 8, `speed ${fast.vx}`)
  drive(fast, { steer: 1, throttle: 1 }, 5)
  drive(fast, { steer: -1, throttle: -1 }, 5)
})

test('braking stops the car and then reverses it', () => {
  const s = drive(drive(restState(0, 0, 0), { steer: 0, throttle: 1 }, 1), { steer: 0, throttle: -1 }, 4)
  assert.ok(s.vx < -0.5 && s.vx > -2, `speed ${s.vx}`)
})

test('grass limits the speed', () => {
  const fast = drive(restState(0, 0, 0), { steer: 0, throttle: 1 }, 4)
  assert.ok(drive(fast, { steer: 0, throttle: 1 }, 3, 'grass').vx < 1.8)
})

test('the servo has a limited rate', () => {
  const s = stepCar(restState(0, 0, 0), { steer: 1, throttle: 0 }, 'road', DT)
  assert.ok(s.delta > 0 && s.delta <= RACER.steerRate * DT + 1e-12)
})

test('too much throttle in a fast turn makes the rear slide more', () => {
  const corner = drive(restState(0, 0, 0), (c) => ({ steer: 0.35, throttle: (2.6 - c.vx) * 0.8 }), 3)
  const slide = (s) => Math.abs(Math.atan2(s.vy - RACER.lr * s.r, s.vx))
  const calm = slide(drive(corner, (c) => ({ steer: 0.35, throttle: (2.6 - c.vx) * 0.8 }), 0.6))
  const power = slide(drive(corner, { steer: 0.35, throttle: 1 }, 0.6))
  assert.ok(power > 2 * calm, `calm ${calm}, power ${power}`)
})
