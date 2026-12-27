// Collision circles, lane changes and speed profiles. Derivations: docs/planning/.
import { solve } from './matrix.js'

/** n equal circles that cover a car. centers are measured from the rear axle along the car. */
export function circles(n, { length, width, rear }) {
  return { radius: Math.hypot(length / (2 * n), width / 2), centers: Array.from({ length: n }, (_, i) => ((i + 0.5) * length) / n - rear) }
}

/** Radii of the inner side and the outer front corner when the rear axle drives a circle of radius R. */
export const sweptRadii = (R, { length, width, rear }) => ({ inner: R - width / 2, outer: Math.hypot(R + width / 2, length - rear) })

/** Polynomial of degree five through [position, velocity, acceleration] at the times 0 and T. */
export function quintic([d0, v0, a0], [d1, v1, a1], T) {
  const [c0, c1, c2] = [d0, v0, a0 / 2]
  const rest = solve(
    [[T ** 3, T ** 4, T ** 5], [3 * T ** 2, 4 * T ** 3, 5 * T ** 4], [6 * T, 12 * T ** 2, 20 * T ** 3]],
    [[d1 - c0 - c1 * T - c2 * T * T], [v1 - c1 - 2 * c2 * T], [a1 - 2 * c2]]
  )
  return [c0, c1, c2, ...rest.map(([v]) => v)]
}

/** Value of the k-th derivative of a polynomial with the coefficients c0, c1, ... */
export function derivative(coefficients, k, t) {
  return coefficients.reduceRight((sum, c, i) => {
    if (i < k) return sum
    let factor = 1
    for (let j = 0; j < k; j++) factor *= i - j
    return sum + c * factor * t ** (i - k)
  }, 0)
}

/**
 * Fastest speeds along a path given as [{ s, kappa }]. limits: { top, side, speedUp, brake } in m/s and m/s².
 * share: the tires share their grip between cornering and speeding up or braking.
 */
export function speedProfile(path, { top, side, speedUp, brake, share = false }, first = 0, last = Infinity) {
  const limit = path.map(({ kappa }) => Math.min(top, Math.sqrt(side / Math.max(1e-9, Math.abs(kappa)))))
  const left = (v, kappa) => (share ? Math.sqrt(Math.max(0, 1 - ((v * v * kappa) / side) ** 2)) : 1)
  const forward = [...limit]
  forward[0] = Math.min(limit[0], first)
  for (let i = 0; i + 1 < path.length; i++) {
    const a = speedUp * left(forward[i], path[i].kappa)
    forward[i + 1] = Math.min(limit[i + 1], Math.sqrt(forward[i] ** 2 + 2 * a * (path[i + 1].s - path[i].s)))
  }
  const v = [...forward]
  v[v.length - 1] = Math.min(v.at(-1), last)
  for (let i = path.length - 2; i >= 0; i--) {
    const a = brake * left(v[i + 1], path[i + 1].kappa)
    v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * a * (path[i + 1].s - path[i].s)))
  }
  let time = 0
  for (let i = 0; i + 1 < path.length; i++) time += (2 * (path[i + 1].s - path[i].s)) / (v[i] + v[i + 1])
  return { limit, forward, v, time }
}

/** Position at the distance s along a sampled path and d to its left. */
export function offsetPoint(path, s, d) {
  const step = path[1].s - path[0].s
  const i = Math.max(0, Math.min(path.length - 2, Math.floor(s / step)))
  const u = s / step - i
  const [p, q] = [path[i], path[i + 1]]
  const mix = (name) => p[name] + u * (q[name] - p[name])
  const psi = mix('psi')
  return { x: mix('x') - d * Math.sin(psi), y: mix('y') + d * Math.cos(psi), psi, kappa: mix('kappa') }
}
