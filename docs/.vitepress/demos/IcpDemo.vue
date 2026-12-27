<script setup>
import { computed, ref } from 'vue'
import { icpSteps, lidar, place, scanEllipse } from '../sim/mapping.js'
import { wrap } from '../sim/estimation.js'
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import DragPose from './DragPose.vue'
import Slider from './Slider.vue'
import { DEG, format, pathThrough } from './geometry.js'
import { CORRIDOR, ROOM } from './rooms.js'

const props = defineProps({ corridor: Boolean })
const S = 90
const [WIDTH, HEIGHT] = [540, 360]
const X = (x) => S * x
const Y = (y) => HEIGHT - S * y
const place0 = ref(props.corridor ? 'corridor' : 'room')
const FIRST = { x: 2.2, y: 1.8, psi: 0 }
const TRUE = { x: 2.9, y: 2, psi: 0.25 }
const guess = ref(props.corridor ? { x: 2.2, y: 1.7, psi: 0 } : { x: 2.2, y: 1.3, psi: -0.35 })
const step = ref(0)
const world = computed(() => (place0.value === 'room' ? { walls: ROOM, range: 8 } : { walls: CORRIDOR, range: 2.6 }))
const target = computed(() => lidar(world.value.walls, FIRST, { rays: 120, range: world.value.range }).filter((p) => p.hit).map((p) => place(FIRST, p)))
const source = computed(() => lidar(world.value.walls, TRUE, { rays: 72, range: world.value.range }).filter((p) => p.hit))
const steps = computed(() => icpSteps(target.value, source.value, guess.value))
const now = computed(() => steps.value[Math.min(step.value, steps.value.length - 1)])
const move = (pose) => { guess.value = pose; step.value = 0 }
const spread = computed(() => scanEllipse(source.value, 0.02))
const free = computed(() => {
  const { a, angle } = spread.value
  if (a < 0.5) return null
  const [c, s] = [Math.cos(angle + now.value.pose.psi), Math.sin(angle + now.value.pose.psi)]
  return [-1, 1].map((k) => [X(now.value.pose.x) + 110 * k * c, Y(now.value.pose.y) - 110 * k * s])
})
const size = (v) => (v > 1 ? 'more than 1 m' : `${format(100 * v, 1)} cm`)
const values = computed(() => {
  const p = now.value.pose
  return [
    ['Average distance of the pairs', `${format(100 * Math.sqrt(now.value.error), 1)} cm`],
    ['Error of the pose', `${format(100 * Math.hypot(p.x - TRUE.x, p.y - TRUE.y), 0)} cm, ${format(Math.abs(wrap(p.psi - TRUE.psi)) / DEG, 0)}°`],
    ['σ along the weakest direction', size(spread.value.a)]
  ]
})
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="step" label="Iteration" :text="String(Math.min(step, steps.length - 1))" :min="0" :max="40" :step="1" />
      <label class="choice">Place
        <select v-model="place0"><option value="room">Room</option><option value="corridor">Long corridor</option></select>
      </label>
    </template>
    <svg :viewBox="`-6 -6 ${WIDTH + 12} ${HEIGHT + 12}`" role="group" aria-label="Two lidar scans, and the pairs of points that the matching uses">
      <rect class="field" x="1" y="1" :width="WIDTH - 2" :height="HEIGHT - 2" />
      <path class="line muted" style="stroke-width: 1" :d="now.moved.map((p, i) => `M${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}L${X(now.pairs[i].x).toFixed(1)} ${Y(now.pairs[i].y).toFixed(1)}`).join('')" />
      <circle v-for="(p, i) in target" :key="i" class="fill-ink" :cx="X(p.x)" :cy="Y(p.y)" r="2.5" />
      <circle v-for="(p, i) in now.moved" :key="`m${i}`" class="fill-red" :cx="X(p.x)" :cy="Y(p.y)" r="2.5" />
      <template v-if="free"><Arrow v-for="(end, i) in free" :key="`a${i}`" :from="[X(now.pose.x), Y(now.pose.y)]" :to="end" color="green" /></template>
      <DragPose :model-value="now.pose" name="Pose of the second scan" color="red" :scale="S" :width="WIDTH" :height="HEIGHT" @update:model-value="move" />
    </svg>
    <template #caption>Dots: the first scan. Red: the second scan, drawn from where the car believes to be. Drag the car or its knob to choose the start, then move the iteration slider. Thin lines: each point with its nearest neighbor.<template v-if="free"> Green arrows: the direction that the scans cannot fix.</template></template>
  </Demo>
</template>

<style scoped>
.field { fill: none; stroke: var(--vp-c-divider); }
</style>
