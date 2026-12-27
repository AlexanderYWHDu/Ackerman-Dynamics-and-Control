import test from 'node:test'
import assert from 'node:assert/strict'
import { EXAMPLE } from '../docs/.vitepress/sim/bicycle.js'
import {
  boundedMinimum, closedLoop, condensed, cubicRoots, curveFeedforward, discretize, errorModel, follow, lqr,
  pathFromCurvature, piGains, prediction, riccatiStep, scalarCost, simpleModel, speedLoop
} from '../docs/.vitepress/sim/control.js'
import { expm } from '../docs/.vitepress/sim/linear.js'
import { diagonal, dot, exponential, identity, multiply, solve, times } from '../docs/.vitepress/sim/matrix.js'

const DEG = Math.PI / 180
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)
const clip = (u, limit) => Math.max(-limit, Math.min(limit, u))

test('matrix exponential and linear solve', () => {
  for (const A of [[[-1, -2], [2, -1]], [[0, 1], [0, 0]], [[-60, 3], [20, -80]]]) {
    exponential(A).forEach((row, i) => row.forEach((v, j) => close(v, expm(A, 1)[i][j], 1e-9)))
  }
  const A = [[0, 2, 1], [1, 1, 0], [3, 0, 1]]
  multiply(A, solve(A, identity(3))).forEach((row, i) => row.forEach((v, j) => close(v, i === j ? 1 : 0)))
})

test('PI gains and the step responses described in the notes', () => {
  const gains = piGains(1, 5)
  close(gains.Kp, 0.75)
  close(gains.Ki, 2.5)
  const top = (run) => Math.max(...run.map((p) => p.v))
  close(top(speedLoop({ ...gains, target: () => 1 })), 1.025, 2e-3)
  close(speedLoop({ Kp: 0.75, Ki: 0, target: () => 1 }).at(-1).v, 0.75, 1e-4)
  close(top(speedLoop({ ...gains, target: () => 3 })) / 3, 1.19, 5e-3)
  close(top(speedLoop({ ...gains, target: () => 3, unwind: 10 / 3 })) / 3, 1.02, 5e-3)
})

test('cubic roots solve the polynomial, and match the damping table', () => {
  for (const [a, b, c, d] of [[1, 6, 11, 6], [2, 1, 4, 1], [0.5, 1, 2, 9]]) {
    for (const { re, im } of cubicRoots(a, b, c, d)) {
      const [r2, i2] = [re * re - im * im, 2 * re * im]
      const [r3, i3] = [r2 * re - i2 * im, r2 * im + i2 * re]
      close(a * r3 + b * r2 + c * re + d, 0, 1e-7)
      close(a * i3 + b * i2 + c * im, 0, 1e-7)
    }
  }
  for (const [ratio, damping] of [[1, 0], [2, 0.2], [3, 0.36], [5, 0.6]]) {
    const { re, im } = cubicRoots(1, 1, 2 / ratio, 2 / ratio ** 2)[1]
    close(-re / Math.hypot(re, im), damping, 5e-3)
  }
})

test('Pure Pursuit in the simulation agrees with its stability limit and the corner formula', () => {
  const straight = pathFromCurvature([[14, 0]], 0.01)
  const late = (lookahead) => { const run = follow(straight, { y: 0.1 }, { method: 'pp', v: 3, lookahead, tau: 0.1 }, 3, 0.003); return Math.max(...run.slice(-150).map((p) => Math.abs(p.y))) }
  assert.ok(late(0.45) < 0.03)
  assert.ok(late(0.22) > 0.1)
  const corner = pathFromCurvature([[1.5, 0], [1, 1], [0.57, 1], [1, 0], [4, 0]])
  const inside = (lookahead) => Math.max(...follow(corner, {}, { method: 'pp', v: 1, lookahead, tau: 0 }, 5).map((p) => -100 * p.eRear))
  close(inside(0.6), 3.1, 0.15)
  close(inside(1.2), 15.2, 0.3)
})

test('Stanley with steering lag: the polynomial belongs to the equations, and the limit holds', () => {
  const [L, v, tau] = [0.3, 1, 0.5]
  const worst = (k) => Math.max(...cubicRoots(tau, 1, v / L + k, (k * v) / L).map((e) => e.re))
  assert.ok(worst(4.9) < 0)
  assert.ok(worst(5.1) > 0)
  // A root s of the polynomial must make sI - A singular
  const k = 3
  const A = [[0, v, -v], [0, 0, -v / L], [k / (v * tau), 1 / tau, -1 / tau]]
  const s = cubicRoots(tau, 1, v / L + k, (k * v) / L)[0].re
  const [[a, b, c], [d, e, f], [g, h, i]] = A.map((row, n) => row.map((x, m) => (n === m ? s : 0) - x))
  close(a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), 0, 1e-8)
})

test('error model: agrees with the tire forces and Newton', () => {
  const { m, Iz, lf, lr, Cf, Cr } = EXAMPLE
  const v = 3
  const { A, B1, B2 } = errorModel(EXAMPLE, v)
  const [de1, e2, de2, delta, turn] = [0.2, 0.05, -0.3, 0.04, 0.6]
  const vy = de1 - v * e2
  const r = de2 + turn
  const front = Cf * (delta - (vy + lf * r) / v)
  const rear = Cr * (-(vy - lr * r) / v)
  const expected = [de1, (front + rear) / m - v * r + v * de2, de2, (lf * front - lr * rear) / Iz]
  times(A, [0.1, de1, e2, de2]).forEach((x, i) => close(x + B1[i] * delta + B2[i] * turn, expected[i], 1e-9))
})

test('LQR: the scalar table, the lowest cost, and the gains of the notes (checked with SciPy)', () => {
  let P = [[1]]
  for (const value of [1.5, 1.6, 1.6154, 1.6176]) { P = riccatiStep([[1]], [1], [[1]], 1, P).P; close(P[0][0], value, 1e-4) }
  for (const r of [0.1, 1, 10]) {
    const best = lqr([[1]], [1], [1], r)
    close(best.P[0][0], scalarCost(best.K[0], 1, r), 1e-8)
    for (const d of [-0.02, 0.02]) assert.ok(scalarCost(best.K[0] + d, 1, r) > scalarCost(best.K[0], 1, r))
  }
  const { A, B1 } = errorModel(EXAMPLE, 2)
  const d = discretize(A, [B1], 0.02)
  const { K } = lqr(d.A, d.B[0], [100, 0, 25, 0], 1 / (20 * DEG) ** 2)
  ;[3.0233, 0.0536, 1.665, 0.0187].forEach((k, i) => close(K[i], k, 1e-4))
})

test('the complete feedforward removes the offset in a curve', () => {
  const [v, kappa] = [5, 0.2]
  const { A, B1, B2 } = errorModel(EXAMPLE, v)
  const { A: Ad, B: [b, c] } = discretize(A, [B1, B2], 0.02)
  const { K } = lqr(Ad, b, [100, 0, 25, 0], 1 / (20 * DEG) ** 2)
  const settle = (u) => { let x = [0, 0, 0, 0]; for (let i = 0; i < 1000; i++) x = times(Ad, x).map((s, j) => s + b[j] * (u - dot(K, x)) + c[j] * v * kappa); return x }
  const ff = curveFeedforward(EXAMPLE, v, kappa, K)
  close(settle(ff.delta)[0], 0, 1e-9)
  close(settle(ff.delta)[2], ff.heading, 1e-9)
  close(settle(ff.steady)[0], (-K[2] * ff.heading) / K[0], 1e-9)
  close(settle(0)[0], -0.0295, 1e-4)
})

const model = (() => { const { A, B } = simpleModel(0.3, 2); const d = discretize(A, [B], 0.1); return { A: d.A, b: d.B[0] } })()
const q = [400, 0]
const r = 1 / (10 * DEG) ** 2
const { K, P } = lqr(model.A, model.b, q, r)

test('the stacked prediction and cost match a step-by-step simulation', () => {
  const [x0, U, N] = [[0.3, -0.1], [0.05, -0.08, 0.02, 0.04], 4]
  const { F, G } = prediction(model.A, model.b, N)
  const { H, M } = condensed(model.A, model.b, q, r, P, N)
  const run = (inputs) => {
    let x = x0
    let cost = 0
    inputs.forEach((u, k) => {
      x = times(model.A, x).map((v, i) => v + model.b[i] * u)
      if (inputs === U) x.forEach((v, i) => close(v, dot(F[2 * k + i], x0) + dot(G[2 * k + i], U), 1e-12))
      cost += r * u * u + dot(x, times(k < N - 1 ? diagonal(q) : P, x))
    })
    return cost
  }
  close(run(U) - run([0, 0, 0, 0]), dot(U, times(H, U)) / 2 + dot(times(M, x0), U), 1e-9)
})

test('MPC without an active limit is LQR, for any horizon', () => {
  const x = [0.1, 0.05]
  for (const N of [1, 2, 10]) {
    const { H, M } = condensed(model.A, model.b, q, r, P, N)
    close(boundedMinimum(H, times(M, x))[0], -dot(K, x), 1e-7)
  }
})

test('the bounded minimum beats every other allowed plan nearby, and matches the notes', () => {
  const { H, M } = condensed(model.A, model.b, q, r, P, 2)
  const g = times(M, [-0.17, 18 * DEG])
  const [a, b] = boundedMinimum(H, g).map((u) => u / DEG)
  close(a, 0.57, 0.01)
  close(b, -7.74, 0.01)
  const limit = 5 * DEG
  const best = boundedMinimum(H, g, limit)
  close(best[0] / DEG, -0.79, 0.01)
  close(best[1] / DEG, -5)
  const cost = (U) => dot(U, times(H, U)) / 2 + dot(g, U)
  for (let i = 0; i < 200; i++) assert.ok(cost(best.map((u, j) => clip(u + 0.01 * Math.sin(i * (j + 1.7)), limit))) >= cost(best) - 1e-12)
})

test('MPC overshoots less than clipped LQR, and a short horizon needs the terminal cost', () => {
  const limit = 5 * DEG
  const overshoot = (controller) => -100 * Math.min(...closedLoop(model.A, model.b, [0.5, 0], controller, 40).map((p) => p.x[0]))
  const mpc = (N, end) => { const { H, M } = condensed(model.A, model.b, q, r, end, N); return (x) => boundedMinimum(H, times(M, x), limit)[0] }
  close(overshoot((x) => clip(-dot(K, x), limit)), 15.3, 0.1)
  close(overshoot(mpc(10, P)), 2.7, 0.1)
  close(overshoot(mpc(5, P)), 5.4, 0.1)
  assert.ok(overshoot(mpc(2, diagonal(q))) > 20)
})
