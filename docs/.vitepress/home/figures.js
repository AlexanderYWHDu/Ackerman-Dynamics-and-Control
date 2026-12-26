// The four chapter figures on the home page. Each one returns draw(c, t, colors) for time t in seconds.
// They are drawn in a view that is 18 wide and 9 high, with y pointing up.

import { CAR, figureEight, initialState, step } from '../sim/tracking.js'
import { hybridAstar } from '../sim/hybridAstar.js'
import { castScan, compose, icp, surface, wrap } from '../sim/slam.js'
import { drawCar } from './draw.js'

export const VIEW = { width: 18, height: 9 }

function line(c, points) {
  c.beginPath()
  for (const p of points) c.lineTo(p.x, p.y)
  c.stroke()
}

function dot(c, { x, y }, radius) {
  c.beginPath()
  c.arc(x, y, radius, 0, 2 * Math.PI)
  c.fill()
}

/** Ackermann geometry: the axes of all four wheels meet in one point. */
function steering() {
  const [L, W] = [2.7, 1.6]
  const rear = { x: 7.6, y: 4.5 }
  return (c, t, colors) => {
    // Stays near full lock for a while, where the common point is in view
    const turn = Math.tan(0.7 * Math.tanh(2.2 * Math.sin(0.6 * t + 0.9)))
    const wheels = [-W / 2, W / 2].flatMap((y) => [
      { x: rear.x, y: rear.y + y, a: 0 },
      { x: rear.x + L, y: rear.y + y, a: Math.atan((L * turn) / (L - y * turn)) }
    ])
    if (Math.abs(turn) > 0.02) {
      const center = { x: rear.x, y: rear.y + L / turn }
      c.strokeStyle = colors.path
      c.lineWidth = 0.05
      for (const w of wheels) {
        c.beginPath()
        c.arc(center.x, center.y, Math.hypot(w.x - center.x, w.y - center.y), 0, 2 * Math.PI)
        c.stroke()
      }
      c.strokeStyle = c.fillStyle = colors.laser
      c.lineWidth = 0.05
      for (const w of wheels) line(c, [w, center])
      dot(c, center, 0.17)
    }
    c.fillStyle = colors.wall
    for (const w of wheels) {
      c.save()
      c.translate(w.x, w.y)
      c.rotate(w.a)
      c.fillRect(-0.5, -0.2, 1, 0.4)
      c.restore()
    }
    c.strokeStyle = colors.wall
    c.lineWidth = 0.14
    line(c, [{ x: rear.x, y: rear.y - W / 2 }, { x: rear.x, y: rear.y + W / 2 }])
    line(c, [{ x: rear.x + L, y: rear.y - W / 2 }, { x: rear.x + L, y: rear.y + W / 2 }])
    line(c, [rear, { x: rear.x + L, y: rear.y }])
  }
}

/** Pure Pursuit on the figure eight of the interactive simulator. */
function tracking() {
  const scale = 2.55
  const path = figureEight(3, 1.35)
  const params = { method: 'pp', v: 1.1, lookahead: 0.75, k: 2, tau: 0.08 }
  const place = (p) => ({ x: 9 + scale * p.x, y: 4.5 + scale * p.y })
  let state = initialState(path)
  let trail = []
  let clock = 0
  return (c, t, colors) => {
    // After a pause or a jump in time, continue from here
    if (t < clock || t - clock > 20) clock = t
    for (; clock < t; clock += 0.01) {
      state = step(path, state, params, 0.01)
      trail.push(place(state))
    }
    trail = trail.slice(-450)
    c.strokeStyle = colors.wall
    c.lineWidth = 0.06
    c.setLineDash([0.25, 0.2])
    line(c, [...path, path[0]].map(place))
    c.setLineDash([])
    c.strokeStyle = colors.path
    c.lineWidth = 0.12
    line(c, trail)
    const middle = place({ x: state.x + (CAR.L / 2) * Math.cos(state.psi), y: state.y + (CAR.L / 2) * Math.sin(state.psi) })
    c.strokeStyle = c.fillStyle = colors.laser
    c.lineWidth = 0.05
    line(c, [place(state), place(state.target)])
    dot(c, place(state.target), 0.16)
    drawCar(c, { ...middle, a: state.psi }, state.delta, scale * CAR.L, colors)
  }
}

/** Hybrid A*: first the arcs in the order of the search, then the car on the path it found. */
function planning() {
  const walls = [[4.6, 0, 5.4, 5.6], [9, 3.2, 9.8, 9], [13, 0, 13.8, 4.6]]
  const inside = (x, y, m) => walls.some(([x0, y0, x1, y1]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m)
  const blocked = (x, y) => x < 0.6 || y < 0.6 || x > 17.4 || y > 8.4 || inside(x, y, 0.6)
  const goal = { x: 16, y: 1.6 }
  const { expanded, path } = hybridAstar({ blocked, start: { x: 1.6, y: 1.6, a: Math.PI / 2 }, goal, maxCurvature: 0.75 })
  const [SEARCH, DRIVE, REST] = [5, 5, 2]
  return (c, t, colors) => {
    const u = t % (SEARCH + DRIVE + REST)
    c.fillStyle = colors.wall
    for (const [x0, y0, x1, y1] of walls) c.fillRect(x0, y0, x1 - x0, y1 - y0)
    c.strokeStyle = colors.wall
    c.globalAlpha = 0.4
    c.lineWidth = 0.045
    c.beginPath()
    for (const arc of expanded.slice(0, Math.ceil((u / SEARCH) * expanded.length))) {
      c.moveTo(arc[0].x, arc[0].y)
      for (const p of arc) c.lineTo(p.x, p.y)
    }
    c.stroke()
    c.globalAlpha = 1
    c.fillStyle = colors.laser
    dot(c, goal, 0.25)
    let i = 0
    if (u > SEARCH) {
      c.strokeStyle = colors.path
      c.lineWidth = 0.14
      line(c, path)
      i = Math.min(path.length - 1, ((u - SEARCH) / DRIVE) * (path.length - 1))
    }
    const [p, q] = [path[Math.floor(i)], path[Math.min(path.length - 1, Math.floor(i) + 1)]]
    const f = i % 1
    const pose = { x: p.x + f * (q.x - p.x), y: p.y + f * (q.y - p.y), a: p.a + f * wrap(q.a - p.a) }
    drawCar(c, pose, Math.max(-0.5, Math.min(0.5, 3 * wrap(q.a - p.a))), 0.75, colors)
  }
}

/** Scan matching: ICP moves the red scan until it fits the black one. */
function matching() {
  const boxes = [[3.2, 5.6, 5.4, 9], [7.6, 0, 9.4, 2.4], [12.6, 5.2, 14.4, 6.6], [14.6, 0, 18, 1.4]]
  const hit = (x, y) => x < 0.4 || y < 0.4 || x > 17.6 || y > 8.6 || boxes.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)
  const options = { rays: 240, range: 20, step: 0.03 }
  // ICP works in the units of the title map, which are about 50 times smaller
  const UNIT = 50
  const enlarge = ({ points, hits }) => ({ points: points.map((v) => v * UNIT), hits })
  const base = { x: 6, y: 3.9, a: 0 }
  const first = castScan(hit, base, options)
  const target = surface(enlarge(first))
  const pairs = [[{ x: 7.4, y: 4.4, a: 0.35 }, { x: 0.8, y: -0.9, a: 0.3 }], [{ x: 10.6, y: 4, a: -0.3 }, { x: -0.7, y: 0.8, a: -0.26 }]].map(([pose, error]) => {
    const scan = castScan(hit, pose, options)
    const truth = { x: pose.x - base.x, y: pose.y - base.y, a: pose.a }
    const guess = { x: UNIT * (truth.x + error.x), y: UNIT * (truth.y + error.y), a: truth.a + error.a }
    const steps = [guess]
    icp(target, surface(enlarge(scan)), guess, { onStep: (p) => steps.push(p) })
    return { scan, steps: steps.map((p) => compose(base, { x: p.x / UNIT, y: p.y / UNIT, a: p.a })) }
  })
  const [WAIT, MATCH, REST] = [1, 3.5, 2]
  const cycle = WAIT + MATCH + REST
  const scatter = (c, pose, { points, hits }, size) => {
    c.save()
    c.translate(pose.x, pose.y)
    c.rotate(pose.a)
    for (let i = 0; i < hits.length; i++) if (hits[i]) c.fillRect(points[2 * i] - size / 2, points[2 * i + 1] - size / 2, size, size)
    c.restore()
  }
  return (c, t, colors) => {
    const { scan, steps } = pairs[Math.floor(t / cycle) % pairs.length]
    const u = Math.max(0, Math.min(1, ((t % cycle) - WAIT) / MATCH)) * (steps.length - 1)
    const [p, q] = [steps[Math.floor(u)], steps[Math.min(steps.length - 1, Math.floor(u) + 1)]]
    const f = u % 1
    const pose = { x: p.x + f * (q.x - p.x), y: p.y + f * (q.y - p.y), a: p.a + f * wrap(q.a - p.a) }
    c.fillStyle = colors.wall
    scatter(c, base, first, 0.13)
    c.fillStyle = colors.laser
    scatter(c, pose, scan, 0.13)
    c.strokeStyle = colors.path
    c.lineWidth = 0.08
    line(c, [base, pose])
    drawCar(c, base, 0, 0.75, colors)
    drawCar(c, pose, 0, 0.75, colors)
  }
}

export const FIGURES = { steering, tracking, planning, matching }
/** A moment that shows the point of each figure, for people who prefer no motion. */
export const STILL = { steering: 0.8, tracking: 6, planning: 8, matching: 5.5 }
