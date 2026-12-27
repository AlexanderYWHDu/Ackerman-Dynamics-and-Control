import test from 'node:test'
import assert from 'node:assert/strict'
import { CORRIDOR, MOVES, ROOM, ROUTE, SIZE, isFloor } from '../docs/.vitepress/demos/rooms.js'
import { randomSource, wrap } from '../docs/.vitepress/sim/estimation.js'
import { addScan, align, chain, icpSteps, lidar, logOdds, loopWorld, odometryEdges, optimizeGraph, particleFilter, place, probability, resample, scanEllipse } from '../docs/.vitepress/sim/mapping.js'

const DEG = Math.PI / 180
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)

test('known pairs give the exact motion', () => {
  const pose = { x: 0.4, y: -1.2, psi: 2.1 }
  const points = [{ x: 0, y: 1 }, { x: 2, y: 0.5 }, { x: -1, y: -2 }]
  const found = align(points, points.map((p) => place(pose, p)))
  for (const key of ['x', 'y', 'psi']) close(found[key], pose[key])
})

const first = { x: 2.2, y: 1.8, psi: 0 }
const second = { x: 2.9, y: 2, psi: 0.25 }
const match = (walls, range, guess) => {
  const target = lidar(walls, first, { rays: 120, range }).filter((p) => p.hit).map((p) => place(first, p))
  const source = lidar(walls, second, { rays: 72, range }).filter((p) => p.hit)
  return { source, steps: icpSteps(target, source, guess) }
}

test('ICP finds the pose in a room, and the error never grows', () => {
  const { steps } = match(ROOM, 8, { x: 2.2, y: 1.3, psi: -0.35 })
  steps.slice(1).forEach((s, i) => assert.ok(s.error <= steps[i].error + 1e-12))
  const { pose } = steps.at(-1)
  assert.ok(Math.hypot(pose.x - second.x, pose.y - second.y) < 0.02)
  close(pose.psi, second.psi, DEG)
})

test('ICP cannot see the motion along a corridor', () => {
  const { source, steps } = match(CORRIDOR, 2.6, { x: 2.2, y: 1.7, psi: 0 })
  const { pose } = steps.at(-1)
  assert.ok(Math.abs(pose.x - second.x) > 0.5)
  close(pose.y, second.y, 0.05)
  close(pose.psi, second.psi, 2 * DEG)
  assert.ok(scanEllipse(source, 0.02).a > 1)
  assert.ok(scanEllipse(source, 0.02).b < 0.02)
})

test('log-odds add up as in the example', () => {
  const [hit, miss] = [logOdds(0.7), logOdds(0.4)]
  close(probability(3 * hit), 0.93, 0.005)
  close(probability(3 * hit + miss), 0.89, 0.005)
})

test('a scan marks the walls and clears the floor', () => {
  const grid = { cols: 60, rows: 40, size: 0.1, cells: new Float32Array(2400) }
  addScan(grid, ROUTE[0], lidar(ROOM, ROUTE[0], { rays: 360 }))
  const at = (x, y) => grid.cells[Math.floor(y / 0.1) * 60 + Math.floor(x / 0.1)]
  assert.ok(at(1.0, 1.6) < 0)
  assert.ok(at(1.7, 0.65) > 0) // top side of the crate
  assert.equal(at(1.7, 0.2), 0) // inside the crate
})

test('resampling follows the weights', () => {
  const counts = [0, 0, 0]
  resample([0.5, 0.3, 0.2].flatMap((w, id) => Array.from({ length: 10 }, () => ({ id, w: w / 10 }))), 0.5).forEach(({ id }) => counts[id]++)
  assert.deepEqual(counts, [15, 9, 6])
})

test('the particle filter finds the car', () => {
  const random = randomSource(9)
  const scans = ROUTE.slice(1).map((pose) => lidar(ROOM, pose, { rays: 72, noise: 0.02, random }))
  const found = (options) => {
    const { particles } = particleFilter({ walls: ROOM, size: SIZE, free: isFloor, moves: MOVES, scans, ...options }).at(-1)
    const [x, y] = ['x', 'y'].map((key) => particles.reduce((s, p) => s + p.w * p[key], 0))
    return Math.hypot(x - ROUTE.at(-1).x, y - ROUTE.at(-1).y) < 0.3
  }
  // The seed at the start of the demo
  assert.ok(!found({ count: 100, seed: 4 }) && found({ count: 1000, seed: 4 }) && found({ count: 3000, seed: 4 }))
  for (let seed = 1; seed <= 10; seed++) assert.ok(found({ count: 100, start: ROUTE[0], seed }))
})

test('loop closures and kernels change the map as in the notes', () => {
  const { poses } = loopWorld()
  const LOOP = { sigma: [0.03, 0.03, 0.02], loop: true }
  const right = { i: 0, j: poses.length - 1, z: { x: 0.1, y: 0, a: 0 }, ...LOOP }
  const wrong = { i: 5, j: 24, z: { x: 0, y: 0, a: 0 }, ...LOOP }
  const error = (bias, loops, kernel) => {
    const edges = odometryEdges(poses, bias * DEG)
    const start = chain(poses[0], edges)
    const result = loops.length ? optimizeGraph(start, [...edges, ...loops], kernel).poses : start
    return Math.sqrt(result.reduce((s, p, i) => s + (p.x - poses[i].x) ** 2 + (p.y - poses[i].y) ** 2, 0) / poses.length)
  }
  close(error(0.6, []), 1.11, 0.01)
  close(error(0.6, [right]), 0.18, 0.01)
  close(error(0.6, [right, wrong]), 4.77, 0.05)
  close(error(0.6, [right, wrong], 'huber'), 0.83, 0.02)
  close(error(0.6, [right, wrong], 'cauchy'), 0.18, 0.01)
  assert.ok(error(1.5, [right, wrong], 'cauchy') > 2)
})

test('a map can move as a whole without changing the measurements', () => {
  const { poses } = loopWorld()
  const motion = { x: 5, y: -2, psi: 30 * DEG }
  const moved = poses.map((p) => ({ ...place(motion, p), psi: wrap(p.psi + motion.psi) }))
  const [a, b] = [poses, moved].map((list) => odometryEdges(list, 0))
  a.forEach(({ z }, i) => { for (const key of ['x', 'y', 'a']) close(z[key], b[i].z[key], 1e-9) })
})
