<script setup>
import { computed, ref } from 'vue'
import { pathFromCurvature } from '../sim/control.js'
import { offsetPoint } from '../sim/planning.js'
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'

const s = ref(1.6)
const d = ref(0.35)
const angle = ref(15)
const S = 125
const screen = ({ x, y }) => [20 + S * x, 325 - S * y]
const line = pathFromCurvature([[0.8, 0], [0.3, 1], [1.4, 1], [0.3, 0], [0.8, 0]], 0.02)
const total = line.at(-1).s
const along = (offset) => pathThrough(Array.from({ length: 91 }, (_, i) => screen(offsetPoint(line, (total * i) / 90, offset))))
const mesh = [-0.4, -0.2, 0.2, 0.4, 0.6].map(along).join('') + Array.from({ length: 18 }, (_, i) => pathThrough([-0.4, 0.6].map((o) => screen(offsetPoint(line, i * 0.2, o))))).join('')

const base = computed(() => offsetPoint(line, s.value, 0))
const car = computed(() => offsetPoint(line, s.value, d.value))
const tip = (p, psi, r) => { const [x, y] = screen(p); return [x + r * Math.cos(psi), y - r * Math.sin(psi)] }
const stretch = computed(() => 1 - base.value.kappa * d.value)
const values = computed(() => [
  ['Curvature of the line', `${format(base.value.kappa, 2)} 1/m`],
  ['1 − κ d', format(stretch.value, 2)],
  ['Along the line', `${format(Math.cos(angle.value * DEG) / stretch.value, 2)} m/s`],
  ['Away from the line', `${format(Math.sin(angle.value * DEG), 2)} m/s`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="s" label="Distance s" :text="`${format(s, 2)} m`" :min="0.2" :max="3.2" :step="0.05" />
      <Slider v-model="d" label="Offset d to the left" :text="`${format(d, 2)} m`" :min="-0.4" :max="0.6" :step="0.05" />
      <Slider v-model="angle" label="Heading relative to the line" :text="`${format(angle, 0)}°`" :min="-60" :max="60" :step="1" />
    </template>
    <svg viewBox="0 40 480 420" role="img" aria-label="A curved reference line with its grid of distance and offset, and a car next to it">
      <path class="line" style="stroke: var(--vp-c-divider); stroke-width: 1.2" :d="mesh" />
      <path class="line ink" :d="along(0)" />
      <path class="line red" :d="pathThrough([screen(base), screen(car)])" />
      <TopCar :transform="`translate(${screen(car)}) scale(${S} ${-S}) rotate(${car.psi / DEG + angle})`" />
      <Arrow :from="screen(base)" :to="tip(base, base.psi, 55)" color="ink" />
      <Arrow :from="screen(car)" :to="tip(car, car.psi + angle * DEG, 75)" color="green" />
      <circle class="fill-ink" :cx="screen(base)[0]" :cy="screen(base)[1]" r="4" />
      <circle class="fill-red" :cx="screen(car)[0]" :cy="screen(car)[1]" r="4" />
      <Label :x="tip(base, base.psi - 0.25, 62)[0]" :y="tip(base, base.psi - 0.25, 62)[1] + 5" math text="t" />
      <Label :x="(screen(base)[0] + screen(car)[0]) / 2 - 12" :y="(screen(base)[1] + screen(car)[1]) / 2 + 12" math text="d" color="red" />
      <Label :x="tip(car, car.psi + angle * DEG, 90)[0]" :y="tip(car, car.psi + angle * DEG, 90)[1] + 5" math text="v" color="green" />
    </svg>
    <template #caption>Thick line: the reference line. The grid has a line every 20 cm in both directions. Red: the offset d. The car drives at 1 m/s.</template>
  </Demo>
</template>
