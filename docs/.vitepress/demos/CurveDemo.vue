<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE } from '../sim/bicycle.js'
import { curveFeedforward, discretize, errorModel, lqr } from '../sim/control.js'
import { dot, times } from '../sim/matrix.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const DT = 0.02
const LENGTH = 10
const ENTRY = 2 // m, where the curve begins
const RAMP = 0.5 // m, over which the curvature rises
const RADIUS = 5
const speed = ref(5)
const kind = ref('none')
const model = computed(() => { const { A, B1, B2 } = errorModel(EXAMPLE, speed.value); const d = discretize(A, [B1, B2], DT); return { A: d.A, b: d.B[0], c: d.B[1] } })
const K = computed(() => lqr(model.value.A, model.value.b, [100, 0, 25, 0], 1 / (20 * DEG) ** 2).K)
const feedforward = computed(() => curveFeedforward(EXAMPLE, speed.value, 1 / RADIUS, K.value))
const share = computed(() => ({ none: 0, angle: feedforward.value.steady, full: feedforward.value.delta })[kind.value])
const run = computed(() => {
  const { A, b, c } = model.value
  let x = [0, 0, 0, 0]
  const out = []
  for (let k = 0; k * DT * speed.value <= LENGTH + 0.3; k++) {
    const s = k * DT * speed.value
    const part = Math.max(0, Math.min(1, (s - ENTRY) / RAMP))
    out.push([s, x])
    const u = part * share.value - dot(K.value, x)
    x = times(A, x).map((v, i) => v + b[i] * u + c[i] * ((part * speed.value) / RADIUS))
  }
  return out
})
const values = computed(() => {
  const [, x] = run.value.at(-1)
  return [['Offset at the end', `${format(100 * x[0])} cm`], ['Heading error at the end', `${format(x[2] / DEG)}°`], ['Sideways acceleration', `${format(speed.value ** 2 / RADIUS)} m/s²`]]
})
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <label class="choice">Feedforward
        <select v-model="kind">
          <option value="none">None</option>
          <option value="angle">Steering angle of the turn only</option>
          <option value="full">Complete formula</option>
        </select>
      </label>
      <Slider v-model="speed" label="Speed" :text="`${format(speed)} m/s`" :min="1" :max="6.5" :step="0.5" />
    </template>
    <Plot :x="[0, LENGTH]" :y="[-6, 4]" x-label="Distance (m)" y-label="Offset e₁ (cm)" label="Offset of the CG when the car enters a curve" v-slot="{ trace }">
      <path class="line green" :d="trace(run.map(([s, x]) => [s, 100 * x[0]]))" />
    </Plot>
    <Plot :x="[0, LENGTH]" :y="[-6, 4]" x-label="Distance (m)" y-label="Heading error e₂ (°)" label="Heading error when the car enters a curve" v-slot="{ trace }">
      <path class="line ink" :d="trace(run.map(([s, x]) => [s, x[2] / DEG]))" />
    </Plot>
    <template #caption>After 2 m, the straight path turns into a left curve with a radius of 5 m. A negative offset means that the car runs wide.</template>
  </Demo>
</template>
