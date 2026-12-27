// Lidar in rooms made of walls, scan matching, grid maps, particle filter and loop closure. Derivations: docs/slam/.
// Poses are { x, y, psi } in meters, walls are [x0, y0, x1, y1].
import { ellipse, randomSource, wrap } from './estimation.js'
import { solve } from './matrix.js'
import { optimizePoses } from './slam.js'

const { PI, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math

/** Walls around a rectangle */
export const box = (x0, y0, x1, y1) => [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]

/** Distance to the first wall in the direction a, and its normal direction. */
export function rayCast(walls, x, y, a) {
  const [c, s] = [cos(a), sin(a)]
  let best = { r: Infinity, normal: 0 }
  for (const [x0, y0, x1, y1] of walls) {
    const [ex, ey] = [x1 - x0, y1 - y0]
    const det = c * ey - s * ex
    if (Math.abs(det) < 1e-12) continue
    const r = ((x0 - x) * ey - (y0 - y) * ex) / det
    const u = ((x0 - x) * s - (y0 - y) * c) / det
    if (r > 0 && u >= 0 && u <= 1 && r < best.r) best = { r, normal: atan2(ex, -ey) }
  }
  return best
}

/** Scan as [{ r, a, x, y, hit }] in the frame of the car. Rays without a wall within range have hit = false. */
export function lidar(walls, pose, { rays = 72, range = 8, noise = 0, random } = {}) {
  return Array.from({ length: rays }, (_, i) => {
    const a = (2 * PI * i) / rays
    const wall = rayCast(walls, pose.x, pose.y, pose.psi + a)
    const hit = wall.r <= range
    const r = hit ? wall.r + (noise ? noise * random.normal() : 0) : range
    return { r, a, x: r * cos(a), y: r * sin(a), hit, normal: wall.normal - pose.psi }
  })
}

export const place = ({ x, y, psi }, p) => ({ x: x + p.x * cos(psi) - p.y * sin(psi), y: y + p.x * sin(psi) + p.y * cos(psi) })

/** Rotation and translation that bring the points p onto q with the smallest sum of squares. */
export function align(p, q) {
  const mean = (list, k) => list.reduce((s, v) => s + v[k], 0) / list.length
  const [px, py, qx, qy] = [mean(p, 'x'), mean(p, 'y'), mean(q, 'x'), mean(q, 'y')]
  let [c, s] = [0, 0]
  p.forEach((a, i) => {
    const [ax, ay, bx, by] = [a.x - px, a.y - py, q[i].x - qx, q[i].y - qy]
    c += ax * bx + ay * by
    s += ax * by - ay * bx
  })
  const psi = atan2(s, c)
  return { x: qx - cos(psi) * px + sin(psi) * py, y: qy - sin(psi) * px - cos(psi) * py, psi }
}

/** Point-to-point ICP. Returns the pose, the pairs and the mean squared distance before every step. */
export function icpSteps(target, source, guess, steps = 40) {
  const out = []
  let pose = guess
  for (let k = 0; k <= steps; k++) {
    const moved = source.map((p) => place(pose, p))
    const pairs = moved.map((p) => target.reduce((best, q) => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; return d < best.d ? { q, d } : best }, { d: Infinity }))
    out.push({ pose, moved, pairs: pairs.map(({ q }) => q), error: pairs.reduce((s, { d }) => s + d, 0) / pairs.length })
    if (k > 0 && out[k - 1].error - out[k].error < 1e-9) break
    pose = align(source, pairs.map(({ q }) => q))
  }
  return out
}

/**
 * How well a scan fixes the position, from the walls it sees. sigma is the noise of one point across the wall.
 * A weak prior of 10 m keeps the matrix invertible. Returns the half axes and the direction for one standard deviation.
 */
export function scanEllipse(scan, sigma) {
  const I = [[1e-2, 0, 0], [0, 1e-2, 0], [0, 0, 1e-2]]
  for (const p of scan) {
    if (!p.hit) continue
    const J = [cos(p.normal), sin(p.normal), p.x * sin(p.normal) - p.y * cos(p.normal)]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i][j] += (J[i] * J[j]) / sigma ** 2
  }
  return ellipse(solve(I, [[1, 0], [0, 1], [0, 0]]).slice(0, 2))
}

// --- Occupancy grid ---

export const logOdds = (p) => Math.log(p / (1 - p))
export const probability = (l) => 1 / (1 + Math.exp(-l))

/** Adds a scan to a grid of log-odds. grid: { cols, rows, size, cells }. */
export function addScan(grid, pose, scan, { hit = 0.7, miss = 0.4, limit = 5 } = {}) {
  const { cols, rows, size, cells } = grid
  const at = (x, y) => { const [c, r] = [floor(x / size), floor(y / size)]; return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c }
  const change = (i, l) => { if (i >= 0) cells[i] = max(-limit, min(limit, cells[i] + l)) }
  // Every cell changes only once for each scan. A hit counts more than a beam that passes.
  const [free, full] = [new Set(), new Set()]
  for (const p of scan) {
    const a = pose.psi + p.a
    const end = p.hit ? at(pose.x + p.r * cos(a), pose.y + p.r * sin(a)) : -1
    for (let r = 0; r < p.r; r += size / 3) { const i = at(pose.x + r * cos(a), pose.y + r * sin(a)); if (i !== end) free.add(i) }
    if (end >= 0) full.add(end)
  }
  for (const i of free) if (!full.has(i)) change(i, logOdds(miss))
  for (const i of full) change(i, logOdds(hit))
}

// --- Particle filter ---

/** Distance to the nearest wall from a table with 5 cm cells. */
export function wallDistance(walls, w, h) {
  const size = 0.05
  const [nx, ny] = [Math.round(w / size), Math.round(h / size)]
  const table = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = [(i + 0.5) * size, (j + 0.5) * size]
      let best = Infinity
      for (const [x0, y0, x1, y1] of walls) {
        const [ex, ey] = [x1 - x0, y1 - y0]
        const u = max(0, min(1, ((x - x0) * ex + (y - y0) * ey) / (ex * ex + ey * ey)))
        best = min(best, (x0 + u * ex - x) ** 2 + (y0 + u * ey - y) ** 2)
      }
      table[j * nx + i] = sqrt(best)
    }
  }
  return (x, y) => { const [i, j] = [floor(x / size), floor(y / size)]; return i < 0 || j < 0 || i >= nx || j >= ny ? 1 : table[j * nx + i] }
}

/**
 * Particle filter in a known map. moves: [{ ds, dpsi }] as measured, scans: one scan after every move.
 * free(x, y) tells where a car can be. start: rough first pose, or null if it is unknown. Returns the particles after every step, with their weights before resampling.
 */
export function particleFilter({ walls, size: [w, h], free, moves, scans, count, start = null, sigma = 0.15, beams = 18, seed = 2 }) {
  const random = randomSource(seed)
  const distance = wallDistance(walls, w, h)
  const draw = (around) => {
    const out = []
    while (out.length < count) {
      const p = around
        ? { x: around.x + 0.2 * random.normal(), y: around.y + 0.2 * random.normal(), psi: around.psi + 0.2 * random.normal() }
        : { x: w * random.uniform(), y: h * random.uniform(), psi: 2 * PI * random.uniform() }
      if (free(p.x, p.y)) out.push({ ...p, w: 1 / count })
    }
    return out
  }
  let particles = draw(start)
  const out = [{ particles, effective: count, resampled: false }]
  moves.forEach(({ ds, dpsi }, k) => {
    const scan = scans[k].filter((_, i) => i % Math.round(scans[k].length / beams) === 0)
    let sum = 0
    particles = particles.map((p) => {
      const [d, turn] = [ds + (0.02 + 0.08 * Math.abs(ds)) * random.normal(), dpsi + (0.02 + 0.1 * Math.abs(dpsi)) * random.normal()]
      const psi = wrap(p.psi + turn)
      const q = { x: p.x + d * cos(p.psi + turn / 2), y: p.y + d * sin(p.psi + turn / 2), psi, w: 0 }
      if (!free(q.x, q.y)) return q
      let log = 0
      for (const beam of scan) {
        if (!beam.hit) continue
        const e = distance(q.x + beam.r * cos(psi + beam.a), q.y + beam.r * sin(psi + beam.a))
        // A few beams may hit something that is not in the map
        log += Math.log(0.05 + 0.95 * Math.exp((-e * e) / (2 * sigma * sigma)))
      }
      // Neighboring beams share the same errors, so the scan counts less than its number of beams
      q.w = p.w * Math.exp(0.5 * log)
      sum += q.w
      return q
    })
    // If every particle has hit a wall, start again from everywhere
    if (sum > 0) particles.forEach((p) => { p.w /= sum })
    else particles = draw()
    const effective = 1 / particles.reduce((s, p) => s + p.w * p.w, 0)
    const resampled = effective < count / 2
    out.push({ particles, effective, resampled })
    if (resampled) particles = resample(particles, random.uniform())
  })
  return out
}

/** Draws as many particles as before, each about as often as its weight says, with evenly spaced marks. */
export function resample(particles, u) {
  const n = particles.length
  const out = []
  let [i, sum] = [0, particles[0].w]
  for (let k = 0; k < n; k++) {
    const mark = (k + u) / n
    while (sum < mark && i < n - 1) sum += particles[++i].w
    out.push({ ...particles[i], w: 1 / n })
  }
  return out
}

// --- Loop closure ---

/** Building with a corridor around a block, a drive through it, and the scans on the way. */
export function loopWorld() {
  const walls = [...box(0, 0, 12, 8), ...box(2, 2, 10, 6), [5, 0, 5, 0.4], [5.8, 0.4, 5.8, 0], [5, 0.4, 5.8, 0.4], [10, 4.6, 10.3, 4.6], [10.3, 4.6, 10.3, 5.4], [10.3, 5.4, 10, 5.4]]
  const poses = []
  const corners = [[1, 1, 0], [11, 1, PI / 2], [11, 7, PI], [1, 7, -PI / 2]]
  corners.forEach(([x, y, psi], k) => {
    const length = k % 2 ? 6 : 10
    for (let d = 1; d <= length - 1 + 1e-9; d += 0.8) poses.push({ x: x + d * cos(psi), y: y + d * sin(psi), psi })
    const [cx, cy] = [x + (length - 1) * cos(psi) - sin(psi), y + (length - 1) * sin(psi) + cos(psi)]
    const turn = psi - PI / 2 + PI / 4
    poses.push({ x: cx + cos(turn), y: cy + sin(turn), psi: psi + PI / 4 })
  })
  poses.push({ ...poses[0], x: poses[0].x + 0.1 })
  return { walls, poses, scans: poses.map((p) => lidar(walls, p, { rays: 60, range: 4 })) }
}

const seen = (a, b) => ({ x: (b.x - a.x) * cos(a.psi) + (b.y - a.y) * sin(a.psi), y: -(b.x - a.x) * sin(a.psi) + (b.y - a.y) * cos(a.psi), a: wrap(b.psi - a.psi) })

/** Odometry for a list of true poses: [{ i, j, z, sigma }]. bias turns every step by the same angle. */
export function odometryEdges(poses, bias, { xy = 0.02, angle = 0.01, seed = 4 } = {}) {
  const { normal } = randomSource(seed)
  return poses.slice(1).map((p, i) => {
    const z = seen(poses[i], p)
    return { i, j: i + 1, z: { x: z.x + xy * normal(), y: z.y + xy * normal(), a: z.a + bias + angle * normal() }, sigma: [0.03, 0.03, 0.02] }
  })
}

/** Strings the measured steps together. */
export function chain(first, edges) {
  const out = [first]
  for (const { z } of edges) { const p = out.at(-1); out.push({ ...place(p, z), psi: wrap(p.psi + z.a) }) }
  return out
}

/** Weight of an edge with the squared error s for a robust kernel with the threshold c. */
export const KERNELS = {
  none: () => 1,
  huber: (s, c = 2) => min(1, c / sqrt(max(s, 1e-12))),
  cauchy: (s, c = 2) => 1 / (1 + s / (c * c))
}

/** Pose graph with robust weights for the loop closures, by repeated weighting. */
export function optimizeGraph(poses, edges, kernel = 'none', rounds = 60) {
  let current = poses.map(({ x, y, psi }) => ({ x, y, a: psi }))
  let weights = edges.map(() => 1)
  const weigh = () => edges.map(({ i, j, z, sigma, loop }) => {
    if (!loop) return 1
    const d = seen({ ...current[i], psi: current[i].a }, { ...current[j], psi: current[j].a })
    return KERNELS[kernel](((d.x - z.x) / sigma[0]) ** 2 + ((d.y - z.y) / sigma[1]) ** 2 + (wrap(d.a - z.a) / sigma[2]) ** 2)
  })
  for (let k = 0; k < (kernel === 'none' ? 1 : rounds); k++) {
    weights = weigh()
    const weighted = edges.map((e, i) => ({ ...e, sigma: e.sigma.map((v) => v / sqrt(weights[i])) }))
    const next = optimizePoses(current, weighted, kernel === 'none' ? 20 : 2)
    const change = max(...next.map((p, i) => hypot(p.x - current[i].x, p.y - current[i].y)))
    current = next
    if (change < 1e-6) break
  }
  return { poses: current.map(({ x, y, a }) => ({ x, y, psi: a })), weights: weigh() }
}
