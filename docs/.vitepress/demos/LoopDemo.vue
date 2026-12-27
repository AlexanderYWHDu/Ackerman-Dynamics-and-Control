<script setup>
import { computed, ref } from 'vue'
import { chain, loopWorld, odometryEdges, optimizeGraph, place } from '../sim/mapping.js'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { DEG, format, pathThrough } from './geometry.js'

// wrong: start with a false match between the two long corridors
const props = defineProps({ wrong: Boolean })
const { walls, poses, scans } = loopWorld()
const last = poses.length - 1
const bias = ref(0.6)
const closed = ref(props.wrong)
const falseMatch = ref(props.wrong)
// A false match can pull the map far out of the building, so it needs a smaller scale
const S = computed(() => (falseMatch.value ? 22 : 27))
const X = (x) => 255 + S.value * (x - 6.3)
const Y = (y) => S.value * (11.6 - y)
const kernel = ref('none')
const LOOP = { sigma: [0.03, 0.03, 0.02], loop: true }
const RIGHT = { i: 0, j: last, z: { x: 0.1, y: 0, a: 0 }, ...LOOP }
const FALSE = { i: 5, j: 24, z: { x: 0, y: 0, a: 0 }, ...LOOP }

const odometry = computed(() => odometryEdges(poses, bias.value * DEG))
const drifted = computed(() => chain(poses[0], odometry.value))
const loops = computed(() => [...(closed.value ? [RIGHT] : []), ...(falseMatch.value ? [FALSE] : [])])
const graph = computed(() => (loops.value.length ? optimizeGraph(drifted.value, [...odometry.value, ...loops.value], falseMatch.value ? kernel.value : 'none') : { poses: drifted.value, weights: [] }))
const points = computed(() => graph.value.poses.map((p, i) => scans[i].filter((q) => q.hit).map((q) => place(p, q))).flat().map((p) => `M${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}h0`).join(''))
const error = computed(() => Math.sqrt(graph.value.poses.reduce((s, p, i) => s + (p.x - poses[i].x) ** 2 + (p.y - poses[i].y) ** 2, 0) / poses.length))
const link = ({ i, j }) => { const [p, q] = [graph.value.poses[i], graph.value.poses[j]]; return `M${X(p.x)} ${Y(p.y)}L${X(q.x)} ${Y(q.y)}` }
const values = computed(() => [
  ['Typical error of the poses', `${format(error.value, 2)} m`],
  ...(falseMatch.value ? [['Weight of the false match', format(graph.value.weights.at(-1), 3)]] : [])
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="bias" label="Heading error per step" :text="`${format(bias, 1)}°`" :min="-1.5" :max="1.5" :step="0.1" />
      <Toggle v-model="closed" label="Close the loop" />
      <Toggle v-model="falseMatch" label="Add a false match" />
      <label v-if="falseMatch" class="choice">Robust kernel
        <select v-model="kernel"><option value="none">None</option><option value="huber">Huber</option><option value="cauchy">Cauchy</option></select>
      </label>
    </template>
    <svg viewBox="0 0 510 384" role="img" aria-label="Map of a corridor around a block, drawn from the poses of the graph">
      <path class="line muted" style="stroke-width: 1" :d="walls.map(([x0, y0, x1, y1]) => `M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y1)}`).join('')" />
      <path class="points" :d="points" />
      <path class="line green" :d="pathThrough(graph.poses.map((p) => [X(p.x), Y(p.y)]))" />
      <circle v-for="(p, i) in graph.poses" :key="i" class="fill-green" :cx="X(p.x)" :cy="Y(p.y)" r="3" />
      <path v-if="closed" class="line red" :d="link(RIGHT)" />
      <path v-if="falseMatch" class="line red dashed" :d="link(FALSE)" />
      <circle v-for="k in [0, last]" :key="`k${k}`" class="line red" :cx="X(graph.poses[k].x)" :cy="Y(graph.poses[k].y)" r="7" />
    </svg>
    <template #caption>Green: the poses, one every 80 cm. Dots: the walls that the lidar saw from them. Thin lines: the true walls. Red rings: the first and the last pose, which are at almost the same place in reality.<template v-if="falseMatch"> Dashed red: the false match.</template></template>
  </Demo>
</template>

<style scoped>
.points { fill: none; stroke: var(--map-wall); stroke-width: 2.4; stroke-linecap: round; stroke-opacity: 0.55; }
</style>
