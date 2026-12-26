// Canvas drawing for the race: a 1:10 model car track on artificial turf.

import { RACER } from '../sim/car.js'
import { pointAt } from '../sim/track.js'
import { GATES, TICK, poseAt } from '../sim/race.js'

const VIEW = { width: 16.6, height: 10.4, x: 0.3, y: 0 } // m, the part of the world that is shown
const CAR_SCALE = 1.35 // cars are drawn a little larger than they are, to stay visible

const LIGHT = { turf: '#5d9b68', stripe: '#569261', road: '#4d525b', line: '#f3f3ee', kerb: '#d6402f', rubber: 'rgba(18, 19, 22, 0.55)' }
const DARK = { turf: '#24402d', stripe: '#213b29', road: '#3a3e46', line: '#cfd0cb', kerb: '#b23a2c', rubber: 'rgba(8, 9, 11, 0.7)' }

function toWorld(c, w, h, dpr) {
  const scale = Math.min(w / VIEW.width, h / VIEW.height)
  c.setTransform(dpr * scale, 0, 0, -dpr * scale, dpr * (w / 2 - VIEW.x * scale), dpr * (h / 2 + VIEW.y * scale))
  return scale
}

const beside = (p, offset) => [p.x - offset * Math.sin(p.psi), p.y + offset * Math.cos(p.psi)]

function strokePath(c, points, closed = false) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  if (closed) c.closePath()
  c.stroke()
}

/** Runs of consecutive track points in corners, where the kerbs go. */
function corners(track) {
  const runs = []
  let run = null
  for (const p of track.points) {
    if (Math.abs(p.kappa) > 0.35) {
      if (!run) runs.push((run = []))
      run.push(p)
    } else run = null
  }
  return runs.filter((r) => r.length > 8)
}

/** The parts that do not move, drawn once per track, size and theme. */
export function drawTrack(canvas, track, w, h, dpr, dark) {
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const c = canvas.getContext('2d')
  const color = dark ? DARK : LIGHT
  c.fillStyle = color.turf
  c.fillRect(0, 0, canvas.width, canvas.height)
  toWorld(c, w, h, dpr)
  c.fillStyle = color.stripe
  for (let x = -12; x < 12; x += 2) c.fillRect(x, -10, 1, 20)

  const half = track.width / 2
  c.lineJoin = 'round'
  const center = track.points.map((p) => [p.x, p.y])
  c.strokeStyle = color.line
  c.lineWidth = track.width + 0.08
  strokePath(c, center, true)
  c.strokeStyle = color.road
  c.lineWidth = track.width
  strokePath(c, center, true)

  c.lineWidth = 0.12
  for (const run of corners(track)) {
    for (const side of [half, -half]) {
      const edge = run.map((p) => beside(p, side))
      c.strokeStyle = color.line
      c.setLineDash([])
      strokePath(c, edge)
      c.strokeStyle = color.kerb
      c.setLineDash([0.2, 0.2])
      strokePath(c, edge)
    }
  }
  c.setLineDash([])

  // Checkered start line, and an arrow for the driving direction
  const start = pointAt(track, 0)
  c.save()
  c.translate(start.x, start.y)
  c.rotate(start.psi)
  const n = 10
  const size = track.width / n
  for (let i = 0; i < n; i++) {
    for (const j of [0, 1]) {
      c.fillStyle = (i + j) % 2 ? '#111' : '#f3f3ee'
      c.fillRect((j - 1) * size, -half + i * size, size, size)
    }
  }
  c.strokeStyle = color.line
  c.globalAlpha = 0.5
  c.lineWidth = 0.07
  for (const x of [0.9, 1.15]) strokePath(c, [[x, -0.2], [x + 0.2, 0], [x, 0.2]])
  c.restore()
}

function drawSkids(c, frames, t, color) {
  c.strokeStyle = color
  c.lineWidth = 0.05
  c.beginPath()
  const last = Math.min(frames.length - 1, Math.floor(t / TICK))
  const wheel = (f, side) => beside(
    { x: f[0] - RACER.lr * CAR_SCALE * Math.cos(f[2]), y: f[1] - RACER.lr * CAR_SCALE * Math.sin(f[2]), psi: f[2] },
    side * RACER.width * 0.5 * CAR_SCALE
  )
  for (let i = 1; i <= last; i++) {
    if (!frames[i][4] || !frames[i - 1][4]) continue
    for (const side of [-1, 1]) {
      c.moveTo(...wheel(frames[i - 1], side))
      c.lineTo(...wheel(frames[i], side))
    }
  }
  c.stroke()
}

function drawCar(c, pose, color) {
  const { lf, lr, width } = RACER
  const L = lf + lr
  c.save()
  c.translate(pose.x, pose.y)
  c.rotate(pose.psi)
  c.scale(CAR_SCALE, CAR_SCALE)
  c.fillStyle = '#15161a'
  // Each front wheel gets its own Ackermann angle
  const t = Math.tan(pose.delta)
  for (const y of [-width / 2, width / 2]) {
    for (const [x, a] of [[-lr, 0], [lf, Math.atan((L * t) / (L - y * t))]]) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.fillRect(-0.05, -0.025, 0.1, 0.05)
      c.restore()
    }
  }
  c.fillStyle = color
  c.beginPath()
  c.moveTo(-0.22, -0.085)
  c.lineTo(0.1, -0.085)
  c.lineTo(0.24, -0.045)
  c.lineTo(0.24, 0.045)
  c.lineTo(0.1, 0.085)
  c.lineTo(-0.22, 0.085)
  c.closePath()
  c.fill()
  c.fillStyle = 'rgba(15, 17, 22, 0.75)'
  c.fillRect(-0.06, -0.06, 0.11, 0.12)
  c.fillRect(-0.24, -0.1, 0.035, 0.2)
  c.restore()
}

/**
 * cars: [{ frames, color, label, main }], drawn in order at time t.
 * gate: number of the checkpoint to mark, or null.
 */
export function drawScene(canvas, background, { track, cars, t, gate, w, h, dpr, dark }) {
  if (canvas.width !== background.width || canvas.height !== background.height) {
    canvas.width = background.width
    canvas.height = background.height
  }
  const c = canvas.getContext('2d')
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.drawImage(background, 0, 0)
  const scale = toWorld(c, w, h, dpr)

  const main = cars.find((car) => car.main)
  if (main) drawSkids(c, main.frames, t, (dark ? DARK : LIGHT).rubber)
  if (gate !== null) {
    const p = pointAt(track, (gate / GATES) * track.length)
    c.strokeStyle = '#ffd21f'
    c.lineWidth = 0.1
    strokePath(c, [beside(p, track.width / 2), beside(p, -track.width / 2)])
  }
  const poses = cars.map((car) => poseAt(car.frames, t))
  cars.forEach((car, i) => {
    c.globalAlpha = car.main ? 1 : 0.7
    drawCar(c, poses[i], car.color)
  })
  c.globalAlpha = 1

  // Labels are drawn in screen pixels, each on its own row so that cars side by side stay readable
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.font = '600 11px system-ui, sans-serif'
  c.lineWidth = 3
  c.lineJoin = 'round'
  c.strokeStyle = 'rgba(16, 18, 22, 0.85)'
  cars.forEach((car, i) => {
    const x = w / 2 + (poses[i].x - VIEW.x) * scale + 14
    const y = h / 2 - (poses[i].y - VIEW.y) * scale - 10 - 12 * (cars.length - 1 - i)
    c.strokeText(car.label, x, y)
    c.fillStyle = car.color
    c.fillText(car.label, x, y)
  })
}
