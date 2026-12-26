// One mapping run for the home page: drifting odometry, scans at key poses, and two loop closures.

import { between, castScan, compose, icp, matchScans, optimizePoses, surface, wrap } from './slam.js'

const SPEED = 230 // map units per second
const KEY_DISTANCE = 26
const CLOSING_TIME = 0.9 // s
// Odometry errors: distances are measured too long, and the heading drifts to one side
const SCALE_ERROR = 1.003
const HEADING_DRIFT = 0.000045 // rad per unit

const ODOMETRY = [0.5, 0.5, 0.004]
const LOOP = [0.5, 0.5, 0.0015]
// Share of the scan matching correction that is applied per frame, so that scan noise does not shake the car
const CORRECTION = 0.25

/**
 * world: { hit(x, y), truth(s) -> pose, total }. The route passes its start twice, after total / 2 and after total.
 * keys: [{ x, y, a, scan, truth }], the estimated poses with their scans. truth is only used to simulate the sensors.
 */
export function createMapper({ hit, truth, total }) {
  const closings = [0.5 * total, 0.997 * total]
  const first = truth(0)
  const edges = []
  let s = 0
  let real = first
  let closing = null
  let closed = 0
  let reference = null // the key pose that the car localizes against, with its walls

  const mapper = {
    phase: 'mapping', // 'mapping' | 'closing' | 'done'
    pose: { ...first },
    scan: castScan(hit, first),
    keys: [],
    /** Increases whenever poses that are already on the map have moved. */
    revision: 0,
    /** Front wheel direction, from the curvature of the route ahead. */
    get steer() { return 1.1 * wrap(truth(s + 14).a - truth(s).a) },
    advance
  }
  addKey()
  return mapper

  function addKey() {
    const { keys, pose, scan } = mapper
    if (keys.length) {
      const last = keys[keys.length - 1]
      edges.push({ i: keys.length - 1, j: keys.length, z: between(last, pose), sigma: ODOMETRY })
    }
    keys.push({ ...pose, scan, truth: real })
  }

  function advance(dt) {
    if (closing) return animateClosing(dt)
    // Small steps, so that a slow frame does not skip a key pose
    for (let left = dt * SPEED; left > 0 && !closing; left -= 4) drive(Math.min(4, left))
    mapper.scan = castScan(hit, real)
    if (mapper.phase === 'done') localize()
  }

  function drive(ds) {
    const before = real
    s += ds
    real = truth(s)
    const moved = between(before, real)
    mapper.pose = compose(mapper.pose, { x: moved.x * SCALE_ERROR, y: moved.y, a: moved.a + ds * HEADING_DRIFT })
    if (mapper.phase === 'done') return
    const last = mapper.keys[mapper.keys.length - 1].truth
    const atClosing = s >= closings[closed]
    if (atClosing || Math.hypot(real.x - last.x, real.y - last.y) > KEY_DISTANCE) {
      mapper.scan = castScan(hit, real)
      addKey()
    }
    if (atClosing) startClosing()
  }

  /** Corrects the odometry in the finished map: matches the scan with the one of the nearest key pose. */
  function localize() {
    const { pose, keys, scan } = mapper
    const away = (k) => Math.hypot(k.x - pose.x, k.y - pose.y)
    const key = keys.reduce((best, k) => (away(k) < away(best) ? k : best))
    if (reference?.key !== key) reference = { key, walls: surface(key.scan) }
    const source = surface(scan).filter((_, i) => i % 3 === 0)
    const matched = compose(key, icp(reference.walls, source, between(key, pose), { iterations: 3, reach: 12 }).pose)
    mapper.pose = {
      x: pose.x + CORRECTION * (matched.x - pose.x),
      y: pose.y + CORRECTION * (matched.y - pose.y),
      a: wrap(pose.a + CORRECTION * wrap(matched.a - pose.a))
    }
  }

  function startClosing() {
    closed++
    const { keys } = mapper
    const j = keys.length - 1
    edges.push({ i: 0, j, z: matchScans(keys[0].scan, keys[j].scan, between(keys[0], keys[j])), sigma: LOOP })
    const from = keys.map(({ x, y, a }) => ({ x, y, a }))
    closing = { t: 0, from, to: optimizePoses(from, edges) }
    mapper.phase = 'closing'
  }

  function animateClosing(dt) {
    closing.t = Math.min(1, closing.t + dt / CLOSING_TIME)
    const u = 1 - (1 - closing.t) ** 3
    mapper.keys.forEach((k, i) => {
      const [p, q] = [closing.from[i], closing.to[i]]
      k.x = p.x + u * (q.x - p.x)
      k.y = p.y + u * (q.y - p.y)
      k.a = p.a + u * wrap(q.a - p.a)
    })
    const { x, y, a } = mapper.keys[mapper.keys.length - 1]
    mapper.pose = { x, y, a: wrap(a) }
    mapper.revision++
    if (closing.t === 1) {
      closing = null
      mapper.phase = closed === closings.length ? 'done' : 'mapping'
    }
  }
}
