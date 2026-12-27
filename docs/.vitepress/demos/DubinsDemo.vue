<script setup>
import { computed, ref } from 'vue'
import { dubinsCandidates, pathLength, reedsShepp, samplePath } from '../sim/paths.js'
import Demo from './Demo.vue'
import DragPose from './DragPose.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { format, pathThrough } from './geometry.js'

// reverse: start with the paths that may reverse (Reeds–Shepp)
const props = defineProps({ reverse: Boolean })
const [WIDTH, HEIGHT, SCALE] = [560, 360, 100]
const start = ref(props.reverse ? { x: 2.4, y: 1.3, psi: 0 } : { x: 1.5, y: 1.2, psi: 0 })
const goal = ref(props.reverse ? { x: 2.4, y: 1.9, psi: 0 } : { x: 3.5, y: 2.2, psi: Math.PI / 2 })
const rho = ref(0.52)
const mayReverse = ref(props.reverse)
const choice = ref('shortest')

const candidates = computed(() => dubinsCandidates(start.value, goal.value, rho.value).sort((a, b) => a.length - b.length))
const shown = computed(() => (mayReverse.value ? reedsShepp(start.value, goal.value, rho.value) : candidates.value.find((c) => c.name === choice.value) ?? candidates.value[0]))
const missing = computed(() => !mayReverse.value && choice.value !== 'shortest' && shown.value.name !== choice.value)

const screen = ({ x, y }) => [SCALE * x, HEIGHT - SCALE * y]
const curve = (segments) => pathThrough(samplePath(start.value, segments, rho.value, 0.04).map(screen))
/** One line for each stretch without a change of direction */
const stretches = computed(() => {
  const out = []
  let last = null
  for (const p of samplePath(start.value, shown.value.segments, rho.value, 0.04).slice(1)) {
    if (p.direction !== out.at(-1)?.direction) out.push({ direction: p.direction, points: [last ?? screen(start.value)] })
    last = screen(p)
    out.at(-1).points.push(last)
  }
  return out
})
const cusps = computed(() => stretches.value.slice(1).map((s) => s.points[0]))
const circles = computed(() => [[start.value, shown.value.segments[0]], [goal.value, shown.value.segments.at(-1)]].filter(([, s]) => s?.turn).map(([p, s]) => screen({
  x: p.x - s.turn * rho.value * Math.sin(p.psi), y: p.y + s.turn * rho.value * Math.cos(p.psi)
})))
const meters = (v) => `${format(v, 2)} m`
const values = computed(() => [
  ['Path shown', shown.value.name || 'none needed'],
  ['Length', meters(pathLength(shown.value.segments))],
  ...(mayReverse.value ? [['Shortest without reversing', meters(candidates.value[0].length)]] : []),
  ['Straight-line distance', meters(Math.hypot(goal.value.x - start.value.x, goal.value.y - start.value.y))]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="rho" label="Turning radius" :text="meters(rho)" :min="0.3" :max="1.2" :step="0.02" />
      <label v-if="!mayReverse" class="choice">Path
        <select v-model="choice">
          <option value="shortest">Shortest</option>
          <option v-for="name in ['LSL', 'RSR', 'LSR', 'RSL', 'LRL', 'RLR']" :key="name" :value="name">{{ name }}, {{ candidates.some((c) => c.name === name) ? meters(candidates.find((c) => c.name === name).length) : 'does not exist' }}</option>
        </select>
      </label>
      <Toggle v-model="mayReverse" label="The car may reverse" />
    </template>
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="group" aria-label="Top view of a start and a goal pose with the shortest path between them">
      <rect class="field" x="1" y="1" :width="WIDTH - 2" :height="HEIGHT - 2" />
      <template v-if="!mayReverse"><path v-for="c in candidates" :key="c.name" class="line muted" style="stroke-width: 1" :d="curve(c.segments)" /></template>
      <circle v-for="([x, y], i) in circles" :key="i" class="line muted thin dashed" :cx="x" :cy="y" :r="SCALE * rho" />
      <path v-for="(s, i) in stretches" :key="i" style="stroke-width: 4" :class="['line', s.direction > 0 ? 'green' : 'red']" :d="pathThrough(s.points)" />
      <circle v-for="([x, y], i) in cusps" :key="`c${i}`" class="fill-ink" :cx="x" :cy="y" r="4" />
      <DragPose v-model="start" name="Start" :scale="SCALE" :width="WIDTH" :height="HEIGHT" />
      <DragPose v-model="goal" name="Goal" color="green" :scale="SCALE" :width="WIDTH" :height="HEIGHT" />
      <Label v-if="missing" :x="WIDTH / 2" :y="24" :text="`${choice} does not exist here. Showing the shortest path.`" color="red" />
    </svg>
    <template #caption>Drag a car to move it, and drag its knob to turn it. The green car is the goal. <template v-if="mayReverse">Green line: forward. Red line: reverse. Dots: the car stops and changes direction.</template><template v-else>Thin gray lines: the other candidates.</template></template>
  </Demo>
</template>

<style scoped>
.field { fill: none; stroke: var(--vp-c-divider); }
</style>
