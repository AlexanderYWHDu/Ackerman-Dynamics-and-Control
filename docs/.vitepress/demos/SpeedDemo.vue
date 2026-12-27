<script setup>
import { computed, ref } from 'vue'
import { MOTOR, speedLoop } from '../sim/control.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { format } from './geometry.js'

const TIME = 3
const Kp = ref(0.75)
const Ki = ref(2.5)
const target = ref(1)
const unwind = ref(false)
const run = computed(() => speedLoop({
  Kp: Kp.value, Ki: Ki.value, target: () => target.value, unwind: unwind.value && Kp.value > 0 ? Ki.value / Kp.value : 0, time: TIME, dt: 0.002
}).filter((_, i) => i % 5 === 0))
const values = computed(() => {
  const { K, T } = MOTOR
  const zeta = (1 + K * Kp.value) / (2 * Math.sqrt(K * Ki.value * T))
  const top = Math.max(...run.value.map((p) => p.v))
  return [
    ['Damping ratio ζ', Ki.value > 0 ? format(zeta, 2) : 'no oscillation possible'],
    ['Overshoot', `${format(Math.max(0, 100 * (top / target.value - 1)))}%`],
    ['Error after 3 s', `${format(target.value - run.value.at(-1).v, 2)} m/s`]
  ]
})
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="Kp" label="Proportional gain Kp" :text="format(Kp, 2)" :min="0.05" :max="3" :step="0.05" />
      <Slider v-model="Ki" label="Integral gain Ki" :text="format(Ki)" :min="0" :max="15" :step="0.5" />
      <Slider v-model="target" label="Target speed" :text="`${format(target)} m/s`" :min="0.5" :max="3.8" :step="0.1" />
      <Toggle v-model="unwind" label="Anti-windup" />
    </template>
    <Plot :x="[0, TIME]" :y="[0, 1.5 * target]" x-label="Time (s)" y-label="Speed v (m/s)" label="Speed after a step of the target speed" v-slot="{ trace }">
      <path class="line muted dashed" :d="trace([[0, target], [TIME, target]])" />
      <path class="line green" :d="trace(run.map((p) => [p.t, p.v]))" />
    </Plot>
    <Plot :x="[0, TIME]" :y="[-1.2, 3]" x-label="Time (s)" y-label="Motor command u" label="Motor command after a step of the target speed" v-slot="{ trace }">
      <path class="line muted thin" :d="trace([[0, 1], [TIME, 1]]) + trace([[0, -1], [TIME, -1]])" />
      <path class="line red thin dashed" :d="trace(run.map((p) => [p.t, p.wanted]))" />
      <path class="line red" :d="trace(run.map((p) => [p.t, p.u]))" />
    </Plot>
    <template #caption>
      The example motor starts from rest. Right: the command that the controller asks for (dashed) and the one that the motor gets (solid). The gray lines are the limits ±1.
    </template>
  </Demo>
</template>
