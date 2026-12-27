import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, eigenvalues, expm, steadyState } from '../docs/.vitepress/sim/linear.js'
import {
  EXAMPLE, brushForce, criticalSpeed, frontLoad, lateralModel, moveArc, sidewaysShift, steeringGeometry, understeer
} from '../docs/.vitepress/sim/bicycle.js'

const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)

/** Integrates x' = f(x) with small Runge–Kutta steps, as an independent check. */
function integrate(f, x, time, n = 4000) {
  const h = time / n
  const add = (p, q, k) => p.map((v, i) => v + k * q[i])
  for (let i = 0; i < n; i++) {
    const k1 = f(x)
    const k2 = f(add(x, k1, h / 2))
    const k3 = f(add(x, k2, h / 2))
    const k4 = f(add(x, k3, h))
    x = x.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
  }
  return x
}

test('eigenvalues of real, complex and repeated cases', () => {
  assert.deepEqual(eigenvalues([[2, 0], [0, -3]]), [{ re: 2, im: 0 }, { re: -3, im: 0 }])
  assert.deepEqual(eigenvalues([[-1, -2], [2, -1]]), [{ re: -1, im: 2 }, { re: -1, im: -2 }])
  assert.deepEqual(eigenvalues([[0, 1], [0, 0]]).map((e) => e.re), [0, 0])
})

test('the matrix exponential solves the differential equation', () => {
  for (const A of [[[-1, -2], [2, -1]], [[1, 2], [0.5, -3]], [[0, 1], [0, 0]], [[-2, 1], [0, -2]]]) {
    const x0 = [0.7, -1.2]
    const expected = integrate((x) => apply(A, x), x0, 1.3)
    apply(expm(A, 1.3), x0).forEach((v, i) => close(v, expected[i], 1e-8))
  }
})

test('the steady state has zero derivative', () => {
  const [A, b] = [[[-3, 1], [2, -4]], [1, 5]]
  const x = steadyState(A, b, 0.4)
  apply(A, x).forEach((v, i) => close(v + b[i] * 0.4, 0))
})

test('steering geometry: numbers of the notes, both turns, straight', () => {
  const left = steeringGeometry(Math.PI / 6)
  close(left.R, 0.5196, 1e-4)
  close((left.left * 180) / Math.PI, 35.6, 0.06)
  close((left.right * 180) / Math.PI, 25.8, 0.06)
  const right = steeringGeometry(-Math.PI / 6)
  close(right.left, -left.right)
  close(right.R, -left.R)
  assert.equal(steeringGeometry(0).R, Infinity)
})

test('the exact arc step agrees with integration, the others have the stated errors', () => {
  const [start, ds, dpsi] = [{ x: 1, y: 2, psi: 0.4 }, 0.5, 0.3]
  const [x, y, psi] = integrate(([, , a]) => [ds * Math.cos(a), ds * Math.sin(a), dpsi], [1, 2, 0.4], 1)
  const exact = moveArc(start, ds, dpsi)
  close(exact.x, x, 1e-9)
  close(exact.y, y, 1e-9)
  close(exact.psi, psi, 1e-9)
  const error = (method) => { const p = moveArc(start, ds, dpsi, method); return Math.hypot(p.x - x, p.y - y) }
  close(error('midpoint'), (ds * dpsi ** 2) / 24, 1e-5)
  close(error('euler'), (ds * dpsi) / 2, 1e-3)
  assert.deepEqual(moveArc({ x: 0, y: 0, psi: 0 }, 2, 0), { x: 2, y: 0, psi: 0 })
})

test('three moves shift the car straight sideways', () => {
  const [theta, R] = [0.7, 0.52]
  const end = sidewaysShift(theta, R, 1)
  close(end.x, 0)
  close(end.y, 2 * R * (1 - Math.cos(theta)))
  close(end.psi, 0)
  assert.deepEqual(sidewaysShift(theta, R, 0), { x: 0, y: 0, psi: 0, steer: 0 })
  // No jump anywhere on the way
  let last = sidewaysShift(theta, R, 0)
  for (let u = 0.001; u <= 1; u += 0.001) {
    const p = sidewaysShift(theta, R, u)
    assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 0.01)
    last = p
  }
})

test('the brush model agrees with a sum over the bristles', () => {
  const tire = { C: 180, mu: 0.9, Fz: 14.7 }
  const a = 0.02 // half length of the contact patch; the result does not depend on it
  for (const alpha of [0.03, 0.09, 0.15, 0.3]) {
    const stiffness = tire.C / (2 * a * a)
    let sum = 0
    const n = 20000
    for (let i = 0; i < n; i++) {
      const xi = (2 * a * (i + 0.5)) / n
      const limit = ((tire.mu * 3 * tire.Fz) / (4 * a ** 3)) * xi * (2 * a - xi)
      sum += Math.min(stiffness * xi * Math.tan(alpha), limit) * ((2 * a) / n)
    }
    close(brushForce(alpha, tire), sum, 1e-3)
    close(brushForce(-alpha, tire), -sum, 1e-3)
  }
  close(brushForce(1e-5, tire) / 1e-5, tire.C, 0.02)
})

test('lateral model: a steady turn needs the angle L / R + Kus ay', () => {
  for (const car of [EXAMPLE, { ...EXAMPLE, lf: 0.19, lr: 0.11 }]) {
    const [v, delta] = [3, 0.05]
    const { A, B } = lateralModel(car, v)
    const [, r] = steadyState(A, B, delta)
    close(delta, (car.L * r) / v + understeer(car) * v * r, 1e-12)
  }
})

test('an oversteering car loses stability exactly at its critical speed', () => {
  const car = { ...EXAMPLE, lf: 0.19, lr: 0.11 }
  const limit = criticalSpeed(car)
  assert.ok(limit > 5 && limit < 15, `${limit}`)
  const slowest = (v) => eigenvalues(lateralModel(car, v).A)[0].re
  assert.ok(slowest(0.99 * limit) < 0 && slowest(1.01 * limit) > 0)
  assert.equal(criticalSpeed(EXAMPLE), Infinity)
  const neutral = EXAMPLE.Cr / (EXAMPLE.Cf + EXAMPLE.Cr)
  assert.equal(criticalSpeed({ ...EXAMPLE, lf: 0.3 * neutral, lr: 0.3 * (1 - neutral) }), Infinity)
  assert.equal(criticalSpeed({ ...EXAMPLE, lf: (0.3 * 52) / 100, lr: 0.3 * (1 - 52 / 100) }), Infinity)
  for (let v = 0.5; v < 60; v += 0.5) assert.ok(eigenvalues(lateralModel(EXAMPLE, v).A)[0].re < 0)
  close(frontLoad(EXAMPLE), 14.715)
})
