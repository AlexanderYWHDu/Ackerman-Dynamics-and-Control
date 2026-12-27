import { moveBy } from '../sim/estimation.js'
import { box } from '../sim/mapping.js'

// Room of 6 m by 4 m for the SLAM demos, with a cabinet at the top and a crate at the bottom
const BLOCKS = [[3.2, 2.7, 4.3, 4], [1.3, 0, 2.1, 0.7]]
export const SIZE = [6, 4]
export const ROOM = [...box(0, 0, 6, 4), ...BLOCKS.flatMap((b) => box(...b))]
/** Whether a car can stand at this point */
export const isFloor = (x, y, edge = 0.1) => x > edge && y > edge && x < 6 - edge && y < 4 - edge && !BLOCKS.some(([x0, y0, x1, y1]) => x > x0 - edge && x < x1 + edge && y > y0 - edge && y < y1 + edge)

/** Straight corridor whose ends are out of sight */
export const CORRIDOR = [[-30, 1.2, 40, 1.2], [-30, 2.8, 40, 2.8]]

/** Drive through the room in steps of 25 cm: along the room, then to the left */
export const MOVES = [...Array(14).fill(0), ...Array(5).fill(Math.PI / 10), ...Array(4).fill(0)].map((dpsi) => ({ ds: 0.25, dpsi }))
export const ROUTE = MOVES.reduce((path, { ds, dpsi }) => [...path, moveBy(path.at(-1), ds, dpsi)], [{ x: 0.7, y: 1.6, psi: 0 }])
