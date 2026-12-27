<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const speed = ref(2)
const rate = ref(5)
const { L, maxSteer } = EXAMPLE
const top = Math.tan(maxSteer) / L
const STEP = 0.005

/** Path with the curvature kappa(s), starting at (x, 0) with heading 0 */
function integrate(kappa, x, length) {
  const out = [{ s: x, x, y: 0, psi: 0, kappa: kappa(0) }]
  for (let i = 0; i * STEP < length; i++) {
    const p = out.at(-1)
    const k = kappa((i + 0.5) * STEP)
    const middle = p.psi + (k * STEP) / 2
    out.push({ s: p.s + STEP, x: p.x + STEP * Math.cos(middle), y: p.y + STEP * Math.sin(middle), psi: p.psi + k * STEP, kappa: k })
  }
  return out
}
const arc = Math.PI / 2 / top
const planned = integrate((s) => (s < arc ? top : 0), 0, arc + 0.9)

/** The servo turns with constant speed to full steering, and back again from the distance arc on */
const driven = computed(() => {
  const ramp = (s) => (rate.value * Math.max(0, s)) / speed.value
  return integrate((s) => Math.tan(s < arc ? Math.min(maxSteer, ramp(s)) : Math.max(0, Math.min(maxSteer, ramp(arc)) - ramp(s - arc))) / L, 0, arc + 1.5)
})
const transition = computed(() => (top * speed.value * L) / rate.value)
const smooth = computed(() => {
  const t = transition.value
  const kappa = (s) => top * Math.max(0, Math.min(1, s / t, (arc + t - s) / t))
  // A turn by 90° between the same two straight lines
  const reach = integrate(kappa, 0, arc + t).at(-1).x
  return integrate(kappa, 1 / top - reach, arc + t + 0.7)
})
const steps = [[-0.6, 0], [0, 0], [0, top], [arc, top], [arc, 0], [1.6, 0]]
const lead = (path) => [[-0.6, 0], ...path.map((p) => [p.s, p.kappa])]
const track = (path) => [[-0.6, 0], ...path.map((p) => [p.x, p.y])]
const values = computed(() => [
  ['Length of each transition', `${format(100 * transition.value, 0)} cm`],
  ['Red path beside the plan at y = 1 m', `${format(100 * (driven.value.find((p) => p.y >= 1).x - 1 / top), 0)} cm`]
])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="speed" label="Speed" :text="`${format(speed)} m/s`" :min="0.5" :max="4" :step="0.1" />
      <Slider v-model="rate" label="Speed of the servo" :text="`${format(rate / DEG, 0)}°/s`" :min="3" :max="10" :step="0.5" />
    </template>
    <Plot :x="[-0.6, 1.1]" :y="[-0.1, 1.3]" x-label="x (m)" y-label="y (m)" equal label="Top view of a corner: planned arc, driven path and path with clothoids">
      <template #default="{ trace }">
        <path class="line muted dashed" :d="trace(track(planned))" />
        <path class="line red" :d="trace(track(driven))" />
        <path class="line green" :d="trace(track(smooth))" />
      </template>
    </Plot>
    <Plot :x="[-0.6, 1.6]" :y="[0, 2.2]" x-label="distance (m)" y-label="curvature (1/m)" label="Curvature over distance for the three paths">
      <template #default="{ trace }">
        <path class="line muted dashed" :d="trace(steps)" />
        <path class="line red" :d="trace(lead(driven))" />
        <path class="line green" :d="trace(lead(smooth))" />
      </template>
    </Plot>
    <template #caption>Dashed: straight line, arc, straight line. Red: what the car drives when the servo starts to turn at the beginning of the arc. Green: a path with clothoids that starts to turn earlier.</template>
  </Demo>
</template>
