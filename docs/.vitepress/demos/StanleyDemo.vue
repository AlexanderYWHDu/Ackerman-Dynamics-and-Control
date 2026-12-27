<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE } from '../sim/bicycle.js'
import { follow, pathFromCurvature } from '../sim/control.js'
import { frontAxle } from '../sim/tracking.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const LENGTH = 6
const path = pathFromCurvature([[LENGTH + 4, 0]], 0.01)
const STARTS = [0.3, 0.6, 0.9]
const gain = ref(2)
const speed = ref(1)
const lag = ref(0)
const runs = computed(() => STARTS.map((y) => follow(path, { y }, { method: 'stanley', v: speed.value, k: gain.value, ks: 0, tau: lag.value }, (1.5 * LENGTH) / speed.value, 0.01 / speed.value).map(frontAxle)))
const limit = computed(() => { const spare = lag.value - EXAMPLE.L / speed.value; return spare > 1e-9 ? 1 / spare : Infinity })
const values = computed(() => [
  ['Time constant 1/k', `${format(1 / gain.value, 2)} s`],
  ['Largest stable gain', Number.isFinite(limit.value) ? format(limit.value) : 'no limit'],
  ['Small errors', gain.value < limit.value - 1e-9 ? 'Die out' : 'Grow']
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="gain" label="Gain k" :text="`${format(gain)} 1/s`" :min="0.4" :max="10" :step="0.2" />
      <Slider v-model="speed" label="Speed v" :text="`${format(speed)} m/s`" :min="0.5" :max="4" :step="0.1" />
      <Slider v-model="lag" label="Steering lag τ" :text="`${format(lag, 2)} s`" :min="0" :max="0.5" :step="0.02" />
    </template>
    <Plot equal :width="480" :height="230" :x="[0, LENGTH]" :y="[-0.6, 1.1]" x-label="Distance along the path (m)" y-label="Front axle, y (m)" label="Front axle paths from three starting offsets" v-slot="{ trace }">
      <path class="line muted dashed" :d="trace([[0, 0], [LENGTH, 0]])" />
      <path v-for="(run, i) in runs" :key="i" class="line green" :d="trace(run.map((p) => [p.x, p.y]))" />
    </Plot>
    <template #caption>The front axle starts 30, 60 and 90 cm left of a straight path, with the car parallel to it. The steering is limited to 30°.</template>
  </Demo>
</template>
