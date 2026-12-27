import test from 'node:test'
import assert from 'node:assert/strict'
import { biasRun, carStep, correct, driftRuns, ekfRun, ellipse, fitLine, fuse, locate, sightLandmark } from '../docs/.vitepress/sim/estimation.js'

const DEG = Math.PI / 180
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)
const rms = (list) => Math.sqrt(list.reduce((s, v) => s + v * v, 0) / list.length)

test('two estimates combine to the values in the notes', () => {
  const { mean, variance, gain } = fuse([5, 0.3 ** 2], [5.4, 0.2 ** 2])
  close(gain, 0.692, 1e-3)
  close(mean, 5.277, 1e-3)
  close(Math.sqrt(variance), 0.166, 1e-3)
})

test('a covariance matrix gives the axes of its ellipse', () => {
  const { a, b, angle } = ellipse([[2.5, 1.5], [1.5, 2.5]])
  close(a, 2)
  close(b, 1)
  close(angle, 45 * DEG)
})

test('the one-dimensional filter settles at 12.5 cm', () => {
  let P = 0.15 ** 2
  const sigmas = []
  for (let k = 0; k < 20; k++) {
    P = fuse([0, P + 0.1 ** 2], [0, 0.2 ** 2]).variance
    sigmas.push(100 * Math.sqrt(P))
  }
  close(sigmas[0], 13.4, 0.05)
  close(sigmas.at(-1), 12.5, 0.05)
})

test('odometry drifts as the formulas say', () => {
  const [v, time] = [2, 10]
  const side = (options) => driftRuns({ v, rate: () => 0, bias: 0, noise: 0, time, runs: 1, ...options }).map((path) => path.at(-1).y)
  close(side({ bias: 0.5 * DEG })[0], 0.5 * v * 0.5 * DEG * time ** 2, 0.005)
  const noise = 0.3 * DEG
  close(rms(side({ noise, runs: 400 })), noise * v * Math.sqrt(time ** 3 / 3), 0.02)
})

test('the Jacobians agree with small changes', () => {
  const [x, u, mark, h] = [[1, 2, 0.4], [1.5, 0.2], [3, 2.5], 1e-6]
  const change = (list, k, d) => list.map((v, i) => (i === k ? v + d : v))
  const { F, G } = carStep(x, u, 0.3, 0.05)
  const { H } = sightLandmark(x, mark)
  const check = (matrix, f, list) => list.forEach((_, k) => {
    const [a, b] = [f(change(list, k, h)), f(change(list, k, -h))]
    matrix.forEach((row, i) => close(row[k], (a[i] - b[i]) / (2 * h), 1e-6))
  })
  check(F, (p) => carStep(p, u, 0.3, 0.05).x, x)
  check(G, (p) => carStep(x, p, 0.3, 0.05).x, u)
  check(H, (p) => sightLandmark(p, mark).z, x)
})

test('no other gain leaves less uncertainty than the Kalman gain', () => {
  const [P, H, R] = [[[0.5, 0.2], [0.2, 0.3]], [[1, 0.5]], [[0.1]]]
  const { P: best, K } = correct([0, 0], P, [1], H, R)
  const trace = (k) => {
    const A = [[1 - k[0] * H[0][0], -k[0] * H[0][1]], [-k[1] * H[0][0], 1 - k[1] * H[0][1]]]
    return [0, 1].reduce((s, i) => s + A[i].reduce((t, a, p) => t + A[i].reduce((q, b, m) => q + a * P[p][m] * b, 0), 0) + k[i] ** 2 * R[0][0], 0)
  }
  const [k0, k1] = K.map(([v]) => v)
  close(trace([k0, k1]), best[0][0] + best[1][1])
  for (const [a, b] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) assert.ok(trace([k0 + a, k1 + b]) > trace([k0, k1]))
})

test('more landmarks give a better pose, by the amounts in the notes', () => {
  const marks = [[3, 2.1], [0.6, 3.5], [5.4, 0.5]]
  const error = (count) => rms(Array.from({ length: 200 }, (_, seed) => {
    const { x, truth } = ekfRun({ L: 0.3, start: [3, 0.7, 0], input: () => [1, Math.atan(0.3 / 1.3)], noise: [0.5, 0.12], sensor: [0.05, 0.03], visible: () => marks.slice(0, count), time: 8, seed: seed + 1 }).at(-1)
    return Math.hypot(x[0] - truth[0], x[1] - truth[1])
  }))
  close(error(0), 0.69, 0.02)
  close(error(1), 0.38, 0.02)
  close(error(2), 0.06, 0.01)
  close(error(3), 0.04, 0.01)
})

test('with beacons in a row, the guess decides on which side the answer lies', () => {
  const beacons = [[0.6, 2], [3, 2.1], [5.4, 1.9]]
  const distances = beacons.map(([bx, by]) => Math.hypot(3.6 - bx, 1.6 - by))
  close(locate(beacons, distances, [1, 1]).at(-1)[1], 1.6, 1e-3)
  assert.ok(locate(beacons, distances, [1, 3]).at(-1)[1] > 2.3)
})

test('the gyro bias needs a heading measurement or a standstill', () => {
  const bias = DEG
  const sigma = (run) => Math.sqrt(run.at(-1).P[1][1]) / DEG
  const never = biasRun({ bias }).at(-1)
  close((never.x[0] - never.truth) / DEG, 40, 2)
  const measured = biasRun({ bias, from: 15 })
  close(measured.at(-1).x[1] / DEG, 1, 0.1)
  assert.ok(sigma(measured) < 0.06)
  close(sigma(biasRun({ bias, rest: 3 })), 0.13, 0.01)
})

test('line fits agree with the example, and a robust one resists an outlier', () => {
  const points = [[1, 1.1], [2, 1.9], [3, 3.2], [4, 3.8]]
  const { m, c } = fitLine(points)
  close(m, 0.94)
  close(c, 0.15)
  const residuals = points.map(([x, y]) => y - m * x - c)
  close(residuals.reduce((s, r) => s + r, 0), 0)
  close(residuals.reduce((s, r, i) => s + r * points[i][0], 0), 0)
  const bad = [...points, [5, 0]]
  assert.ok(Math.abs(fitLine(bad).m) < 0.1 && fitLine(bad, 0.3).m > 0.7)
})

test('Gauss–Newton finds the position from distances', () => {
  const beacons = [[0, 0], [5, 0], [2, 4]]
  const [x, y] = locate(beacons, beacons.map(([bx, by]) => Math.hypot(3.6 - bx, 1.6 - by)), [1, 3]).at(-1)
  close(x, 3.6, 1e-5)
  close(y, 1.6, 1e-5)
})
