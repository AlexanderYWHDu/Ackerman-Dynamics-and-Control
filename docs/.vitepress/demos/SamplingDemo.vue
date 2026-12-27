<script setup>
import { computed, ref } from 'vue'
import { pathFromCurvature } from '../sim/control.js'
import { derivative, offsetPoint, quintic } from '../sim/planning.js'
import { BODY } from '../sim/search.js'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'

const now = ref(0)
const boxS = ref(2.2)
const boxD = ref(0.05)
const weight = ref(3)
const S = 105
const screen = ({ x, y }) => [12 + S * x, 330 - S * y]
const line = pathFromCurvature([[0.6, 0], [0.5, 0.45], [1.6, 0.45], [0.5, -0.45], [1.2, -0.45], [0.4, 0], [0.4, 0]], 0.02)
const HORIZON = 4.6
const HALF_ROAD = 0.65
const BOX = 0.15
const FROM = 0.2
const edge = (offset) => Array.from({ length: 81 }, (_, i) => screen(offsetPoint(line, (line.at(-1).s * i) / 80, offset)))
const road = pathThrough([...edge(HALF_ROAD), ...edge(-HALF_ROAD).reverse()]) + 'Z'

const box = computed(() => offsetPoint(line, boxS.value, boxD.value))
const candidates = computed(() => {
  const out = []
  for (const end of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) {
    for (const length of [1.2, 1.8, 2.6, 3.6]) {
      const c = quintic([now.value, 0, 0], [end, 0, 0], length)
      const step = HORIZON / 92
      const points = []
      let [cost, collides] = [0, false]
      for (let i = 0; i <= 92; i++) {
        const s = i * step
        const d = s < length ? derivative(c, 0, s) : end
        const jerk = s < length ? derivative(c, 3, s) : 0
        const p = offsetPoint(line, FROM + s, d)
        cost += (0.1 * jerk ** 2 + weight.value * d ** 2) * step
        if (Math.hypot(p.x - box.value.x, p.y - box.value.y) < BOX + BODY.width / 2 + 0.05) collides = true
        points.push(p)
      }
      // Curvature from the change of direction between neighboring points
      const headings = points.slice(1).map((p, i) => Math.atan2(p.y - points[i].y, p.x - points[i].x))
      const bend = Math.max(...headings.slice(1).map((h, i) => Math.abs(h - headings[i]) / Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)))
      out.push({ end, length, cost, bad: collides || bend > 1 / BODY.rho, d: pathThrough(points.map(screen)) })
    }
  }
  return out
})
const allowed = computed(() => candidates.value.filter((c) => !c.bad))
const best = computed(() => allowed.value.reduce((a, b) => (a && a.cost <= b.cost ? a : b), null))
const car = computed(() => offsetPoint(line, FROM, now.value))
const values = computed(() => [
  ['Candidates left', `${allowed.value.length} of ${candidates.value.length}`],
  ['New offset', best.value ? `${format(best.value.end, 2)} m` : 'none, the car must brake'],
  ['Length of the change', !best.value || Math.abs(best.value.end - now.value) < 1e-6 ? 'no change' : `${format(best.value.length, 1)} m`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="boxS" label="Obstacle along the road" :text="`${format(boxS)} m`" :min="1" :max="4.6" :step="0.1" />
      <Slider v-model="boxD" label="Obstacle to the left" :text="`${format(100 * boxD, 0)} cm`" :min="-0.5" :max="0.5" :step="0.05" />
      <Slider v-model="now" label="Car to the left" :text="`${format(100 * now, 0)} cm`" :min="-0.45" :max="0.45" :step="0.05" />
      <Slider v-model="weight" label="Weight of the offset" :text="format(weight, 1)" :min="0" :max="10" :step="0.5" />
    </template>
    <svg viewBox="0 50 560 360" role="img" aria-label="A curved road with an obstacle, a fan of candidate paths and the chosen path">
      <path class="road" :d="road" />
      <path class="line muted thin dashed" :d="pathThrough(edge(0))" />
      <path v-for="(c, i) in candidates" :key="i" style="stroke-width: 1" :class="['line', c.bad ? 'red' : 'ink']" :d="c.d" />
      <path v-if="best" class="line green" style="stroke-width: 4" :d="best.d" />
      <circle class="fill-ink" :cx="screen(box)[0]" :cy="screen(box)[1]" :r="S * BOX" />
      <TopCar :transform="`translate(${screen(car)}) scale(${S} ${-S}) rotate(${car.psi / DEG})`" />
    </svg>
    <template #caption>Red: candidates that hit the obstacle or are too sharply curved. Other thin lines: allowed candidates. Green: the cheapest one.</template>
  </Demo>
</template>

<style scoped>
.road { fill: var(--vp-c-bg-soft); stroke: var(--map-wall); stroke-width: 2; }
</style>
