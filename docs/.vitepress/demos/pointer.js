/** Position of a pointer event in the viewBox coordinates of the SVG it happened in. */
export function svgPoint(event) {
  const { target } = event
  const m = (target.ownerSVGElement ?? target).getScreenCTM()
  return [(event.clientX - m.e) / m.a, (event.clientY - m.f) / m.d]
}
