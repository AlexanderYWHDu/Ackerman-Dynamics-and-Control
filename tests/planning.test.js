import test from 'node:test'
import assert from 'node:assert/strict'
import { MAPS } from '../docs/.vitepress/demos/maps.js'
import { drive, dubins, dubinsCandidates, pathLength, reedsShepp } from '../docs/.vitepress/sim/paths.js'
import { circles, derivative, offsetPoint, quintic, speedProfile, sweptRadii } from '../docs/.vitepress/sim/planning.js'
import { BODY, MAP, distanceField, gridSearch, hybridSearch, isFree } from '../docs/.vitepress/sim/search.js'
import { pathFromCurvature } from '../docs/.vitepress/sim/control.js'

const { PI } = Math
const { rho } = BODY
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`)
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

let seed = 1
const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
const randomPose = () => ({ x: 4 * random(), y: 4 * random(), psi: 2 * PI * random() - PI })
const arrives = (from, to, segments) => {
  const end = segments.reduce((p, s) => drive(p, s.turn, s.length, rho), from)
  close(end.x, to.x, 1e-6)
  close(end.y, to.y, 1e-6)
  close(angle(end.psi - to.psi), 0, 1e-6)
}

test('every Dubins and Reeds–Shepp path ends at the goal', () => {
  for (let i = 0; i < 1000; i++) {
    const [a, b, c] = [randomPose(), randomPose(), randomPose()]
    for (const candidate of dubinsCandidates(a, b, rho)) arrives(a, b, candidate.segments)
    const path = reedsShepp(a, b, rho)
    arrives(a, b, path.segments)
    close(pathLength(path.segments), path.length)
    assert.ok(path.length <= dubins(a, b, rho).length + 1e-9)
    // A shortest path is as long backward, and a detour cannot be shorter
    close(path.length, reedsShepp(b, a, rho).length, 1e-6)
    assert.ok(path.length <= reedsShepp(a, c, rho).length + reedsShepp(c, b, rho).length + 1e-6)
    assert.ok(dubins(a, b, rho).length <= dubins(a, c, rho).length + dubins(c, b, rho).length + 1e-6)
  }
})

test('no path is needed when start and goal are the same', () => {
  for (let k = 0; k < 72; k++) {
    const p = { x: 1.3, y: 0.7, psi: (k * PI) / 36 }
    close(dubins(p, p, rho).length, 0)
    close(reedsShepp(p, p, rho).length, 0)
  }
})

test('path lengths in the notes', () => {
  const rho = 0.52 // rounded, as in the demo
  const origin = { x: 0, y: 0, psi: 0 }
  const lengths = Object.fromEntries(dubinsCandidates(origin, { x: 2, y: 1, psi: PI / 2 }, rho).map((c) => [c.name, c.length]))
  close(lengths.LSL, 2.37, 0.005)
  close(lengths.LSR, 5.43, 0.005)
  const side = { x: 0, y: 0.6, psi: 0 }
  close(dubins(origin, side, rho).length, 3.87, 0.005)
  close(reedsShepp(origin, side, rho).length, 1.46, 0.005)
  const back = { x: 0, y: 0, psi: PI }
  assert.equal(dubins(origin, back, rho).name, 'LRL')
  close(dubins(origin, back, rho).length, (7 / 3) * PI * rho)
  close(reedsShepp(origin, back, rho).length, PI * rho)
})

test('grid search: both find the shortest way, and the estimate saves work', () => {
  const [start, goal] = [5 * MAP.cols + 4, 5 * MAP.cols + 20]
  const visited = {}
  for (const [name, { blocked }] of Object.entries(MAPS)) {
    const map = { blocked: blocked.map((b, i) => b && i !== start && i !== goal), start, goal }
    const [guided, plain] = [gridSearch(map), gridSearch({ ...map, guided: false })]
    close(guided.length, plain.length)
    assert.ok(guided.order.length < plain.order.length)
    visited[name] = [guided.order.length, plain.order.length]
  }
  assert.deepEqual([visited.empty, visited.wall], [[17, 299], [111, 310]])
  const closed = MAPS.empty.blocked.map((_, i) => i % MAP.cols === 10)
  assert.deepEqual(gridSearch({ blocked: closed, start, goal }).path, [])
})

test('Hybrid A* finds free, connected paths with the numbers in the notes', () => {
  const count = (map, options) => {
    const { path, expanded } = hybridSearch({ ...MAPS[map], ...options })
    const distance = distanceField(MAPS[map].blocked)
    const { start, goal } = MAPS[map]
    close(Math.hypot(path[0].x - start.x, path[0].y - start.y), 0)
    close(Math.hypot(path.at(-1).x - goal.x, path.at(-1).y - goal.y), 0, 1e-6)
    path.forEach((p, i) => {
      assert.ok(isFree(distance, p))
      if (!i) return
      const step = Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y)
      assert.ok(step < 0.07 && Math.abs(angle(p.psi - path[i - 1].psi)) <= step / rho + 0.002)
    })
    return expanded.length
  }
  const table = ['none', 'walls', 'turns', 'both'].map((heuristic) => ['wall', 'pocket', 'parking'].map((map) => count(map, { heuristic })))
  assert.deepEqual(table, [[6356, 5711, 6342], [793, 644, 1690], [1024, 1464, 857], [360, 310, 857]])
  assert.equal(count('empty'), 1)
  assert.ok(hybridSearch({ ...MAPS.wall, reverse: false }).path.every((p) => p.direction === 1))
  assert.deepEqual(hybridSearch({ ...MAPS.empty, start: { x: 0, y: 0, psi: 0 } }).path, [])
})

test('the circles cover the car', () => {
  for (const n of [1, 2, 3, 6]) {
    const { radius, centers } = circles(n, BODY)
    for (let i = 0; i < 300; i++) {
      const [x, y] = [BODY.length * random() - BODY.rear, BODY.width * (random() - 0.5)]
      assert.ok(centers.some((c) => Math.hypot(x - c, y) <= radius + 1e-12))
    }
  }
  close(circles(1, BODY).radius, 0.242, 5e-4)
  close(circles(3, BODY).radius, 0.139, 5e-4)
})

test('no point of a turning car leaves the strip between the two radii', () => {
  const { inner, outer } = sweptRadii(rho, BODY)
  close(inner, 0.4, 0.005)
  close(outer, 0.73, 0.005)
  for (let i = 0; i < 500; i++) {
    const r = Math.hypot(BODY.length * random() - BODY.rear, rho + BODY.width * (random() - 0.5))
    assert.ok(r >= inner - 1e-12 && r <= outer + 1e-12)
  }
})

test('quintic polynomial', () => {
  const T = 1.7
  const c = quintic([0.1, -0.3, 0.5], [0.6, 0.2, -0.4], T)
  ;[[0, 0, 0.1], [1, 0, -0.3], [2, 0, 0.5], [0, T, 0.6], [1, T, 0.2], [2, T, -0.4]].forEach(([k, t, v]) => close(derivative(c, k, t), v, 1e-9))
  const rest = quintic([0, 0, 0], [1, 0, 0], 1)
  ;[0, 0, 0, 10, -15, 6].forEach((v, i) => close(rest[i], v, 1e-9))
  const largest = (k) => Math.max(...Array.from({ length: 1001 }, (_, i) => Math.abs(derivative(rest, k, i / 1000))))
  close(largest(1), 1.875, 1e-4)
  close(largest(2), 5.7735, 1e-3)
})

test('Frenet coordinates: speed along the line and beside it', () => {
  const line = pathFromCurvature([[1, 1], [2, 1]], 0.01)
  // In the middle between two points of the line, where the chord has the direction of the tangent
  const [s, d, angleToLine, dt] = [2.005, 0.35, 0.3, 1e-4]
  const p = offsetPoint(line, s, d)
  const q = offsetPoint(line, s + (Math.cos(angleToLine) / (1 - d)) * dt, d + Math.sin(angleToLine) * dt)
  close((q.x - p.x) / dt, Math.cos(p.psi + angleToLine), 2e-3)
  close((q.y - p.y) / dt, Math.sin(p.psi + angleToLine), 2e-3)
})

test('speed profile keeps all limits and matches the notes', () => {
  // The track of ProfileDemo.vue
  const track = pathFromCurvature([[3, 0], [0.3, 1], [2.84, 1], [0.3, 0], [2, 0], [0.3, -0.6], [1.2, -0.6], [0.3, 0], [0.5, 0], [0.3, 0.6], [1.2, 0.6], [0.3, 0], [2.5, 0]], 0.02)
  const limits = { top: 5, side: 6, speedUp: 3, brake: 5 }
  const time = (change) => speedProfile(track, { ...limits, ...change }).time
  const { v } = speedProfile(track, limits)
  track.slice(1).forEach((p, i) => {
    const a = (v[i + 1] ** 2 - v[i] ** 2) / (2 * (p.s - track[i].s))
    assert.ok(a <= 3 + 1e-6 && a >= -5 - 1e-6)
    assert.ok(v[i + 1] <= 5 && v[i + 1] ** 2 * Math.abs(p.kappa) <= 6 + 1e-9)
  })
  close(time({}), 5.22, 0.005)
  close(time({}) - time({ side: 12 }), 0.96, 0.006)
  close(time({}) - time({ speedUp: 6 }), 0.49, 0.005)
  close(time({}) - time({ brake: 10 }), 0.05, 0.005)
  assert.ok(time({ share: true }) > time({}))
})
