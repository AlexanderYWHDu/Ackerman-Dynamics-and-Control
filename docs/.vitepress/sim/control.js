// Controllers and simulations behind the figures of the control chapter. Derivations: docs/control/. Signs: docs/reference/notation.md.

import { add, diagonal, dot, exponential, identity, multiply, solve, times, transpose, zeros } from './matrix.js'
import { step } from './tracking.js'

// --- Speed control ---

/** Example motor: T v' + v = K u with the command u between -1 and 1. */
export const MOTOR = { K: 4, T: 0.4 }

/** PI gains that give the chosen damping ratio and natural frequency. */
export const piGains = (zeta, omega, { K, T } = MOTOR) => ({ Kp: (2 * zeta * omega * T - 1) / K, Ki: (omega * omega * T) / K })

/** Closed speed loop from standstill. unwind is the anti-windup gain in 1/s, 0 for none. target(t) in m/s. */
export function speedLoop({ Kp, Ki, target, unwind = 0, limit = 1, time = 3, dt = 0.001 }, { K, T } = MOTOR) {
  let [v, integral] = [0, 0]
  const out = []
  for (let i = 0; i <= Math.round(time / dt); i++) {
    const error = target(i * dt) - v
    const wanted = Kp * error + integral
    const u = Math.max(-limit, Math.min(limit, wanted))
    out.push({ t: i * dt, v, u, wanted })
    integral += dt * (Ki * error + unwind * (u - wanted))
    v += (dt * (K * u - v)) / T
  }
  return out
}

// --- Geometric steering ---

/** Roots of a3 s³ + a2 s² + a1 s + a0 as { re, im }, the real one first. */
export function cubicRoots(a3, a2, a1, a0) {
  const [b, c, d] = [a2 / a3, a1 / a3, a0 / a3]
  const f = (s) => ((s + b) * s + c) * s + d
  let high = 1 + Math.max(Math.abs(b), Math.abs(c), Math.abs(d))
  let low = -high
  for (let i = 0; i < 200; i++) {
    const middle = (low + high) / 2
    if (f(middle) > 0) high = middle
    else low = middle
  }
  const real = (low + high) / 2
  // Divide by (s - real), then solve the quadratic s² + p s + q
  const p = b + real
  const q = c + real * p
  const disc = (p * p) / 4 - q
  const root = Math.sqrt(Math.abs(disc))
  return [{ re: real, im: 0 }, ...(disc >= 0
    ? [{ re: -p / 2 + root, im: 0 }, { re: -p / 2 - root, im: 0 }]
    : [{ re: -p / 2, im: root }, { re: -p / 2, im: -root }])]
}

/** Path from a list of [length, curvature at its end]. Curvature changes linearly along each piece. */
export function pathFromCurvature(pieces, spacing = 0.005) {
  const path = [{ x: 0, y: 0, psi: 0, s: 0, kappa: 0 }]
  for (const [length, end] of pieces) {
    const start = path.at(-1).kappa
    const n = Math.round(length / spacing)
    for (let i = 1; i <= n; i++) {
      const p = path.at(-1)
      const kappa = start + ((end - start) * i) / n
      const psi = p.psi + (spacing * (p.kappa + kappa)) / 2
      const middle = (p.psi + psi) / 2
      path.push({ x: p.x + spacing * Math.cos(middle), y: p.y + spacing * Math.sin(middle), psi, s: p.s + spacing, kappa })
    }
  }
  return path
}

/** Drives along an open path with the simulator of docs/control/simulator.md. Stops shortly before the path ends. */
export function follow(path, { x = 0, y = 0, psi = 0 }, params, time, dt = 0.01) {
  let s = { x, y, psi, delta: 0, rearIdx: 0, frontIdx: 0, t: 0, target: path[0], eRear: 0, eFront: 0 }
  const out = [s]
  for (let i = 0; i < Math.round(time / dt); i++) {
    s = step(path, s, params, dt)
    if (s.frontIdx > path.length * 0.9) break
    out.push(s)
  }
  return out
}

// --- LQR ---

/** Error model [e1, e1', e2, e2']' = A x + B1 delta + B2 psiRef' at the speed v. */
export function errorModel({ m, Iz, lf, lr, Cf, Cr }, v) {
  const balance = lf * Cf - lr * Cr
  const turning = lf * lf * Cf + lr * lr * Cr
  return {
    A: [
      [0, 1, 0, 0],
      [0, -(Cf + Cr) / (m * v), (Cf + Cr) / m, -balance / (m * v)],
      [0, 0, 0, 1],
      [0, -balance / (Iz * v), balance / Iz, -turning / (Iz * v)]
    ],
    B1: [0, Cf / m, 0, (lf * Cf) / Iz],
    B2: [0, -balance / (m * v) - v, 0, -turning / (Iz * v)]
  }
}

/** Offset and heading at small angles, steered directly: the car of docs/background/linear-systems.md. */
export const simpleModel = (L, v) => ({ A: [[0, v], [0, 0]], B: [0, v / L] })

/** Exact step for inputs that are held constant. columns is a list of input vectors, and so is the returned B. */
export function discretize(A, columns, dt) {
  const n = A.length
  const M = zeros(n + columns.length, n + columns.length)
  A.forEach((row, i) => {
    row.forEach((v, j) => { M[i][j] = v * dt })
    columns.forEach((b, j) => { M[i][n + j] = b[i] * dt })
  })
  const E = exponential(M)
  return { A: E.slice(0, n).map((row) => row.slice(0, n)), B: columns.map((_, j) => E.slice(0, n).map((row) => row[n + j])) }
}

/** One Riccati step for a single input: the best gain K for the cost-to-go P, and the new cost-to-go. */
export function riccatiStep(A, b, Q, r, P) {
  const PA = multiply(P, A)
  const K = PA[0].map((_, j) => b.reduce((s, v, i) => s + v * PA[i][j], 0))
  const s = r + dot(b, times(P, b))
  const next = add(Q, multiply(transpose(A), PA))
  return { K: K.map((v) => v / s), P: next.map((row, i) => row.map((v, j) => v - (K[i] * K[j]) / s)) }
}

/** Infinite-horizon LQR gain for one input. q is the diagonal of Q. */
export function lqr(A, b, q, r) {
  const Q = diagonal(q)
  let state = { P: Q }
  for (let i = 0; i < 20000; i++) {
    const next = riccatiStep(A, b, Q, r, state.P)
    const change = Math.max(...next.P.flatMap((row, j) => row.map((v, k) => Math.abs(v - state.P[j][k]))))
    const size = Math.max(...next.P.flat().map(Math.abs))
    state = next
    if (change < 1e-12 * size) break
  }
  return { K: riccatiStep(A, b, Q, r, state.P).K, P: state.P }
}

/** Cost of x₀ = 1 for x[k+1] = x[k] + u[k] with u = -K x: the sum of q x² + r u². */
export const scalarCost = (K, q, r) => (Math.abs(1 - K) < 1 ? (q + r * K * K) / (1 - (1 - K) ** 2) : Infinity)

/** Steering angle that holds the car on a curve without an offset, and the heading error that remains. */
export function curveFeedforward({ m, lf, lr, Cf, Cr }, v, kappa, K) {
  const L = lf + lr
  const Kus = (m / L) * (lr / Cf - lf / Cr)
  const heading = -lr * kappa + ((m * lf) / (L * Cr)) * v * v * kappa
  const steady = L * kappa + Kus * v * v * kappa
  return { heading, steady, delta: steady + K[2] * heading }
}

// --- MPC ---

/** Stacked prediction X = F x0 + G U for N steps with one input. */
export function prediction(A, b, N) {
  const n = b.length
  const F = []
  const G = []
  let power = identity(n)
  const responses = [] // A^k b
  for (let k = 0; k < N; k++) {
    responses.push(times(power, b))
    power = multiply(A, power)
    F.push(...power)
    for (let i = 0; i < n; i++) G.push(Array.from({ length: N }, (_, j) => (j <= k ? responses[k - j][i] : 0)))
  }
  return { F, G }
}

/** Matrices of the quadratic program: H, and M with g = M x0. q is the diagonal of Q, P the terminal weight. */
export function condensed(A, b, q, r, P, N) {
  const { F, G } = prediction(A, b, N)
  const n = b.length
  const weigh = (M) => M.map((row, i) => {
    const k = Math.floor(i / n)
    if (k < N - 1) return row.map((v) => v * q[i % n])
    return row.map((_, j) => P[i % n].reduce((s, p, l) => s + p * M[k * n + l][j], 0))
  })
  const Gt = transpose(G)
  const H = multiply(Gt, weigh(G)).map((row, i) => row.map((v, j) => 2 * (v + (i === j ? r : 0))))
  return { H, M: multiply(Gt, weigh(F)).map((row) => row.map((v) => 2 * v)) }
}

/** Minimizes ½ UᵀHU + gᵀU subject to |U[i]| <= limit, by adjusting one input at a time until nothing changes. */
export function boundedMinimum(H, g, limit = Infinity) {
  const U = new Array(g.length).fill(0)
  for (let sweep = 0; sweep < 5000; sweep++) {
    let move = 0
    for (let i = 0; i < U.length; i++) {
      const best = U[i] - (dot(H[i], U) + g[i]) / H[i][i]
      const next = Math.max(-limit, Math.min(limit, best))
      move = Math.max(move, Math.abs(next - U[i]))
      U[i] = next
    }
    if (move < 1e-9) break
  }
  return U
}

/** Closed loop x[k+1] = A x + b u with u = controller(x). Returns the states and inputs of all steps. */
export function closedLoop(A, b, x0, controller, steps) {
  let x = x0
  const out = []
  for (let k = 0; k <= steps; k++) {
    const u = controller(x)
    out.push({ x, u })
    x = times(A, x).map((v, i) => v + b[i] * u)
  }
  return out
}
