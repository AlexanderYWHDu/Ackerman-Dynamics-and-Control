// Path tracking simulator core, independent of the browser. Sign conventions: docs/reference/notation.md.

export const CAR = { L: 0.3, W: 0.2, maxSteer: Math.PI / 6 }

export function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

/** Closed figure-eight path. Each point has a position and a tangent direction. */
export function figureEight(a = 3, b = 1.5, n = 1200) {
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n
    return {
      x: a * Math.sin(t),
      y: b * Math.sin(2 * t),
      psi: Math.atan2(2 * b * Math.cos(2 * t), a * Math.cos(t))
    }
  })
}

/** Searches only near `hint` to avoid jumping to the other branch at the crossing. */
export function nearestIndex(path, p, hint, window = 60) {
  let best = hint
  let bestD = Infinity
  for (let k = -window; k <= window; k++) {
    const i = (hint + k + path.length) % path.length
    const d = Math.hypot(path[i].x - p.x, path[i].y - p.y)
    if (d < bestD) { bestD = d; best = i }
  }
  return best
}

/** Cross-track error, positive when the path is to the left of p. */
export function crossTrack(ref, p) {
  return -Math.sin(ref.psi) * (ref.x - p.x) + Math.cos(ref.psi) * (ref.y - p.y)
}

export function frontAxle(s) {
  return { x: s.x + CAR.L * Math.cos(s.psi), y: s.y + CAR.L * Math.sin(s.psi) }
}

export function purePursuit(path, s, rearIdx, lookahead) {
  let i = rearIdx
  for (let k = 0; k < path.length / 2; k++) {
    if (Math.hypot(path[i].x - s.x, path[i].y - s.y) >= lookahead) break
    i = (i + 1) % path.length
  }
  const target = path[i]
  const ld = Math.hypot(target.x - s.x, target.y - s.y)
  const alpha = wrapAngle(Math.atan2(target.y - s.y, target.x - s.x) - s.psi)
  return { delta: Math.atan2(2 * CAR.L * Math.sin(alpha), ld), target }
}

export function stanley(path, s, frontIdx, v, k, ks = 0.1) {
  const target = path[frontIdx]
  const e = crossTrack(target, frontAxle(s))
  return { delta: wrapAngle(target.psi - s.psi) + Math.atan(k * e / (ks + v)), target }
}

export function initialState(path) {
  const p = path[0]
  // Start 0.3 m to the right of the path to make the convergence visible
  return {
    x: p.x + 0.3 * Math.sin(p.psi), y: p.y - 0.3 * Math.cos(p.psi), psi: p.psi,
    delta: 0, rearIdx: 0, frontIdx: 0, t: 0, eRear: 0.3, eFront: 0.3, target: p
  }
}

/** params: { method: 'pp' | 'stanley', v, lookahead, k, ks, tau } */
export function step(path, s, params, dt = 0.01) {
  const rearIdx = nearestIndex(path, s, s.rearIdx)
  const front = frontAxle(s)
  const frontIdx = nearestIndex(path, front, s.frontIdx)
  const { v } = params
  const { delta: raw, target } = params.method === 'pp'
    ? purePursuit(path, s, rearIdx, params.lookahead)
    : stanley(path, s, frontIdx, v, params.k, params.ks)
  const cmd = Math.max(-CAR.maxSteer, Math.min(CAR.maxSteer, raw))
  const delta = params.tau > 0
    ? s.delta + (cmd - s.delta) * (1 - Math.exp(-dt / params.tau))
    : cmd
  const dpsi = (v / CAR.L) * Math.tan(delta) * dt
  return {
    x: s.x + v * Math.cos(s.psi + dpsi / 2) * dt,
    y: s.y + v * Math.sin(s.psi + dpsi / 2) * dt,
    psi: wrapAngle(s.psi + dpsi),
    delta, rearIdx, frontIdx, target, t: s.t + dt,
    eRear: crossTrack(path[rearIdx], s),
    eFront: crossTrack(path[frontIdx], front)
  }
}
