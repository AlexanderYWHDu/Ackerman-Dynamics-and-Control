<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE, criticalSpeed, lateralModel, understeer } from '../sim/bicycle.js'
import { apply, eigenvalues } from '../sim/linear.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const { L } = EXAMPLE
const STEER = 1 * DEG
const DISTANCE = 15 // m
const MAX_SLIP = 0.12 // rad, the linear tire law is far off beyond this

const speed = ref(6)
const share = ref(50) // distance from the front axle to the CG in percent of the wheelbase
const car = computed(() => ({ ...EXAMPLE, lf: (L * share.value) / 100, lr: L * (1 - share.value / 100) }))
const model = computed(() => lateralModel(car.value, speed.value))
const poles = computed(() => eigenvalues(model.value.A))

/** Response to a sudden steering step, until the distance is driven or a tire slips too much. */
const run = computed(() => {
  const { A, B } = model.value
  const v = speed.value
  const n = 4000
  const h = DISTANCE / v / n
  const f = (x) => { const [p, q] = apply(A, x); return [p + B[0] * STEER, q + B[1] * STEER] }
  const out = [{ t: 0, x: 0, y: 0, r: 0 }]
  let [x, y, psi, state, slides] = [0, 0, 0, [0, 0], false]
  for (let i = 1; i <= n && !slides; i++) {
    // Heun step for the two states, midpoint step for the pose
    const k1 = f(state)
    const k2 = f([state[0] + h * k1[0], state[1] + h * k1[1]])
    const next = [state[0] + (h / 2) * (k1[0] + k2[0]), state[1] + (h / 2) * (k1[1] + k2[1])]
    const middle = psi + (h * state[1]) / 2
    const side = (state[0] + next[0]) / 2
    x += h * (v * Math.cos(middle) - side * Math.sin(middle))
    y += h * (v * Math.sin(middle) + side * Math.cos(middle))
    psi += (h * (state[1] + next[1])) / 2
    state = next
    slides = Math.max(Math.abs(STEER - (state[0] + car.value.lf * state[1]) / v), Math.abs((state[0] - car.value.lr * state[1]) / v)) > MAX_SLIP
    if (i % 5 === 0 || slides) out.push({ t: i * h, x, y, r: state[1] })
  }
  return { points: out, slides }
})
const R = L / Math.tan(STEER)
const kinematic = Array.from({ length: 61 }, (_, i) => { const a = (DISTANCE / R) * (i / 60); return [R * Math.sin(a), R * (1 - Math.cos(a))] })
const last = computed(() => run.value.points.at(-1))
const values = computed(() => {
  const K = understeer(car.value)
  const limit = criticalSpeed(car.value)
  const kind = Math.abs(K) < 1e-4 ? 'Nearly neutral' : K > 0 ? 'Understeer' : 'Oversteer'
  return [
    ['Behavior', kind],
    ['Critical speed', Number.isFinite(limit) ? `${format(limit)} m/s` : 'none'],
    ['Now', poles.value[0].re < 0 ? 'Stable' : 'Unstable']
  ]
})
</script>

<template>
  <Demo :panels="3" :values="values">
    <template #controls>
      <Slider v-model="speed" label="Speed" :text="`${format(speed)} m/s`" :min="2" :max="12" :step="0.2" />
      <Slider v-model="share" label="CG behind the front axle" :text="`${share}% of L`" :min="35" :max="70" :step="1" />
    </template>
    <Plot :width="240" :height="230" :x="[-125, 20]" :y="[-22, 22]" x-label="Real part (1/s)" y-label="Eigenvalues" label="Eigenvalues of the lateral model" v-slot="{ X, Y, y }">
      <rect class="stable" :x="X(-125)" :y="Y(y[1])" :width="X(0) - X(-125)" :height="Y(y[0]) - Y(y[1])" />
      <g v-for="(e, i) in poles" :key="i" class="line red"><path :d="`M${X(e.re) - 6} ${Y(e.im) - 6}l12 12m0 -12l-12 12`" /></g>
    </Plot>
    <Plot :width="240" :height="230" :x="[0, 1.5]" :y="[0, 1.6]" x-label="Time (s)" y-label="Yaw rate r (rad/s)" label="Yaw rate after a steering step" v-slot="{ trace }">
      <path class="line muted dashed" :d="trace([[0, (speed / L) * Math.tan(STEER)], [1.5, (speed / L) * Math.tan(STEER)]])" />
      <path class="line green" :d="trace(run.points.map((p) => [p.t, p.r]))" />
    </Plot>
    <Plot equal :width="240" :height="230" :x="[0, 15]" :y="[-1, 11]" x-label="x (m)" y-label="Path, y (m)" label="Path after a steering step" v-slot="{ X, Y, trace }">
      <path class="line muted dashed" :d="trace(kinematic)" />
      <path class="line green" :d="trace(run.points.map((p) => [p.x, p.y]))" />
      <template v-if="run.slides">
        <circle class="fill-red" :cx="X(last.x)" :cy="Y(last.y)" r="5" />
        <Label :x="X(last.x) + (last.x < 7 ? 8 : -10)" :y="Y(last.y) - 8" :anchor="last.x < 7 ? 'start' : 'end'" text="tires slide" color="red" />
      </template>
    </Plot>
    <template #caption>
      The steering jumps to 1° and stays there. Green: the dynamic model. Dashed: the kinematic model. The red dot marks where a tire slips by more than 7°, so that the linear model no longer applies.
      The tires keep their stiffness here. On a real car, moving the CG also changes the tire loads and with them the stiffness.
    </template>
  </Demo>
</template>

<style scoped>
.stable { fill: var(--map-path); opacity: 0.12; }
</style>
