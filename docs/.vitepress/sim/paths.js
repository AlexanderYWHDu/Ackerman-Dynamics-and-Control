// Shortest paths for a car with a smallest turning radius rho. Derivations: docs/planning/index.md.
// A pose is { x, y, psi }. A path is a list of segments { turn: 1 left, 0 straight, -1 right; length: in meters, negative in reverse }.

const { PI, sin, cos, atan2, hypot, sqrt, asin, acos, abs } = Math
const TAU = 2 * PI
/** Angle in [0, 2π). Rounding errors just below 2π count as 0. */
const positive = (a) => { const m = ((a % TAU) + TAU) % TAU; return TAU - m < 1e-9 ? 0 : m }
/** Angle in (-π, π]. */
const wrap = (a) => { const m = positive(a); return m > PI ? m - TAU : m }

export const pathLength = (segments) => segments.reduce((s, { length }) => s + abs(length), 0)

/** Pose after driving a signed distance along one segment. */
export function drive({ x, y, psi }, turn, length, rho) {
  if (!turn) return { x: x + length * cos(psi), y: y + length * sin(psi), psi }
  const next = psi + (turn * length) / rho
  return { x: x + turn * rho * (sin(next) - sin(psi)), y: y - turn * rho * (cos(next) - cos(psi)), psi: next }
}

/** Poses along a path, at most spacing apart. Each has the turn and driving direction of its segment. */
export function samplePath(start, segments, rho, spacing = 0.05) {
  const out = [{ ...start, turn: segments[0]?.turn ?? 0, direction: Math.sign(segments[0]?.length) || 1 }]
  let from = start
  for (const { turn, length } of segments) {
    const n = Math.ceil(abs(length) / spacing)
    for (let i = 1; i <= n; i++) out.push({ ...drive(from, turn, (length * i) / n, rho), turn, direction: Math.sign(length) })
    from = drive(from, turn, length, rho)
  }
  return out
}

/** All Dubins candidates that exist, as { name, segments, length }. */
export function dubinsCandidates(from, to, rho) {
  const center = ({ x, y, psi }, turn) => ({ x: x - turn * rho * sin(psi), y: y + turn * rho * cos(psi) })
  const out = []
  const add = (turns, lengths) => {
    const segments = turns.map((turn, i) => ({ turn, length: lengths[i] }))
    out.push({ name: turns.map((t) => 'RSL'[t + 1]).join(''), segments, length: pathLength(segments) })
  }
  const arc = (turn, a, b) => rho * positive(turn * (b - a)) // from heading a to heading b
  for (const first of [1, -1]) {
    for (const last of [1, -1]) {
      const [p, q] = [center(from, first), center(to, last)]
      const d = hypot(q.x - p.x, q.y - p.y)
      const direction = d < 1e-9 ? from.psi : atan2(q.y - p.y, q.x - p.x)
      if (first === last) {
        add([first, 0, last], [arc(first, from.psi, direction), d, arc(last, direction, to.psi)])
        if (d > 4 * rho) continue
        // The middle circle touches both, so its center is 2 rho away from each
        const best = [1, -1].map((side) => {
          const toMiddle = direction + side * acos(d / (4 * rho))
          const middle = { x: p.x + 2 * rho * cos(toMiddle), y: p.y + 2 * rho * sin(toMiddle) }
          const h1 = toMiddle + (first * PI) / 2
          const h2 = atan2(middle.y - q.y, middle.x - q.x) + (first * PI) / 2
          return [arc(first, from.psi, h1), arc(-first, h1, h2), arc(first, h2, to.psi)]
        }).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[0]
        add([first, -first, first], best)
      } else if (d >= 2 * rho) {
        const straight = sqrt(d * d - 4 * rho * rho)
        const heading = direction + first * atan2(2 * rho, straight)
        add([first, 0, last], [arc(first, from.psi, heading), straight, arc(last, heading, to.psi)])
      }
    }
  }
  return out
}

const shortest = (paths) => paths.reduce((a, b) => (b.length < a.length - 1e-9 ? b : a))
export const dubins = (from, to, rho) => shortest(dubinsCandidates(from, to, rho))

// --- Reeds–Shepp: the formulas of the 1990 paper for radius 1 and a start at the origin. ---
// Each formula returns signed segment lengths for one type of path, or nothing if that type does not exist.

const polar = (x, y) => [hypot(x, y), atan2(y, x)]
function tauOmega(u, v, xi, eta, phi) {
  const delta = wrap(u - v)
  const [A, B] = [sin(u) - sin(delta), cos(u) - cos(delta) - 1]
  const t = atan2(eta * A - xi * B, xi * A + eta * B)
  const tau = wrap(2 * (cos(delta) - cos(v) - cos(u)) + 3 < 0 ? t + PI : t)
  return [tau, wrap(tau - u + v - phi)]
}
const FORMULAS = [
  ['LSL', (x, y, phi) => { const [u, t] = polar(x - sin(phi), y - 1 + cos(phi)); return [t, u, wrap(phi - t)] }],
  ['LSR', (x, y, phi) => {
    const [r, a] = polar(x + sin(phi), y - 1 - cos(phi))
    if (r < 2) return
    const u = sqrt(r * r - 4)
    const t = wrap(a + atan2(2, u))
    return [t, u, wrap(t - phi)]
  }],
  ['LRL', (x, y, phi) => {
    const [r, a] = polar(x - sin(phi), y - 1 + cos(phi))
    if (r > 4) return
    const u = -2 * asin(r / 4)
    const t = wrap(a + u / 2 + PI)
    return [t, u, wrap(phi - t + u)]
  }],
  ['LRLR', (x, y, phi) => {
    const [xi, eta] = [x + sin(phi), y - 1 - cos(phi)]
    const c = (2 + hypot(xi, eta)) / 4
    if (c > 1) return
    const u = acos(c)
    const [t, v] = tauOmega(u, -u, xi, eta, phi)
    return [t, u, -u, v]
  }],
  ['LRLR', (x, y, phi) => {
    const [xi, eta] = [x + sin(phi), y - 1 - cos(phi)]
    const c = (20 - xi * xi - eta * eta) / 16
    if (c < 0 || c > 1) return
    const u = -acos(c)
    const [t, v] = tauOmega(u, u, xi, eta, phi)
    return [t, u, u, v]
  }],
  ['LRSL', (x, y, phi) => {
    const [r, a] = polar(x - sin(phi), y - 1 + cos(phi))
    if (r < 2) return
    const s = sqrt(r * r - 4)
    const t = wrap(a + atan2(s, -2))
    return [t, -PI / 2, 2 - s, wrap(phi - PI / 2 - t)]
  }],
  ['LRSR', (x, y, phi) => {
    const [r, t] = polar(1 + cos(phi) - y, x + sin(phi))
    if (r < 2) return
    return [t, -PI / 2, 2 - r, wrap(t + PI / 2 - phi)]
  }],
  ['LRSLR', (x, y, phi) => {
    const [xi, eta] = [x + sin(phi), y - 1 - cos(phi)]
    const r = hypot(xi, eta)
    if (r < 2) return
    const u = 4 - sqrt(r * r - 4)
    if (u > 0) return
    const t = wrap(atan2((4 - u) * xi - 2 * eta, -2 * xi + (u - 4) * eta))
    return [t, -PI / 2, u, -PI / 2, wrap(t - phi)]
  }]
]
const TURN = { L: 1, S: 0, R: -1 }

/** Shortest path that may reverse. */
export function reedsShepp(from, to, rho) {
  const [dx, dy] = [(to.x - from.x) / rho, (to.y - from.y) / rho]
  const [c, s] = [cos(from.psi), sin(from.psi)]
  const [x, y, phi] = [c * dx + s * dy, -s * dx + c * dy, wrap(to.psi - from.psi)]
  // Driven backward from goal to start, the same formulas give the types in reverse order
  const [bx, by] = [x * cos(phi) + y * sin(phi), x * sin(phi) - y * cos(phi)]
  let best = null
  for (const [px, py, reversed] of [[x, y, false], [bx, by, true]]) {
    for (const flip of [1, -1]) { // swap forward and reverse
      for (const mirror of [1, -1]) { // swap left and right
        for (const [name, formula] of FORMULAS) {
          const lengths = formula(flip * px, mirror * py, flip * mirror * phi)
          if (!lengths) continue
          const length = rho * lengths.reduce((sum, l) => sum + abs(l), 0)
          if (best && length >= best.length - 1e-9) continue
          const segments = lengths.map((l, i) => ({ turn: mirror * TURN[name[i]], length: flip * rho * l }))
          if (reversed) segments.reverse()
          // The formulas also have solutions that miss the goal. Driving the path sorts them out.
          const end = segments.reduce((pose, seg) => drive(pose, seg.turn, seg.length, rho), from)
          if (hypot(end.x - to.x, end.y - to.y) > 1e-6 * rho || abs(wrap(end.psi - to.psi)) > 1e-6) continue
          best = { segments, length }
        }
      }
    }
  }
  best.segments = best.segments.filter((seg) => abs(seg.length) > 1e-9)
  best.name = best.segments.map((seg) => 'RSL'[seg.turn + 1] + (seg.length < 0 ? '⁻' : '⁺')).join(' ')
  return best
}
