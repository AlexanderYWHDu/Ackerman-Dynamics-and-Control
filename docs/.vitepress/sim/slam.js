// Small 2D SLAM toolbox for the home page and the loop closure demo. Poses are { x, y, a }. Derivations: docs/slam/slam.md.

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** Pose b, given in the frame of a, in the frame of a's parent. */
export function compose(a, b) {
  const [c, s] = [Math.cos(a.a), Math.sin(a.a)]
  return { x: a.x + c * b.x - s * b.y, y: a.y + s * b.x + c * b.y, a: wrap(a.a + b.a) }
}

/** Pose b seen from pose a. */
export function between(a, b) {
  const [c, s] = [Math.cos(a.a), Math.sin(a.a)]
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  return { x: c * dx + s * dy, y: -s * dx + c * dy, a: wrap(b.a - a.a) }
}

/** Lidar scan. points holds x, y pairs in the sensor frame, hits tells which rays met a wall within range. */
export function castScan(hit, pose, { rays = 300, range = 520, step = 1.5 } = {}) {
  const points = new Float32Array(2 * rays)
  const hits = new Uint8Array(rays)
  for (let i = 0; i < rays; i++) {
    const bearing = (2 * Math.PI * i) / rays
    const [ux, uy] = [Math.cos(pose.a + bearing), Math.sin(pose.a + bearing)]
    let r = 0
    while (r < range && !hits[i]) {
      r += step
      if (hit(pose.x + ux * r, pose.y + uy * r)) hits[i] = 1
    }
    if (hits[i]) r -= step / 2
    else r = range
    points[2 * i] = Math.cos(bearing) * r
    points[2 * i + 1] = Math.sin(bearing) * r
  }
  return { points, hits }
}

/** Wall points of a scan with their normals, estimated from the two neighboring rays. */
export function surface({ points, hits }) {
  const n = hits.length
  const out = []
  for (let i = 0; i < n; i++) {
    const [h, j] = [(i + n - 1) % n, (i + 1) % n]
    if (!hits[h] || !hits[i] || !hits[j]) continue
    const [x, y] = [points[2 * i], points[2 * i + 1]]
    const [dx, dy] = [points[2 * j] - points[2 * h], points[2 * j + 1] - points[2 * h + 1]]
    const length = Math.hypot(dx, dy)
    // A long gap is a jump between two walls, where the normal means nothing
    if (length === 0 || length > 0.12 * Math.hypot(x, y) + 4) continue
    out.push({ x, y, nx: -dy / length, ny: dx / length })
  }
  return out
}

/** Solves the symmetric 3x3 system A x = b. */
function solve3(A, b) {
  const [[a, d, e], [, f, g], [, , h]] = A
  const m = [f * h - g * g, e * g - d * h, d * g - e * f]
  const det = a * m[0] + d * m[1] + e * m[2]
  if (Math.abs(det) < 1e-9) return [0, 0, 0]
  const inv = [m, [m[1], a * h - e * e, d * e - a * g], [m[2], d * e - a * g, a * f - d * d]]
  return inv.map((row) => (row[0] * b[0] + row[1] * b[1] + row[2] * b[2]) / det)
}

/**
 * Point-to-line ICP between two surfaces. onStep(pose) is called after every iteration.
 * reach is the largest distance between paired points at the start. A good guess needs only a small one.
 */
export function icp(target, source, guess, { onStep = () => {}, iterations = 40, reach = 90 } = {}) {
  let pose = guess
  let cost = Infinity
  for (let k = 0; k < iterations; k++) {
    // Start with distant pairs allowed, then keep only close ones
    const gate = Math.max(8, reach * 0.85 ** k)
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    const b = [0, 0, 0]
    const [c, s] = [Math.cos(pose.a), Math.sin(pose.a)]
    let sum = 0
    for (const p of source) {
      const [rx, ry] = [c * p.x - s * p.y, s * p.x + c * p.y]
      const [x, y] = [rx + pose.x, ry + pose.y]
      const [nx, ny] = [c * p.nx - s * p.ny, s * p.nx + c * p.ny]
      let best = null
      let bestD = gate * gate
      for (const q of target) {
        const d = (q.x - x) ** 2 + (q.y - y) ** 2
        if (d < bestD && Math.abs(q.nx * nx + q.ny * ny) > 0.7) { bestD = d; best = q }
      }
      if (!best) { sum += 64; continue }
      const e = best.nx * (best.x - x) + best.ny * (best.y - y)
      const J = [best.nx, best.ny, best.ny * rx - best.nx * ry]
      for (let i = 0; i < 3; i++) {
        b[i] += J[i] * e
        for (let j = 0; j < 3; j++) A[i][j] += J[i] * J[j]
      }
      sum += Math.min(64, e * e)
    }
    const [dx, dy, da] = solve3(A, b)
    pose = { x: pose.x + dx, y: pose.y + dy, a: wrap(pose.a + da) }
    cost = sum
    onStep(pose)
    if (gate === 8 && Math.hypot(dx, dy) < 1e-3 && Math.abs(da) < 1e-5) break
  }
  return { pose, cost }
}

/** Pose of scan b seen from scan a. ICP starts from several places around the guess, and the best fit is refined. */
export function matchScans(a, b, guess) {
  const target = surface(a)
  const source = surface(b)
  const few = source.filter((_, i) => i % 3 === 0)
  let best = null
  for (const da of [0, -0.08, 0.08]) {
    for (const [dx, dy] of [[0, 0], [45, 0], [-45, 0], [0, 45], [0, -45]]) {
      const result = icp(target, few, { x: guess.x + dx, y: guess.y + dy, a: guess.a + da }, { iterations: 25 })
      if (!best || result.cost < best.cost) best = result
    }
  }
  return icp(target, source, best.pose).pose
}

/**
 * Pose graph optimization by Gauss–Newton. edges: [{ i, j, z, sigma }], where z is pose j seen from pose i
 * and sigma the standard deviations of x, y and angle. The first pose stays fixed.
 */
export function optimizePoses(poses, edges, iterations = 8) {
  let current = poses.map((p) => ({ ...p }))
  const n = 3 * (poses.length - 1)
  // Row r of the matrix is stored from its first nonzero column on. Only loop closures make long rows.
  const start = Array.from({ length: n }, (_, r) => 3 * Math.floor(r / 3))
  for (const { i, j } of edges) {
    const [low, high] = [Math.min(i, j) - 1, Math.max(i, j) - 1]
    if (low >= 0) for (let k = 0; k < 3; k++) start[3 * high + k] = Math.min(start[3 * high + k], 3 * low)
  }

  for (let round = 0; round < iterations; round++) {
    const H = start.map((first, r) => new Float64Array(r - first + 1))
    const g = new Float64Array(n)
    for (const { i, j, z, sigma } of edges) {
      const [p, q] = [current[i], current[j]]
      const d = between(p, q)
      const e = [d.x - z.x, d.y - z.y, wrap(d.a - z.a)]
      const [c, s] = [Math.cos(p.a), Math.sin(p.a)]
      const Ji = [[-c, -s, d.y], [s, -c, -d.x], [0, 0, -1]]
      const Jj = [[c, s, 0], [-s, c, 0], [0, 0, 1]]
      const blocks = [[i - 1, Ji], [j - 1, Jj]].filter(([k]) => k >= 0)
      for (let m = 0; m < 3; m++) {
        const w = 1 / sigma[m] ** 2
        for (const [k, J] of blocks) {
          for (let u = 0; u < 3; u++) {
            const r = 3 * k + u
            g[r] -= w * J[m][u] * e[m]
            for (const [l, K] of blocks) {
              for (let v = 0; v < 3; v++) if (3 * l + v <= r) H[r][3 * l + v - start[r]] += w * J[m][u] * K[m][v]
            }
          }
        }
      }
    }
    const dx = solveEnvelope(H, start, g)
    let change = 0
    current = current.map((p, k) => {
      if (k === 0) return p
      const [x, y, a] = [dx[3 * k - 3], dx[3 * k - 2], dx[3 * k - 1]]
      change = Math.max(change, Math.abs(x), Math.abs(y), Math.abs(a))
      return { x: p.x + x, y: p.y + y, a: wrap(p.a + a) }
    })
    if (change < 1e-6) break
  }
  return current
}

/** Cholesky solution of H x = b, where H[r] holds the columns start[r]..r. Fill-in stays inside these rows. */
function solveEnvelope(H, start, b) {
  const n = b.length
  for (let r = 0; r < n; r++) {
    for (let c = start[r]; c <= r; c++) {
      let sum = H[r][c - start[r]]
      for (let k = Math.max(start[r], start[c]); k < c; k++) sum -= H[r][k - start[r]] * H[c][k - start[c]]
      H[r][c - start[r]] = c === r ? Math.sqrt(sum) : sum / H[c][c - start[c]]
    }
  }
  const x = Float64Array.from(b)
  for (let r = 0; r < n; r++) {
    for (let c = start[r]; c < r; c++) x[r] -= H[r][c - start[r]] * x[c]
    x[r] /= H[r][r - start[r]]
  }
  for (let r = n - 1; r >= 0; r--) {
    x[r] /= H[r][r - start[r]]
    for (let c = start[r]; c < r; c++) x[c] -= H[r][c - start[r]] * x[r]
  }
  return x
}
