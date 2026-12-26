// The room that the car maps on the home page. The site title stands in it as walls.

export const TITLE_FONT = '"Barlow Condensed"'
const FONT = `800 200px ${TITLE_FONT}, "Arial Black", Arial, sans-serif`
const LANE = 66 // distance of the outer lanes from the edge

/** Returns { width, height, hit(x, y), truth(s), total }, see createMapper. */
export function buildTitleWorld(narrow) {
  const text = narrow ? { width: 440, height: 116, side: 108, spacing: 16 } : { width: 900, height: 136, side: 150, spacing: 26 }
  const width = text.width + 2 * text.side
  const height = 328 + 2 * text.height

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  c.font = FONT
  if ('letterSpacing' in c) c.letterSpacing = `${text.spacing}px`
  for (const [word, top] of [['ACKERMANN', 110], ['CAR NOTES', height - 110 - text.height]]) {
    const m = c.measureText(word)
    const [left, right, up, down] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]
    c.save()
    c.translate(text.side, top)
    c.scale(text.width / (left + right), text.height / (up + down))
    c.fillText(word, left, up)
    c.restore()
  }
  c.lineWidth = 8
  c.strokeRect(24, 24, width - 48, height - 48)

  const { data } = c.getImageData(0, 0, width, height)
  const solid = new Uint8Array(width * height)
  for (let i = 0; i < solid.length; i++) solid[i] = data[4 * i + 3] > 127 ? 1 : 0
  const hit = (x, y) => x < 0 || y < 0 || x >= width || y >= height || solid[Math.floor(y) * width + Math.floor(x)] === 1

  return { width, height, hit, ...buildRoute(width, height, text.side) }
}

/** Closed route around each word, along the lane between them twice. */
function buildRoute(width, height, side) {
  const mid = height / 2
  const [outer, inner] = [0.57 * side, 0.8 * side]
  const [a, b, c] = [0.25 * width, 0.5 * width, 0.75 * width]
  const around = (sign) => {
    const lane = mid + sign * (mid - LANE)
    const half = (mid + lane) / 2
    return [
      [a, mid], [b, mid], [c, mid], [width - inner, mid + 15 * sign], [width - outer, half], [width - inner, lane - 6 * sign],
      [c, lane], [b, lane], [a, lane], [inner, lane - 6 * sign], [outer, half], [inner, mid + 15 * sign]
    ]
  }
  const control = [...around(-1), ...around(1)]
  const n = control.length
  const points = []
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((k) => control[(i + k + n) % n])
    for (let j = 0; j < 60; j++) {
      const t = j / 60
      const w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t ** 2 + 4, -3 * t ** 3 + 3 * t ** 2 + 3 * t + 1, t ** 3]
      points.push([0, 1].map((k) => w.reduce((sum, v, m) => sum + (v * p[m][k]) / 6, 0)))
    }
  }
  const dist = [0]
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    dist.push(dist[i] + Math.hypot(q[0] - p[0], q[1] - p[1]))
  })
  const total = dist[points.length]
  const at = (s) => {
    const u = ((s % total) + total) % total
    let [low, high] = [0, points.length]
    while (high - low > 1) {
      const m = (low + high) >> 1
      if (dist[m] <= u) low = m
      else high = m
    }
    const t = (u - dist[low]) / (dist[low + 1] - dist[low])
    const [p, q] = [points[low], points[(low + 1) % points.length]]
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
  }
  const truth = (s) => {
    const [[x, y], back, ahead] = [at(s), at(s - 4), at(s + 4)]
    return { x, y, a: Math.atan2(ahead[1] - back[1], ahead[0] - back[0]) }
  }
  return { truth, total }
}
