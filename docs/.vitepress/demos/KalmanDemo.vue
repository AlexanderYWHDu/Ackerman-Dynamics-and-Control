<script setup>
import { computed, ref } from 'vue'
import { fuse, gaussian, randomSource } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const moveNoise = ref(10)
const sensorNoise = ref(20)
const step = ref(1)
const STEPS = 8
/** Belief after every half step: predictions have odd, measurements even numbers */
const history = computed(() => {
  const { normal } = randomSource(12)
  const [q, r] = [(moveNoise.value / 100) ** 2, (sensorNoise.value / 100) ** 2]
  let [truth, mean, variance] = [0.5, 0.5, 0.15 ** 2]
  const out = [{ truth, mean, variance, kind: 'start' }]
  for (let k = 0; k < STEPS; k++) {
    truth += 0.5 + (moveNoise.value / 100) * normal()
    const before = { mean, variance }
    ;[mean, variance] = [mean + 0.5, variance + q]
    out.push({ truth, mean, variance, before, kind: 'predict' })
    const z = truth + (sensorNoise.value / 100) * normal()
    const predicted = { mean, variance }
    const result = fuse([mean, variance], [z, r])
    ;({ mean, variance } = result)
    out.push({ truth, mean, variance, before: predicted, z: { mean: z, variance: r }, gain: result.gain, kind: 'measure' })
  }
  return out
})
const now = computed(() => history.value[step.value])
/** The axis follows the highest curve of all steps */
const top = computed(() => Math.max(5, Math.ceil(1.05 * Math.max(...history.value.flatMap((h) => [h, ...(h.z ? [h.z] : [])]).map(({ variance }) => gaussian(0, 0, variance))))))
const curve = ({ mean, variance }) => Array.from({ length: 301 }, (_, i) => { const x = (5.5 * i) / 300; return [x, gaussian(x, mean, variance)] })
const cm = (v) => `${format(100 * v, 1)} cm`
const values = computed(() => [
  ['Estimate', `${format(now.value.mean, 2)} m`], ['σ', cm(Math.sqrt(now.value.variance))], ['True position', `${format(now.value.truth, 2)} m`],
  ['Gain K', now.value.gain === undefined ? 'no measurement' : format(now.value.gain, 2)]
])
const NAMES = { start: 'start', predict: 'after moving', measure: 'after measuring' }
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="step" label="Step" :text="step ? `${Math.ceil(step / 2)}, ${NAMES[now.kind]}` : 'start'" :min="0" :max="2 * STEPS" :step="1" />
      <Slider v-model="moveNoise" label="σ of one move" :text="`${moveNoise} cm`" :min="2" :max="40" :step="1" />
      <Slider v-model="sensorNoise" label="σ of the sensor" :text="`${sensorNoise} cm`" :min="5" :max="60" :step="1" />
    </template>
    <Plot :x="[0, 5.5]" :y="[0, top]" x-label="position along the corridor (m)" y-label="probability density (1/m)" label="Belief about the position before and after a step" :width="560" :height="280">
      <template #default="{ X, Y, trace }">
        <path v-if="now.before" class="line muted dashed" :d="trace(curve(now.before))" />
        <path v-if="now.z" class="line red" :d="trace(curve(now.z))" />
        <path class="line green" :d="trace(curve(now))" />
        <line class="line ink thin" :x1="X(now.truth)" :x2="X(now.truth)" :y1="Y(0)" :y2="Y(0.12 * top)" />
        <circle class="fill-ink" :cx="X(now.truth)" :cy="Y(0.12 * top)" r="5" />
      </template>
    </Plot>
    <template #caption>Move the step slider. Dashed: the belief before this step. Red: the measurement. Green: the belief after this step. Pin: the true position, which the filter does not know.</template>
  </Demo>
</template>
