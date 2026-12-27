// Formulas behind the figures of the modeling chapter. Derivations: docs/modeling/. Signs: docs/reference/notation.md.

/** The example car of the notes. Close to the car in the game while its tires slip little. */
export const EXAMPLE = { L: 0.3, W: 0.2, maxSteer: Math.PI / 6, m: 3, Iz: 0.05, lf: 0.15, lr: 0.15, Cf: 180, Cr: 195 }

const G = 9.81

/** Turning radius (signed, infinite when straight) and the angles of the left and right front wheels. */
export function steeringGeometry(delta, { L, W } = EXAMPLE) {
  const t = Math.tan(delta)
  const wheel = (b) => Math.atan((L * t) / (L - b * t))
  return { R: t === 0 ? Infinity : L / t, curvature: t / L, left: wheel(W / 2), right: wheel(-W / 2) }
}

/** One step at constant speed and yaw rate: ds is the distance, dpsi the heading change. method: 'exact' | 'midpoint' | 'euler'. */
export function moveArc({ x, y, psi }, ds, dpsi, method = 'exact') {
  const half = dpsi / 2
  const chord = method === 'exact' && half !== 0 ? (ds * Math.sin(half)) / half : ds
  const direction = method === 'euler' ? psi : psi + half
  return { x: x + chord * Math.cos(direction), y: y + chord * Math.sin(direction), psi: psi + dpsi }
}

/**
 * The three moves that shift the car sideways: left arc, right arc, straight back.
 * Returns the pose and steering direction (-1, 0, 1) after a fraction u of the way.
 */
export function sidewaysShift(theta, R, u) {
  const arc = R * theta
  const back = 2 * R * Math.sin(theta)
  let left = Math.max(0, Math.min(1, u)) * (2 * arc + back)
  let pose = { x: 0, y: 0, psi: 0 }
  let steer = 0
  for (const [length, sign, turn] of [[arc, 1, 1], [arc, 1, -1], [back, -1, 0]]) {
    if (left <= 1e-12) break
    const ds = Math.min(left, length)
    pose = moveArc(pose, sign * ds, (turn * ds) / R)
    steer = turn
    left -= ds
  }
  return { ...pose, steer }
}

/** Lateral tire force of the brush model with a parabolic pressure distribution. */
export function brushForce(alpha, { C, mu, Fz }) {
  const t = Math.tan(Math.abs(alpha))
  const lambda = Math.min(1, (C * t) / (3 * mu * Fz))
  return Math.sign(alpha) * mu * Fz * (1 - (1 - lambda) ** 3)
}

/** Lateral model [vy, r]' = A [vy, r] + B delta at the speed v. */
export function lateralModel({ m, Iz, lf, lr, Cf, Cr }, v) {
  const moment = lf * Cf - lr * Cr
  return {
    A: [[-(Cf + Cr) / (m * v), -moment / (m * v) - v], [-moment / (Iz * v), -(lf * lf * Cf + lr * lr * Cr) / (Iz * v)]],
    B: [Cf / m, (lf * Cf) / Iz]
  }
}

/** Understeer gradient in rad s²/m. */
export const understeer = ({ m, lf, lr, Cf, Cr }) => (m / (lf + lr)) * (lr / Cf - lf / Cr)

/** Critical speed of an oversteering car, Infinity for the others. Rounding can make a neutral car look slightly negative. */
export function criticalSpeed(car) {
  const K = understeer(car)
  return K < -1e-9 ? Math.sqrt(-(car.lf + car.lr) / K) : Infinity
}

/** Static load on the front axle in N. */
export const frontLoad = ({ m, lf, lr }) => (m * G * lr) / (lf + lr)
