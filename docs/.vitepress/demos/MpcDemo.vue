<script setup>
import { computed, ref } from 'vue'
import { boundedMinimum, closedLoop, condensed, discretize, lqr, prediction, simpleModel } from '../sim/control.js'
import { diagonal, dot, times } from '../sim/matrix.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { DEG, format } from './geometry.js'

// The model of docs/background/linear-systems.md at 2 m/s, starting 50 cm left of a straight path.
const DT = 0.1
const STEPS = 40
const START = [0.5, 0]
const { A: Ac, B: Bc } = simpleModel(0.3, 2)
const { A, B: [b] } = discretize(Ac, [Bc], DT)
const q = [400, 0]
const r = 1 / (10 * DEG) ** 2
const { K, P } = lqr(A, b, q, r)

const limit = ref(5)
const horizon = ref(10)
const now = ref(4)
const terminal = ref(true)
const program = computed(() => ({ ...condensed(A, b, q, r, terminal.value ? P : diagonal(q), horizon.value), ...prediction(A, b, horizon.value) }))
const plan = (x) => boundedMinimum(program.value.H, times(program.value.M, x), limit.value * DEG)
const mpc = computed(() => closedLoop(A, b, START, (x) => plan(x)[0], STEPS))
const clipped = computed(() => closedLoop(A, b, START, (x) => Math.max(-limit.value * DEG, Math.min(limit.value * DEG, -dot(K, x))), STEPS))
/** What the controller expects at the chosen step. */
const expected = computed(() => {
  const { x } = mpc.value[now.value]
  const U = plan(x)
  const { F, G } = program.value
  const states = F.map((row, i) => dot(row, x) + dot(G[i], U))
  return { path: [x[0], ...U.map((_, k) => states[2 * k])], U }
})
const offsets = (run) => run.map((p, k) => [k * DT, 100 * p.x[0]])
const stairs = (inputs, first = 0) => inputs.flatMap((u, k) => [[(first + k) * DT, u / DEG], [(first + k + 1) * DT, u / DEG]])
const overshoot = (run) => `${format(Math.max(0, -100 * Math.min(...run.map((p) => p.x[0]))))} cm`
const values = computed(() => [['Overshoot, clipped LQR', overshoot(clipped.value)], ['Overshoot, MPC', overshoot(mpc.value)], ['MPC looks ahead', `${format(horizon.value * DT)} s`]])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="limit" label="Steering limit" :text="`±${format(limit)}°`" :min="3" :max="20" :step="0.5" />
      <Slider v-model="horizon" label="Horizon N" :text="`${horizon} steps`" :min="1" :max="25" :step="1" />
      <Slider v-model="now" label="Show the plan made at" :text="`${format(now * DT)} s`" :min="0" :max="25" :step="1" />
      <Toggle v-model="terminal" label="Terminal cost" />
    </template>
    <Plot :x="[0, STEPS * DT]" :y="[-40, 55]" x-label="Time (s)" y-label="Offset (cm)" label="Offset over time with clipped LQR and with MPC" v-slot="{ X, Y, trace }">
      <path class="line muted" :d="trace(offsets(clipped))" />
      <path class="line green" :d="trace(offsets(mpc))" />
      <path class="line red dashed" :d="trace(expected.path.map((y, k) => [(now + k) * DT, 100 * y]))" />
      <circle class="fill-red" :cx="X(now * DT)" :cy="Y(100 * expected.path[0])" r="5" />
    </Plot>
    <Plot :x="[0, STEPS * DT]" :y="[-22, 22]" x-label="Time (s)" y-label="Steering angle (°)" label="Steering angle over time with clipped LQR and with MPC" v-slot="{ X, Y, trace }">
      <rect class="allowed" :x="X(0)" :y="Y(limit)" :width="X(STEPS * DT) - X(0)" :height="Y(-limit) - Y(limit)" />
      <path class="line muted" :d="trace(stairs(clipped.map((p) => p.u)))" />
      <path class="line green" :d="trace(stairs(mpc.map((p) => p.u)))" />
      <path class="line red dashed" :d="trace(stairs(expected.U, now))" />
    </Plot>
    <template #caption>Gray: LQR with its command cut off at the limit. Green: MPC. Dashed red: the plan that MPC makes at the chosen moment, of which it carries out only the first step.</template>
  </Demo>
</template>

<style scoped>
.allowed { fill: var(--map-path); opacity: 0.14; }
</style>
