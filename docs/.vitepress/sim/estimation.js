// Gaussians, odometry errors and Kalman filters. Derivations: docs/background/ and docs/slam/.
import { add, diagonal, identity, multiply, solve, times, transpose } from './matrix.js'

const { PI, atan2, cos, exp, hypot, max, sin, sqrt } = Math
export const wrap = (a) => atan2(sin(a), cos(a))

/** Random numbers that are the same for the same seed: uniform() in [0, 1) and normal() with variance 1. */
export function randomSource(seed) {
  let state = seed >>> 0
  const uniform = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { uniform, normal: () => sqrt(-2 * Math.log(1 - uniform())) * cos(2 * PI * uniform()) }
}

export const gaussian = (x, mean, variance) => exp(-((x - mean) ** 2) / (2 * variance)) / sqrt(2 * PI * variance)

/** Combines two independent estimates of the same number, given as [mean, variance]. */
export function fuse([m1, v1], [m2, v2]) {
  const gain = v1 / (v1 + v2)
  return { mean: m1 + gain * (m2 - m1), variance: (1 - gain) * v1, gain }
}

/** Half axes a >= b of the ellipse of a 2x2 covariance matrix for one standard deviation, and the direction of a. */
export function ellipse([[p, q], [, r]]) {
  const middle = (p + r) / 2
  const root = hypot((p - r) / 2, q)
  return { a: sqrt(max(0, middle + root)), b: sqrt(max(0, middle - root)), angle: atan2(2 * q, p - r) / 2 }
}

/** One odometry step: a chord along the average heading. */
export const moveBy = ({ x, y, psi }, ds, dpsi) => ({ x: x + ds * cos(psi + dpsi / 2), y: y + ds * sin(psi + dpsi / 2), psi: psi + dpsi })

/**
 * Paths of a car whose heading comes from a gyro. The true yaw rate is rate(t).
 * bias in rad/s, noise in rad/√s. Returns runs poses at every step for each run.
 */
export function driftRuns({ v, rate, bias, noise, time, runs, dt = 0.1, seed = 1 }) {
  const { normal } = randomSource(seed)
  return Array.from({ length: runs }, () => {
    let pose = { x: 0, y: 0, psi: 0 }
    const path = [pose]
    for (let i = 0; i < Math.round(time / dt); i++) {
      pose = moveBy(pose, v * dt, (rate((i + 0.5) * dt) + bias) * dt + noise * sqrt(dt) * normal())
      path.push(pose)
    }
    return path
  })
}

// --- Kalman filter ---

/** Correction with the innovation nu. Returns the new state, covariance, gain and innovation covariance. */
export function correct(x, P, nu, H, R) {
  const PHt = multiply(P, transpose(H))
  const S = add(multiply(H, PHt), R)
  const K = transpose(solve(S, transpose(PHt)))
  const A = add(identity(x.length), multiply(K, H), -1)
  // Joseph form: symmetric and positive for every gain
  return { x: add([x], [times(K, nu)])[0], P: add(multiply(multiply(A, P), transpose(A)), multiply(multiply(K, R), transpose(K))), K, S }
}

/** Motion of the bicycle model over one step, with the Jacobians for the state [x, y, psi] and the input [v, delta]. */
export function carStep([x, y, psi], [v, delta], L, dt) {
  const turn = (v / L) * Math.tan(delta)
  const [c, s] = [cos(psi), sin(psi)]
  return {
    x: [x + v * c * dt, y + v * s * dt, psi + turn * dt],
    F: [[1, 0, -v * s * dt], [0, 1, v * c * dt], [0, 0, 1]],
    G: [[c * dt, 0], [s * dt, 0], [(Math.tan(delta) / L) * dt, (v / (L * cos(delta) ** 2)) * dt]]
  }
}

/** Range and bearing to a landmark, with the Jacobian for [x, y, psi]. */
export function sightLandmark([x, y, psi], [mx, my]) {
  const [dx, dy] = [mx - x, my - y]
  const q = dx * dx + dy * dy
  const r = sqrt(q)
  return { z: [r, wrap(atan2(dy, dx) - psi)], H: [[-dx / r, -dy / r, 0], [dy / q, -dx / q, -1]] }
}

/**
 * A car with noisy speed and steering that sees landmarks now and then.
 * Returns the true path, the path from the inputs alone and the filter with its covariance at every step.
 * input(t) gives the commands [v, delta]. visible(t) gives the landmarks that are seen at this time.
 */
export function ekfRun({ L, start, input, noise, sensor, visible, time, dt = 0.05, every = 10, seed = 3 }) {
  const { normal } = randomSource(seed)
  const Q = diagonal([noise[0] ** 2, noise[1] ** 2])
  const R = diagonal([sensor[0] ** 2, sensor[1] ** 2])
  let [truth, blind, x, P] = [start, start, start, diagonal([1e-6, 1e-6, 1e-6])]
  const out = [{ t: 0, truth, blind, x, P, seen: [] }]
  for (let i = 1; i <= Math.round(time / dt); i++) {
    const u = input((i - 1) * dt)
    truth = carStep(truth, [u[0] + noise[0] * normal(), u[1] + noise[1] * normal()], L, dt).x
    blind = carStep(blind, u, L, dt).x
    const step = carStep(x, u, L, dt)
    x = step.x
    P = add(multiply(multiply(step.F, P), transpose(step.F)), multiply(multiply(step.G, Q), transpose(step.G)))
    const before = { x, P }
    // The noise is drawn for every sight, so that the truth does not depend on what is visible
    const errors = [0, 1, 2, 3].map(() => [sensor[0] * normal(), sensor[1] * normal()])
    const seen = i % every ? [] : visible(i * dt)
    seen.forEach((mark, k) => {
      const { z } = sightLandmark(truth, mark)
      const expected = sightLandmark(x, mark)
      const nu = [z[0] + errors[k][0] - expected.z[0], wrap(z[1] + errors[k][1] - expected.z[1])]
      ;({ x, P } = correct(x, P, nu, expected.H, R))
    })
    out.push({ t: i * dt, truth, blind, x, P, seen, before })
  }
  return out
}

/**
 * Heading and gyro bias of a car. heading: standard deviation of a heading measurement once per second from the time from on.
 * rest: seconds at the start during which the car is known to stand still.
 */
export function biasRun({ bias, noise = 0.004, heading = 0.03, from = Infinity, rest = 0, time = 40, dt = 0.1, seed = 5 }) {
  const { normal } = randomSource(seed)
  let [x, P, truth] = [[0, 0], [[1e-4, 0], [0, 0.03 ** 2]], 0]
  const F = [[1, -dt], [0, 1]]
  const Q = diagonal([noise ** 2 * dt, 1e-10])
  const out = [{ t: 0, truth, x, P }]
  for (let i = 1; i <= Math.round(time / dt); i++) {
    const t = i * dt
    const still = t <= rest + 1e-9
    const rate = still ? 0 : 0.4 * sin(0.3 * (t - rest))
    const gyro = rate + bias + (noise / sqrt(dt)) * normal()
    truth += rate * dt
    if (still) {
      // The gyro reads the bias itself, and the heading does not change
      ;({ x, P } = correct(x, P, [gyro - x[1]], [[0, 1]], [[noise ** 2 / dt]]))
    } else {
      x = [x[0] + (gyro - x[1]) * dt, x[1]]
      P = add(multiply(multiply(F, P), transpose(F)), Q)
    }
    const error = heading * normal()
    if (!still && t >= from - 1e-9 && i % Math.round(1 / dt) === 0) (({ x, P } = correct(x, P, [truth + error - x[0]], [[1, 0]], [[heading ** 2]])))
    out.push({ t, truth, x, P })
  }
  return out
}

// --- Least squares ---

/** Line y = m x + c through points [x, y] with weights. robust: Huber threshold, or Infinity for plain least squares. */
export function fitLine(points, robust = Infinity) {
  let [m, c] = [0, 0]
  let weights = points.map(() => 1)
  for (let round = 0; round < (robust === Infinity ? 1 : 60); round++) {
    let [sw, sx, sy, sxx, sxy] = [0, 0, 0, 0, 0]
    points.forEach(([x, y], i) => { const w = weights[i]; sw += w; sx += w * x; sy += w * y; sxx += w * x * x; sxy += w * x * y })
    m = (sw * sxy - sx * sy) / (sw * sxx - sx * sx)
    c = (sy - m * sx) / sw
    weights = points.map(([x, y]) => Math.min(1, robust / Math.max(1e-12, Math.abs(y - m * x - c))))
  }
  return { m, c, weights }
}

/** Gauss–Newton steps for a position from measured distances to known points. */
export function locate(beacons, distances, guess, steps = 8) {
  const path = [guess]
  for (let k = 0; k < steps; k++) {
    const [x, y] = path.at(-1)
    const J = beacons.map(([bx, by]) => { const r = Math.max(1e-6, hypot(x - bx, y - by)); return [(x - bx) / r, (y - by) / r] })
    const r = beacons.map(([bx, by], i) => hypot(x - bx, y - by) - distances[i])
    const H = multiply(transpose(J), J)
    if (Math.abs(H[0][0] * H[1][1] - H[0][1] ** 2) < 1e-9) break
    const [[dx], [dy]] = solve(H, times(transpose(J), r).map((v) => [-v]))
    path.push([x + dx, y + dy])
    if (hypot(dx, dy) < 1e-7) break
  }
  return path
}
