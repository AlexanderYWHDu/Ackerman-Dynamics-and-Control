<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { EXAMPLE, sidewaysShift } from '../sim/bicycle.js'
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'

const R = EXAMPLE.L / Math.tan(EXAMPLE.maxSteer)
const SCALE = 280
const place = (x, y) => [70 + SCALE * x, 270 - SCALE * y]
const DURATION = 6 // s

const angle = ref(45)
const percent = ref(55)
const playing = ref(false)
let raf = 0
let last = 0

const theta = computed(() => angle.value * DEG)
const at = (u) => sidewaysShift(theta.value, R, u)
const trail = (to) => pathThrough(Array.from({ length: 121 }, (_, i) => { const p = at((to * i) / 120); return place(p.x, p.y) }))
const whole = computed(() => trail(1))
const driven = computed(() => trail(percent.value / 100))
const pose = computed(() => at(percent.value / 100))
const end = computed(() => at(1))
const carTransform = ({ x, y, psi }) => `translate(${place(x, y).join(' ')}) scale(${SCALE} ${-SCALE}) rotate(${psi / DEG})`
const values = computed(() => {
  const { steer } = pose.value
  const move = percent.value >= 100 ? 'Done' : steer > 0 ? 'Forward, full left' : steer < 0 ? 'Forward, full right' : percent.value > 0 ? 'Straight back' : 'Start'
  return [['Sideways shift', `${format(100 * end.value.y)} cm`], ['Space needed ahead', `${format(200 * R * Math.sin(theta.value), 0)} cm`], ['Now', move]]
})

function frame(now) {
  percent.value = Math.min(100, percent.value + (100 * Math.min(0.1, (now - last) / 1000)) / DURATION)
  last = now
  if (percent.value < 100 && playing.value) raf = requestAnimationFrame(frame)
  else playing.value = false
}
function toggle() {
  playing.value = !playing.value
  cancelAnimationFrame(raf)
  if (!playing.value) return
  if (percent.value >= 100) percent.value = 0
  last = performance.now()
  raf = requestAnimationFrame(frame)
}
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="angle" label="Turn of each arc θ" :text="`${angle}°`" :min="10" :max="70" :step="5" />
      <Slider v-model="percent" label="Progress" :text="`${Math.round(percent)}%`" :min="0" :max="100" :step="0.5" />
      <div><button type="button" @click="toggle">{{ playing ? 'Pause' : 'Play' }}</button></div>
    </template>
    <svg viewBox="0 16 480 310" role="img" aria-label="Top view of a car that shifts sideways with a left arc, a right arc and a straight move back">
      <path class="line muted thin dashed" :d="whole" />
      <path class="line green" :d="driven" />
      <TopCar opacity="0.3" :transform="carTransform(at(0))" />
      <Arrow :from="place(0, 0)" :to="place(end.x, end.y)" color="red" />
      <TopCar :transform="carTransform(pose)" :steer="pose.steer * EXAMPLE.maxSteer" />
    </svg>
    <template #caption>Three moves shift the car straight to its left, although no wheel ever slides sideways. Red: the total movement.</template>
  </Demo>
</template>
