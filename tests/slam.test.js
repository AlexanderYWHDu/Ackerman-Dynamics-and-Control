import test from 'node:test'
import assert from 'node:assert/strict'
import { between, castScan, compose, icp, matchScans, optimizePoses, surface } from '../docs/.vitepress/sim/slam.js'
import { createMapper } from '../docs/.vitepress/sim/mapper.js'
import { hybridAstar } from '../docs/.vitepress/sim/hybridAstar.js'

const close = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)
const samePose = (a, b, xy, angle) => {
  close(a.x, b.x, xy)
  close(a.y, b.y, xy)
  close(Math.atan2(Math.sin(a.a - b.a), Math.cos(a.a - b.a)), 0, angle)
}

// Two rows of blocks in a room, like the title on the home page
const inBox = (x, y, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1
const blocks = [0, 1, 2, 3, 4, 5].flatMap((i) => [
  [170 + 150 * i, 110, 230 + 150 * i + 12 * (i % 3), 245], [180 + 150 * i, 355, 250 + 150 * i + 9 * (i % 2), 490]
])
const hit = (x, y) => x < 28 || y < 28 || x > 1172 || y > 572 || blocks.some((b) => inBox(x, y, b))

test('between inverts compose', () => {
  const [p, q] = [{ x: 3, y: -2, a: 2.9 }, { x: 1, y: 4, a: 0.8 }]
  samePose(between(p, compose(p, q)), q, 1e-9, 1e-9)
})

test('a scan measures the distance to the walls', () => {
  const scan = castScan((x) => x > 100, { x: 0, y: 0, a: 0 }, { rays: 4, range: 300 })
  close(scan.points[0], 100, 1)
  close(scan.points[1], 0, 1e-6)
  assert.deepEqual([...scan.hits], [1, 0, 0, 0])
  close(Math.hypot(scan.points[4], scan.points[5]), 300, 1e-3)
})

test('scan matching recovers the relative pose from a poor guess', () => {
  const [a, b] = [{ x: 140, y: 300, a: 0 }, { x: 150, y: 292, a: 0.25 }]
  const z = between(a, b)
  const guess = { x: z.x + 35, y: z.y - 45, a: z.a + 0.08 }
  const scans = [castScan(hit, a), castScan(hit, b)]
  samePose(matchScans(...scans, guess), z, 1.5, 0.004)
  // Here one start alone ends in a wrong fit
  const far = { x: z.x + 70, y: z.y - 70, a: z.a - 0.12 }
  const single = icp(surface(scans[0]), surface(scans[1]), far).pose
  assert.ok(Math.hypot(single.x - z.x, single.y - z.y) > 10, 'the single start should fail')
  samePose(matchScans(...scans, far), z, 1.5, 0.004)
})

test('pose graph optimization weighs edges by their standard deviations', () => {
  const at = (x) => ({ x, y: 0, a: 0 })
  const edges = [{ i: 0, j: 1, z: at(10), sigma: [1, 1, 1] }, { i: 0, j: 1, z: at(20), sigma: [2, 1, 1] }]
  // Weights 1 and 1/4: (10 + 20 / 4) / (1 + 1 / 4) = 12
  samePose(optimizePoses([at(0), at(0)], edges)[1], at(12), 1e-9, 1e-9)
})

test('pose graph optimization spreads the loop error and keeps the first pose', () => {
  // A square loop where every step turns a little too far
  const step = { x: 10, y: 0, a: Math.PI / 20 }
  const measured = { ...step, a: step.a + 0.01 }
  const truth = [{ x: 5, y: 5, a: 1 }]
  const poses = [truth[0]]
  const edges = []
  for (let i = 0; i < 40; i++) {
    truth.push(compose(truth[i], step))
    poses.push(compose(poses[i], measured))
    edges.push({ i, j: i + 1, z: measured, sigma: [0.5, 0.5, 0.01] })
  }
  const error = (list) => Math.max(...list.map((p, i) => Math.hypot(p.x - truth[i].x, p.y - truth[i].y)))
  edges.push({ i: 0, j: 40, z: between(truth[0], truth[40]), sigma: [0.1, 0.1, 0.001] })
  const result = optimizePoses(poses, edges)
  assert.deepEqual(result[0], poses[0])
  assert.ok(error(poses) > 10 && error(result) < 1, `${error(poses)} -> ${error(result)}`)
  // Consistent measurements change nothing
  const again = optimizePoses(truth, truth.slice(1).map((p, i) => ({ i, j: i + 1, z: step, sigma: [1, 1, 0.01] })))
  again.forEach((p, i) => samePose(p, truth[i], 1e-6, 1e-6))
})

test('a mapping run drifts, then both loop closures straighten the map', () => {
  // Out along the middle, around the upper row, along the middle again, around the lower row
  const loop = (s) => {
    const [w, h] = [960, 240]
    const total = 2 * (w + h)
    const u = ((s % total) + total) % total
    const sign = s % (2 * total) < total ? -1 : 1
    if (u < w) return { x: 120 + u, y: 300, a: 0 }
    if (u < w + h) return { x: 120 + w, y: 300 + sign * (u - w), a: (sign * Math.PI) / 2 }
    if (u < 2 * w + h) return { x: 120 + w - (u - w - h), y: 300 + sign * h, a: Math.PI }
    return { x: 120, y: 300 + sign * (h - (u - 2 * w - h)), a: (-sign * Math.PI) / 2 }
  }
  const mapper = createMapper({ hit, truth: loop, total: 4 * (960 + 240) })
  const error = () => Math.max(...mapper.keys.map((k) => Math.hypot(k.x - k.truth.x, k.y - k.truth.y)))
  let worst = 0
  const phases = new Set()
  for (let i = 0; i < 8000 && mapper.phase !== 'done'; i++) {
    const { phase, revision } = mapper
    mapper.advance(1 / 60)
    phases.add(mapper.phase)
    assert.equal(mapper.revision > revision, phase === 'closing', 'revision tells the painter that the map moved')
    if (mapper.phase === 'mapping') worst = Math.max(worst, error())
  }
  assert.deepEqual([...phases], ['mapping', 'closing', 'done'])
  assert.ok(worst > 25, `drift ${worst}`)
  assert.ok(error() < 6, `left after closing ${error()}`)
  for (const k of mapper.keys) close(Math.atan2(Math.sin(k.a - k.truth.a), Math.cos(k.a - k.truth.a)), 0, 0.02)

  // One more round in the finished map: the car keeps driving, follows the true route and does not jump
  const total = 4 * (960 + 240)
  let s = total - (mapper.keys.at(-1).truth.y - 300)
  let travelled = 0
  for (let i = 0; i < 60 * 20; i++) {
    const before = mapper.pose
    mapper.advance(1 / 60)
    s += 230 / 60
    const step = Math.hypot(mapper.pose.x - before.x, mapper.pose.y - before.y)
    travelled += step
    assert.ok(step < 8, `jump of ${step}`)
    const real = loop(s)
    assert.ok(Math.hypot(mapper.pose.x - real.x, mapper.pose.y - real.y) < 9, `lost at ${s}`)
  }
  assert.ok(travelled > 4000)
})

test('Hybrid A* finds a drivable path around the obstacles', () => {
  const walls = [[6, 0, 7, 6], [11, 3, 12, 9]]
  const blocked = (x, y) => x < 0.3 || y < 0.3 || x > 17.7 || y > 8.7 || walls.some((b) => inBox(x, y, b))
  const start = { x: 1.5, y: 1.5, a: 0 }
  const goal = { x: 16, y: 7 }
  const { expanded, path } = hybridAstar({ blocked, start, goal, maxCurvature: 0.7 })
  assert.ok(expanded.length > path.length)
  assert.ok(Math.hypot(path.at(-1).x - goal.x, path.at(-1).y - goal.y) < 1)
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]]
    const length = Math.hypot(q.x - p.x, q.y - p.y)
    assert.ok(!blocked(q.x, q.y) && length < 0.3)
    assert.ok(Math.abs(Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a))) < 0.75 * length)
  }
})

test('Hybrid A* does not jump over a thin wall', () => {
  // Thinner than one arc, so the ends of the arc can lie on both sides of it
  const blocked = (x, y) => x < 0 || y < 0 || x > 10 || y > 5 || (x > 5 && x < 5.3)
  assert.deepEqual(hybridAstar({ blocked, start: { x: 1, y: 2, a: 0 }, goal: { x: 9, y: 2 }, maxCurvature: 0.7 }).path, [])
})

test('Hybrid A* gives up when the goal is closed off', () => {
  const blocked = (x, y) => x < 0 || y < 0 || x > 10 || y > 5 || (x > 5 && x < 6)
  assert.deepEqual(hybridAstar({ blocked, start: { x: 1, y: 2, a: 0 }, goal: { x: 9, y: 2 }, maxCurvature: 0.7 }).path, [])
})
