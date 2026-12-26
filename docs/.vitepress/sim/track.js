// Race tracks: a closed center line with constant width.

const SPACING = 0.05

/** Closed uniform cubic B-spline. Its curvature is continuous, but it only passes near the control points. */
function spline(control, perSegment = 400) {
  const n = control.length
  const curve = []
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => control[(i + k) % n])
    for (let j = 0; j < perSegment; j++) {
      const t = j / perSegment
      const w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t ** 2 + 4, -3 * t ** 3 + 3 * t ** 2 + 3 * t + 1, t ** 3]
      curve.push([0, 1].map((k) => (w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]) / 6))
    }
  }
  return curve
}

function buildTrack({ id, name, width, control }) {
  const curve = spline(control)
  const n = curve.length
  const dist = [0]
  for (let i = 0; i < n; i++) {
    const [p, q] = [curve[i], curve[(i + 1) % n]]
    dist.push(dist[i] + Math.hypot(q[0] - p[0], q[1] - p[1]))
  }
  const length = dist[n]
  const count = Math.round(length / SPACING)
  const step = length / count
  let i = 0
  const xy = Array.from({ length: count }, (_, k) => {
    while (dist[i + 1] <= k * step) i++
    const t = (k * step - dist[i]) / (dist[i + 1] - dist[i])
    const [p, q] = [curve[i], curve[(i + 1) % n]]
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
  })
  const points = xy.map(([x, y], k) => {
    const [x0, y0] = xy[(k - 1 + count) % count]
    const [x1, y1] = xy[(k + 1) % count]
    const turn = Math.atan2((x - x0) * (y1 - y) - (y - y0) * (x1 - x), (x - x0) * (x1 - x) + (y - y0) * (y1 - y))
    return { x, y, s: k * step, psi: Math.atan2(y1 - y0, x1 - x0), kappa: turn / step }
  })
  return { id, name, width, length, points }
}

/** Center line at distance s from the start line. */
export function pointAt(track, s) {
  const { points, length } = track
  const u = ((((s % length) + length) % length) / length) * points.length
  const i = Math.floor(u) % points.length
  const t = u - Math.floor(u)
  const a = points[i]
  const b = points[(i + 1) % points.length]
  return {
    x: a.x + t * (b.x - a.x),
    y: a.y + t * (b.y - a.y),
    psi: Math.atan2(Math.sin(a.psi) * (1 - t) + Math.sin(b.psi) * t, Math.cos(a.psi) * (1 - t) + Math.cos(b.psi) * t),
    kappa: a.kappa + t * (b.kappa - a.kappa)
  }
}

/** Nearest place on the center line. offset is positive to the left of it. */
export function locate(track, x, y) {
  const { points, length } = track
  const n = points.length
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < n; i++) {
    const d = (points[i].x - x) ** 2 + (points[i].y - y) ** 2
    if (d < bestD) { bestD = d; best = i }
  }
  // The nearest place lies on one of the two segments that meet at the nearest point
  let place = null
  for (const i of [(best - 1 + n) % n, best]) {
    const a = points[i]
    const b = points[(i + 1) % n]
    const [ux, uy] = [b.x - a.x, b.y - a.y]
    const t = Math.max(0, Math.min(1, ((x - a.x) * ux + (y - a.y) * uy) / (ux * ux + uy * uy)))
    const [ex, ey] = [x - a.x - t * ux, y - a.y - t * uy]
    const d = Math.hypot(ex, ey)
    if (!place || d < place.d) {
      place = { d, s: (a.s + (t * length) / n) % length, offset: ux * ey - uy * ex >= 0 ? d : -d }
    }
  }
  return { s: place.s, offset: place.offset }
}

// Each start line is at the first control point's end of the curve, on a straight
export const TRACKS = [
  {
    id: 'oval', name: 'Oval', width: 1.4,
    control: [[-1.5, -3], [1.5, -3], [4.5, -3], [7.2, -2.2], [7.2, 2.2], [4.5, 3], [1.5, 3], [-1.5, 3], [-4.5, 3], [-7.2, 2.2], [-7.2, -2.2], [-4.5, -3]]
  },
  {
    id: 'esses', name: 'Esses', width: 1.2,
    control: [[-3, -3.6], [0, -3.6], [3, -3.6], [6.6, -3.6], [7.2, -0.6], [5.2, 0.6], [4.6, 3.4], [2.2, 3.6], [1.2, 0.2], [-1.2, -0.4], [-2.2, 3], [-4.8, 3.8], [-7, 2.4], [-6.8, -0.4], [-6.8, -3.4]]
  },
  {
    id: 'hairpin', name: 'Hairpin', width: 1.2,
    control: [[-4, -4], [-1, -4], [2, -4], [5, -4], [7.8, -4], [7.8, -1.1], [5, -1.2], [2, -1.2], [-1.2, -1.4], [-1.8, 0.2], [-1.2, 1.7], [2, 1.4], [4.8, 1.3], [7.6, 1.3], [7.6, 4.2], [4.8, 4.2], [2.2, 4], [-0.6, 4.2], [-3.4, 4.2], [-6.8, 4], [-7.2, 1.2], [-6.4, -1.2], [-6.6, -3.5]]
  }
].map(buildTrack)
