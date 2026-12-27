// Compact Hybrid A* for the home page. Each move is an arc the car can drive. See docs/planning/search.md.

const MOVE = 0.9 // length of one arc
const STEPS = 5 // poses stored per arc
const CELL = 0.6
const HEADINGS = 16
const REACHED = 0.7
const MAX_EXPANSIONS = 5000

/**
 * Returns { expanded, path }. expanded lists the arcs in search order, each as an array of poses.
 * path is the list of poses to the goal, empty if there is none.
 */
export function hybridAstar({ blocked, start, goal, maxCurvature }) {
  const toGoal = (p) => Math.hypot(goal.x - p.x, goal.y - p.y)
  const cell = (p) => {
    const heading = Math.round((p.a / (2 * Math.PI)) * HEADINGS)
    return `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)},${((heading % HEADINGS) + HEADINGS) % HEADINGS}`
  }
  const open = [{ pose: start, cost: 0, total: toGoal(start), parent: null, arc: [start] }]
  const closed = new Set()
  const expanded = []

  while (open.length && expanded.length < MAX_EXPANSIONS) {
    let best = 0
    for (let i = 1; i < open.length; i++) if (open[i].total < open[best].total) best = i
    const [node] = open.splice(best, 1)
    const key = cell(node.pose)
    if (closed.has(key)) continue
    closed.add(key)
    if (node.parent) expanded.push(node.arc)
    if (toGoal(node.pose) < REACHED) {
      const path = []
      for (let n = node; n; n = n.parent) path.unshift(...(n.parent ? n.arc.slice(1) : n.arc))
      return { expanded, path }
    }
    for (const kappa of [-maxCurvature, 0, maxCurvature]) {
      const arc = drive(node.pose, kappa)
      if (arc.some((p) => blocked(p.x, p.y))) continue
      const pose = arc[STEPS]
      const cost = node.cost + MOVE + (kappa ? 0.08 : 0)
      open.push({ pose, cost, total: cost + toGoal(pose), parent: node, arc })
    }
  }
  return { expanded, path: [] }
}

function drive(from, kappa) {
  const arc = [from]
  const ds = MOVE / STEPS
  for (let i = 0; i < STEPS; i++) {
    const p = arc[i]
    const mid = p.a + (kappa * ds) / 2
    arc.push({ x: p.x + ds * Math.cos(mid), y: p.y + ds * Math.sin(mid), a: p.a + kappa * ds })
  }
  return arc
}
