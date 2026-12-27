# Search Around Obstacles

<script setup>
import GridSearchDemo from '../.vitepress/demos/GridSearchDemo.vue'
import CirclesDemo from '../.vitepress/demos/CirclesDemo.vue'
import SweepDemo from '../.vitepress/demos/SweepDemo.vue'
import HybridDemo from '../.vitepress/demos/HybridDemo.vue'
</script>

The [shortest paths](./) of the last page ignore obstacles. With walls in the way, there is no formula for the shortest path. The computer has to try out many ways, and the art is to try as few as possible.

This page starts with a point that moves on a grid. Then it gives the point the size of a car, and finally the steering of a car.

## Search on a grid

Divide the floor into square cells. A cell is either free or blocked. From a free cell you can step to its eight neighbors. A straight step has the length of one cell, and a diagonal step is $\sqrt2$ times as long. It is not allowed if it cuts the corner of a blocked cell. What is the shortest way from the start to the goal?

### Dijkstra: always continue from the nearest cell

Spread out from the start like water. Keep a list of cells that have been reached but not visited yet. For each of them, store $g$, the length of the best way found so far. Then repeat:

1. Take the cell with the smallest $g$ from the list, and visit it.
2. For each free neighbor, compute the length of the way through this cell. If it is new or shorter than the known one, store it, and remember which cell it came from.

Stop when the goal is visited. Then follow the stored cells back from the goal to the start.

This is **Dijkstra's algorithm**. It finds the shortest way, because the cells are visited in the order of their distance. Any way through a cell that is still waiting is at least as long.

Its weakness is that it spreads in all directions, even away from the goal.

### A\*: also look at what is left {#a-star}

The remedy is to add an estimate $h$ of the way that is still left. **A\*** works like Dijkstra, but takes the cell with the smallest sum

$$
f=g+h
$$

A simple estimate is the straight distance to the goal. It is called the **heuristic**.

::: tip Example
The goal is 4 m to the right. A cell 1 m to the right of the start has $f=1+3=4$. A cell 1 m to the left has $f=1+5=6$. Dijkstra treats them the same, since both have $g=1$. A\* visits the left one only if every way with $f<6$ has failed.
:::

<GridSearchDemo />

On an empty map, A\* visits 17 cells and Dijkstra 299. With the wall, it is 111 and 310. The dead end shows the limits of the estimate. The straight line leads into it, so A\* visits many cells inside before the way around looks better. It needs 84 cells in total, instead of 17 on the empty map.

### The estimate must not be too large {#the-estimate-must-not-be-too-large}

Can the estimate lead A\* to a wrong answer? Yes, if it is larger than the true rest. Then a cell on the best way looks worse than it is, and may never be visited.

If $h$ is never larger than the true rest $h^*$, the result is the shortest way. To see why, let A\* arrive at the goal with the length $C$. Suppose there was a shorter way with the length $C^*<C$. One of its cells is still waiting in the list. For this cell,

$$
f=g+h\le g+h^*=C^*<C
$$

So its $f$ is smaller than $C$, and A\* would have taken it before the goal. This contradicts the assumption.

::: details Visiting every cell only once
The argument assumes that the waiting cell has its best $g$. If each cell is visited only once, this needs a slightly stronger condition: the estimate must not drop by more than the length of the step,

$$
h(a)\le \text{length}(a,b)+h(b)
$$

An estimate with this property is called **consistent**. Straight distances always have it, because the direct way from $a$ to the goal is not longer than the detour through $b$.
:::

An estimate that is a little too small only costs time. With $h=0$, A\* becomes Dijkstra. The best estimate is therefore the largest one that is still safe.

## Space for the car {#collision-checking}

A car is not a point. Before a pose can be used, the planner has to know whether the car would touch anything there. It asks this question many thousand times, so the answer must be fast.

### Covering the car with circles

For a circle, the question is easy. It is free if the distance from its center to the nearest obstacle is at least its radius. These distances can be computed once for the whole map and stored in a table, called a **distance map**. Each question is then a single lookup.

A car is not a circle, but a few circles cover it. Cut the box around the car, with the length $\ell$ and the width $w$, into $n$ equal pieces. Draw a circle through the four corners of each piece:

$$
r=\sqrt{\Big(\frac{\ell}{2n}\Big)^2+\Big(\frac w2\Big)^2}
$$

<CirclesDemo />

The circles cover the whole box, so a collision is never missed. The price is some extra space. To the left and right, the circles reach out by $r-w/2$, so a gap that is only just wide enough for the car is rejected. With more circles this becomes smaller, but each pose needs more lookups. At the front and rear, the circles reach out by $r-\ell/(2n)$, which is never more than $w/2$.

::: tip Example
The box of the example car is 42 cm by 24 cm. One circle needs $r=24.2$ cm, which is 12.2 cm too much on the left and right. With three circles, $r=13.9$ cm and only 1.9 cm are lost there. At the front and rear it is 6.9 cm.
:::

### Space needed in a turn

A car needs more space in a turn than on a straight. You may know this from a truck whose rear wheels cut the corner. How wide is the strip that the car covers?

The whole car rotates about the [instantaneous center of rotation](../modeling/kinematics#turning-radius-and-curvature) (ICR), which lies on the line of the rear axle. Every point of the car moves on a circle about it. So we only need the nearest and the farthest point.

<SweepDemo />

- **Nearest:** the inner side of the car at the rear axle. Its distance from the ICR is $R$ minus half the width.
- **Farthest:** the outer front corner. Seen from the ICR, it is $R+w/2$ to the side and $a_f$ ahead, where $a_f$ is the distance from the rear axle to the front bumper.

$$
R_{in}=R-\frac w2,\qquad R_{out}=\sqrt{\Big(R+\frac w2\Big)^2+a_f^2}
$$

The outer rear corner is closer than the front one as long as the car is shorter behind the axle than in front of it.

::: tip Example
At full steering, $R=52$ cm. With $w=24$ cm and $a_f=36$ cm, $R_{in}=40$ cm and $R_{out}=73$ cm. The strip is 33 cm wide, 9 cm more than the car.
:::

This is why a path that is clear for the rear axle can still end with the front corner in a wall. The circles catch it, because they move with the car.

## Hybrid A\* {#hybrid-a}

The path from a grid has sharp corners, and it does not know about the heading. A car cannot follow it. **Hybrid A\*** repairs this with two changes to A\*.

**Nodes are poses.** The search runs over $(x,y,\psi)$, so the cells become three-dimensional: a square on the floor together with a range of headings. In the demo, a cell is 16 cm wide and covers $15°$.

**Steps are arcs.** From a pose, the car does not jump to the center of the next cell. It drives a short arc with the steering to the left, straight or to the right, forward or in reverse. The [exact arc formula](../modeling/kinematics#exact-solution-over-one-step) gives the new pose. This pose is stored as it is, without rounding it to the cell. So all arcs fit together, and the car can drive the result, apart from the [jumps in the steering](./#making-the-path-drivable).

The cells are only used to forget duplicates. When a cell has been visited once, other poses in the same cell are dropped. Without this rule, the number of poses would grow without end.

<HybridDemo />

### Two estimates {#two-estimates}

A good estimate matters even more here, because there are far more cells. There are two natural choices. Each one ignores a part of the problem:

- $h_1$, **the path without obstacles.** This is the length of the Reeds–Shepp or Dubins path to the goal. It knows how a car steers, but not where the walls are.
- $h_2$, **the way for a point.** This is the shortest way around the obstacles for a point that can move in any direction. Run Dijkstra once, backward from the goal, and you have it for all cells. It knows the walls, but not how a car steers.

Neither can be too large. The real path has to respect both the walls and the steering. If you remove one of these rules, all the old paths are still allowed and new ones are added, so the shortest one can only get shorter. Since both are safe, the larger one is safe too, and it is the better estimate:

$$
h=\max(h_1,h_2)\le h^*
$$

The number of poses tried shows the effect. These are the values for three maps of the demo, with reversing allowed:

| Estimate | Wall | Dead end | Parking space |
| --- | --- | --- | --- |
| None | 6356 | 5711 | 6342 |
| Way for a point, $h_2$ | 793 | 644 | 1690 |
| Path without obstacles, $h_1$ | 1024 | 1464 | 857 |
| Larger of the two | 360 | 310 | 857 |

In front of walls, $h_2$ is the better one. For parking, the heading at the goal is what makes it difficult, and only $h_1$ knows about it.

::: details A grid distance can be slightly too large
The way for a point is computed on a grid with eight neighbors. A path in a direction between two of the eight has to zigzag. In the worst case, at $22.5°$, it is $1/\cos22.5°=1.08$ times as long as the straight line. The estimate is then up to 8% too large, and the argument above does not hold exactly. The demo multiplies the grid distance by $0.92$ and subtracts one cell to be safe. Many programs accept the small error instead.
:::

### Practical details {#hybrid-details}

- **Length of the arcs.** An arc must leave its cell. Otherwise the new pose falls into the cell that has just been visited, and is dropped. The demo uses 25 cm, a little more than the diagonal of a cell.
- **The last piece.** The arcs almost never hit the goal exactly. So from each visited pose, the planner also tries the shortest path of the [last page](./). If it is free of collisions, it is one possible way to finish. It goes into the list with its full cost, and the search ends when no waiting pose has a smaller $f$. On the empty map, with the larger of the two estimates, the first try is already the result.
- **Prices.** A path with many changes of direction is slow, even if it is short. So add a price to $g$ for reversing and for each change of direction. Some planners also charge for steering, to get calmer paths. The estimates stay valid, because prices only make the real cost larger. In the demo, a meter in reverse counts as 1.5 m, and each change of direction as 0.3 m.
- **Smoothing.** The result uses only three steering angles, so it often swings a little from side to side. Usually an optimization step then pulls the path smooth, and keeps it away from the walls.

::: info Not always the shortest path
Hybrid A\* keeps one pose for each cell and drops all others, even if one of them would have led to a better path. So it does not guarantee the shortest path, even with a correct estimate. It can also miss a solution in a very narrow space. Smaller cells help, but take more time. In practice, the paths are good.
:::
