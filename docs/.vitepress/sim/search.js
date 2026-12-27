// Grid A* and Hybrid A* on a small map of square blocks. Derivations: docs/planning/search.md.
import { circles } from './planning.js'
import { drive, dubins, reedsShepp, samplePath } from './paths.js'

export const MAP = { cols: 24, rows: 16, block: 0.25 } // 6 m x 4 m
/** Example car with its wheels and bumpers. rear is the distance from the rear axle to the rear end. */
export const BODY = { length: 0.42, width: 0.24, rear: 0.06, rho: 0.3 / Math.tan(Math.PI / 6) }

const { floor, hypot, round, SQRT2 } = Math

/** Priority queue: pop() returns the value with the lowest key. */
export class Heap {
  items = []
  push(key, value) {
    const a = this.items
    let i = a.push({ key, value }) - 1
    while (i > 0 && a[(i - 1) >> 1].key > a[i].key) { const p = (i - 1) >> 1; [a[i], a[p]] = [a[p], a[i]]; i = p }
  }
  pop() {
    const a = this.items
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      for (let i = 0; ;) {
        let c = 2 * i + 1
        if (c >= a.length) break
        if (c + 1 < a.length && a[c + 1].key < a[c].key) c++
        if (a[i].key <= a[c].key) break
        ;[a[i], a[c]] = [a[c], a[i]]
        i = c
      }
    }
    return top?.value
  }
}

/** Free neighbors of a cell as [index, distance in cells]. Diagonal moves must not cut a blocked corner. */
function neighbors(i, cols, rows, free) {
  const [c, r] = [i % cols, floor(i / cols)]
  const ok = (dc, dr) => c + dc >= 0 && c + dc < cols && r + dr >= 0 && r + dr < rows && free(i + dc + dr * cols)
  const out = []
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(dc, dr)) out.push([i + dc + dr * cols, 1])
  for (const [dc, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (ok(dc, dr) && ok(dc, 0) && ok(0, dr)) out.push([i + dc + dr * cols, SQRT2])
  return out
}

/** A* on the blocks. guided: use the straight distance to the goal as heuristic. Returns the cells in the order of the search, and the path. */
export function gridSearch({ blocked, start, goal, guided = true }, { cols, rows, block } = MAP) {
  const rest = (i) => (guided ? hypot((i % cols) - (goal % cols), floor(i / cols) - floor(goal / cols)) : 0)
  const cost = new Map([[start, 0]])
  const parent = new Map()
  const done = new Set()
  const open = new Heap()
  open.push(rest(start), start)
  while (open.items.length) {
    const i = open.pop()
    if (done.has(i)) continue
    done.add(i)
    if (i === goal) break
    for (const [j, d] of neighbors(i, cols, rows, (k) => !blocked[k])) {
      const g = cost.get(i) + d
      if (g < (cost.get(j) ?? Infinity) - 1e-9) { cost.set(j, g); parent.set(j, i); open.push(g + rest(j), j) }
    }
  }
  const path = []
  if (done.has(goal)) for (let i = goal; i !== undefined; i = parent.get(i)) path.unshift(i)
  return { order: [...done], path, length: path.length ? cost.get(goal) * block : Infinity }
}

/**
 * Distance to the nearest block or to the edge of the map, looked up in a table with 2.5 cm cells.
 * Reduced by half a cell diagonal, so it is never too large.
 */
export function distanceField(blocked, { cols, rows, block } = MAP) {
  const size = 0.025
  const [w, h] = [cols * block, rows * block]
  const [nx, ny] = [round(w / size), round(h / size)]
  const boxes = []
  blocked.forEach((b, i) => { if (b) boxes.push([(i % cols) * block, floor(i / cols) * block]) })
  const table = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = [(i + 0.5) * size, (j + 0.5) * size]
      let best = Math.min(x, y, w - x, h - y) ** 2
      for (const [bx, by] of boxes) {
        const dx = Math.max(bx - x, 0, x - bx - block)
        const dy = Math.max(by - y, 0, y - by - block)
        const d = dx * dx + dy * dy
        if (d < best) best = d
      }
      table[j * nx + i] = Math.sqrt(best)
    }
  }
  return (x, y) => {
    const [i, j] = [floor(x / size), floor(y / size)]
    return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : table[j * nx + i] - (size * SQRT2) / 2
  }
}

const { radius: RADIUS, centers } = circles(3, BODY)
/** Whether the car in this pose stays clear of all blocks. */
export function isFree(distance, { x, y, psi }) {
  const [c, s] = [Math.cos(psi), Math.sin(psi)]
  return centers.every((a) => distance(x + a * c, y + a * s) >= RADIUS)
}

/** Shortest way for a point to the goal, from every cell of a fine grid. A grid path can be 8% too long, hence the factor. */
function wayAround(distance, goal, { cols, rows, block } = MAP) {
  const size = block / 2
  const [nx, ny] = [cols * 2, rows * 2]
  const center = (i) => [((i % nx) + 0.5) * size, (floor(i / nx) + 0.5) * size]
  const free = Array.from({ length: nx * ny }, (_, i) => distance(...center(i)) > 0)
  const at = ({ x, y }) => floor(y / size) * nx + floor(x / size)
  const cost = new Float64Array(nx * ny).fill(Infinity)
  const open = new Heap()
  cost[at(goal)] = 0
  open.push(0, at(goal))
  while (open.items.length) {
    const i = open.pop()
    for (const [j, d] of neighbors(i, nx, ny, (k) => free[k])) {
      const g = cost[i] + d * size
      if (g < cost[j] - 1e-9) { cost[j] = g; open.push(g, j) }
    }
  }
  return (p) => Math.max(0, 0.92 * cost[at(p)] - size)
}

const MOVE = 0.25 // m, longer than the diagonal of a cell
const CELL = 0.16
const HEADINGS = 24
const REVERSE = 1.5 // cost of a meter in reverse
const SWITCH = 0.3 // cost of a change of direction, in meters

/**
 * Hybrid A*. heuristic: 'both', 'turns' (shortest path without obstacles), 'walls' (shortest way for a point) or 'none'.
 * Returns the arcs in the order of the search, and the path as poses. Every pose has a direction, 1 or -1.
 */
export function hybridSearch({ blocked, start, goal, reverse = true, heuristic = 'both', maxNodes = 12000 }) {
  const { rho } = BODY
  const distance = distanceField(blocked)
  const connect = (p) => (reverse ? reedsShepp : dubins)(p, goal, rho)
  const around = wayAround(distance, goal)
  const rest = (p) => Math.max(heuristic === 'both' || heuristic === 'turns' ? connect(p).length : 0, heuristic === 'both' || heuristic === 'walls' ? around(p) : 0)
  const key = ({ x, y, psi }) => {
    const h = round((psi / (2 * Math.PI)) * HEADINGS)
    return `${floor(x / CELL)},${floor(y / CELL)},${((h % HEADINGS) + HEADINGS) % HEADINGS}`
  }
  const price = (direction, length, before) => length * (direction < 0 ? REVERSE : 1) + (before && before !== direction ? SWITCH : 0)
  const expanded = []
  const done = new Set()
  const open = new Heap()
  const result = (node) => {
    const path = []
    for (let n = node; n; n = n.parent) path.unshift(...(n.parent ? n.poses.slice(1) : n.poses))
    return { expanded, path, cost: node?.cost ?? Infinity }
  }
  if (!isFree(distance, start) || !isFree(distance, goal)) return result(null)
  open.push(0, { pose: start, cost: 0, direction: 0, parent: null, poses: [{ ...start, direction: 1 }] })
  while (open.items.length && expanded.length < maxNodes) {
    const node = open.pop()
    if (node.arrived) return result(node)
    const id = key(node.pose)
    if (done.has(id)) continue
    done.add(id)
    expanded.push(node.poses)

    // Try to finish with the shortest path that ignores the obstacles
    const shot = connect(node.pose)
    const poses = samplePath(node.pose, shot.segments, rho, 0.04)
    if (poses.every((p) => isFree(distance, p))) {
      let [cost, direction] = [node.cost, node.direction]
      for (const { length } of shot.segments) { cost += price(Math.sign(length), Math.abs(length), direction); direction = Math.sign(length) }
      open.push(cost, { cost, parent: node, poses, arrived: true })
    }

    for (const direction of reverse ? [1, -1] : [1]) {
      for (const turn of [0, 1, -1]) {
        const arc = [0, 1, 2, 3, 4].map((i) => ({ ...drive(node.pose, turn, (direction * MOVE * i) / 4, rho), direction }))
        const pose = arc[4]
        if (done.has(key(pose)) || !arc.every((p) => isFree(distance, p))) continue
        const cost = node.cost + price(direction, MOVE, node.direction)
        const h = rest(pose)
        if (h < Infinity) open.push(cost + h, { pose, cost, direction, parent: node, poses: arc })
      }
    }
  }
  return result(null)
}
