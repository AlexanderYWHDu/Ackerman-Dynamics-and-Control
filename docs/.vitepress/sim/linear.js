// Two-state linear systems x' = A x + b u with A = [[a, b], [c, d]]. Derivations: docs/background/linear-systems.md.

/** Eigenvalues as [{ re, im }, { re, im }], the one with the larger real (or positive imaginary) part first. */
export function eigenvalues([[a, b], [c, d]]) {
  const half = (a + d) / 2
  const disc = half * half - (a * d - b * c)
  const root = Math.sqrt(Math.abs(disc))
  return disc >= 0
    ? [{ re: half + root, im: 0 }, { re: half - root, im: 0 }]
    : [{ re: half, im: root }, { re: half, im: -root }]
}

/** Matrix exponential e^(A t). */
export function expm([[a, b], [c, d]], t) {
  const half = (a + d) / 2
  const disc = half * half - (a * d - b * c)
  const w = Math.sqrt(Math.abs(disc))
  const grow = Math.exp(half * t)
  let even = 1
  let odd = t
  if (w * Math.abs(t) > 1e-6) {
    even = disc > 0 ? Math.cosh(w * t) : Math.cos(w * t)
    odd = (disc > 0 ? Math.sinh(w * t) : Math.sin(w * t)) / w
  }
  return [
    [grow * (even + odd * (a - half)), grow * odd * b],
    [grow * odd * c, grow * (even + odd * (d - half))]
  ]
}

export const apply = ([[a, b], [c, d]], [x, y]) => [a * x + b * y, c * x + d * y]

/** Steady state of x' = A x + b u for a constant u. */
export function steadyState([[a, b], [c, d]], [p, q], u) {
  const det = a * d - b * c
  return [(-(d * p - b * q) * u) / det, (-(a * q - c * p) * u) / det]
}
