<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE } from '../sim/bicycle.js'
import { closedLoop, discretize, errorModel, lqr } from '../sim/control.js'
import { dot } from '../sim/matrix.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const DT = 0.02
const TIME = 1.6
const offset = ref(10) // cm
const steering = ref(20) // degrees
const speed = ref(2)
const model = computed(() => { const { A, B1 } = errorModel(EXAMPLE, speed.value); const d = discretize(A, [B1], DT); return { A: d.A, b: d.B[0] } })
const K = computed(() => lqr(model.value.A, model.value.b, [1 / (offset.value / 100) ** 2, 0, 1 / 0.2 ** 2, 0], 1 / (steering.value * DEG) ** 2).K)
const run = computed(() => closedLoop(model.value.A, model.value.b, [0.1, 0, 0, 0], (x) => -dot(K.value, x), Math.round(TIME / DT)))
const values = computed(() => {
  const late = run.value.findLastIndex((p) => Math.abs(p.x[0]) > 0.01)
  return [
    ['Gains k₁ and k₃', `${format(K.value[0], 2)} rad/m, ${format(K.value[2], 2)}`],
    ['Largest steering angle', `${format(Math.max(...run.value.map((p) => Math.abs(p.u))) / DEG, 0)}°`],
    ['Within 1 cm after', late < run.value.length - 1 ? `${format((late + 1) * DT, 2)} s` : `more than ${format(TIME)} s`]
  ]
})
/** The command is held during each step. */
const stairs = computed(() => run.value.slice(0, -1).flatMap((p, k) => [[k * DT, p.u / DEG], [(k + 1) * DT, p.u / DEG]]))
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="offset" label="Acceptable offset" :text="`${offset} cm`" :min="2" :max="40" :step="1" />
      <Slider v-model="steering" label="Acceptable steering angle" :text="`${steering}°`" :min="2" :max="40" :step="1" />
      <Slider v-model="speed" label="Speed" :text="`${format(speed)} m/s`" :min="1" :max="8" :step="0.5" />
    </template>
    <Plot :x="[0, TIME]" :y="[-3, 11]" x-label="Time (s)" y-label="Offset e₁ (cm)" label="Offset over time" v-slot="{ trace }">
      <path class="line green" :d="trace(run.map((p, k) => [k * DT, 100 * p.x[0]]))" />
    </Plot>
    <Plot :x="[0, TIME]" :y="[-40, 20]" x-label="Time (s)" y-label="Steering angle δ (°)" label="Steering angle over time" v-slot="{ trace }">
      <path class="line red" :d="trace(stairs)" />
    </Plot>
    <template #caption>The example car starts 10 cm left of a straight path. The acceptable heading error is 0.2 rad. LQR knows no steering limit, so commands beyond 30° would be cut off on the real car.</template>
  </Demo>
</template>
