// Small helpers for the SVG figures of the notes.

/** SVG path through a list of [x, y] points. */
export const pathThrough = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')

/** Round tick values that divide [min, max] into about n parts. */
export function ticks(min, max, n = 5) {
  const raw = (max - min) / n
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * power).find((s) => s >= raw * 0.999)
  const out = []
  for (let i = Math.ceil(min / step - 1e-9); i * step <= max + 1e-9 * step; i++) out.push(Number((i * step).toPrecision(12)))
  return out
}

export const DEG = Math.PI / 180

/** Number with a real minus sign. Values that round to zero have no sign. */
export function format(value, digits = 1) {
  const text = value.toFixed(digits)
  return Number(text) === 0 ? text.replace('-', '') : text.replace('-', '\u2212')
}
