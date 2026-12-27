import { MAP } from '../sim/search.js'

const { cols, rows } = MAP
const map = (f) => Array.from({ length: cols * rows }, (_, i) => f(i % cols, Math.floor(i / cols)))
const QUARTER = Math.PI / 2

/** Example maps for the search demos. The row 0 is at the bottom. */
export const MAPS = {
  wall: { name: 'Wall', blocked: map((c, r) => c === 11 && r < 11), start: { x: 0.8, y: 1, psi: 0 }, goal: { x: 4.8, y: 1, psi: 0 } },
  pocket: {
    name: 'Dead end', blocked: map((c, r) => (c === 15 && r > 3 && r < 12) || ((r === 3 || r === 12) && c > 7 && c < 16)),
    start: { x: 1, y: 2, psi: 0 }, goal: { x: 5, y: 2, psi: 0 }
  },
  slalom: {
    name: 'Slalom', blocked: map((c, r) => ((c === 6 || c === 18) && r < 10) || (c === 12 && r > 5)),
    start: { x: 0.6, y: 0.6, psi: QUARTER }, goal: { x: 5.3, y: 0.6, psi: -QUARTER }
  },
  parking: { name: 'Parking space', blocked: map((c, r) => r < 2 && (c < 10 || c > 13)), start: { x: 1.2, y: 1.4, psi: 0 }, goal: { x: 2.85, y: 0.25, psi: 0 } },
  empty: { name: 'Empty', blocked: map(() => false), start: { x: 0.8, y: 1, psi: 0 }, goal: { x: 4.8, y: 2.8, psi: QUARTER } }
}
