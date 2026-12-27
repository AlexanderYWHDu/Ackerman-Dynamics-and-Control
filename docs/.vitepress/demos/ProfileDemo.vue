<script setup>
import { computed, ref } from 'vue'
import { pathFromCurvature } from '../sim/control.js'
import { speedProfile } from '../sim/planning.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { format, pathThrough } from './geometry.js'

const side = ref(6)
const speedUp = ref(3)
const brake = ref(5)
const share = ref(false)
const passes = ref('both')
const at = ref(6)
const track = pathFromCurvature([[3, 0], [0.3, 1], [2.84, 1], [0.3, 0], [2, 0], [0.3, -0.6], [1.2, -0.6], [0.3, 0], [0.5, 0], [0.3, 0.6], [1.2, 0.6], [0.3, 0], [2.5, 0]], 0.02)
const total = track.at(-1).s
const TOP = 5
const profile = computed(() => speedProfile(track, { top: TOP, side: side.value, speedUp: speedUp.value, brake: brake.value, share: share.value }))
const shown = computed(() => ({ limit: profile.value.limit, forward: profile.value.forward, both: profile.value.v })[passes.value])
const curve = (v) => track.filter((_, i) => i % 3 === 0 || i === track.length - 1).map((p) => [p.s, v[Math.round(p.s / 0.02)]])

const S = 52
const screen = ({ x, y }) => [275 + S * x, 225 - S * y]
/** The track in short pieces, colored by speed */
const pieces = computed(() => {
  const out = []
  for (let i = 0; i + 10 < track.length; i += 10) out.push({ d: pathThrough([track[i], track[i + 5], track[i + 10]].map(screen)), share: Math.round((100 * shown.value[i + 5]) / TOP) })
  return out
})
const index = computed(() => Math.min(track.length - 1, Math.round(at.value / 0.02)))
const point = computed(() => screen(track[index.value]))
const values = computed(() => [
  ['Time after both passes', `${format(profile.value.time, 2)} s`],
  ['Speed at the dot', `${format(shown.value[index.value], 2)} m/s`],
  ['Radius at the dot', Math.abs(track[index.value].kappa) < 0.01 ? 'straight' : `${format(1 / Math.abs(track[index.value].kappa), 2)} m`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="side" label="Cornering limit" :text="`${format(side)} m/s²`" :min="1" :max="12" :step="0.5" />
      <Slider v-model="speedUp" label="Acceleration limit" :text="`${format(speedUp)} m/s²`" :min="1" :max="8" :step="0.5" />
      <Slider v-model="brake" label="Braking limit" :text="`${format(brake)} m/s²`" :min="1" :max="10" :step="0.5" />
      <Slider v-model="at" label="Dot on the track" :text="`${format(at)} m`" :min="0" :max="15" :step="0.1" />
      <label class="choice">Show the speed
        <select v-model="passes">
          <option value="limit">from the corners only</option>
          <option value="forward">after the forward pass</option>
          <option value="both">after both passes</option>
        </select>
      </label>
      <Toggle v-model="share" label="Share the grip" />
    </template>
    <svg viewBox="0 0 560 250" role="img" aria-label="Top view of the track, colored by speed">
      <path class="line ink" style="stroke-width: 12" :d="pathThrough(track.map(screen))" />
      <path v-for="(p, i) in pieces" :key="i" class="line" :d="p.d" :style="{ strokeWidth: 8, stroke: `color-mix(in srgb, var(--map-path) ${p.share}%, var(--vp-c-bg))` }" />
      <circle class="dot" :cx="point[0]" :cy="point[1]" r="7" />
    </svg>
    <Plot :x="[0, total]" :y="[0, 5.5]" x-label="distance (m)" y-label="speed (m/s)" label="Speed over distance" :width="560" :height="260">
      <template #default="{ X, Y, trace }">
        <path class="line muted dashed" :d="trace(curve(profile.limit))" />
        <path class="line green" :d="trace(curve(shown))" />
        <line class="line ink thin" :x1="X(at)" :x2="X(at)" :y1="Y(0)" :y2="Y(5.5)" />
      </template>
    </Plot>
    <template #caption>The car starts from rest on the lower straight. On the map, a stronger green means faster. Dashed: the limit from the corners and the top speed of 5 m/s.</template>
  </Demo>
</template>

<style scoped>
.dot { fill: var(--vp-c-bg); stroke: var(--map-wall); stroke-width: 3; }
</style>
