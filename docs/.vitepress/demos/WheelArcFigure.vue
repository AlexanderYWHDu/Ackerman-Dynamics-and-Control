<script setup>
import Demo from './Demo.vue'
import Label from './Label.vue'
import TopCar from './TopCar.vue'

const S = 330
const [CX, CY] = [90, 30]
const R = 0.62
const TURN = 0.95
// The center of rotation is at the top left. The car starts at the bottom and turns left.
const at = (r, a) => [CX + S * r * Math.sin(a), CY + S * r * Math.cos(a)]
const arc = (r) => { const [a, b] = [at(r, 0), at(r, TURN)]; return `M${a}A${S * r} ${S * r} 0 0 0 ${b}` }
const car = (a) => `translate(${at(R, a)}) scale(${S} ${-S}) rotate(${(a * 180) / Math.PI})`
</script>

<template>
  <Demo>
    <svg viewBox="0 0 480 300" role="img" aria-label="A car turning left. The right rear wheel drives a longer arc than the left one">
      <path class="line muted thin dashed" :d="`M${CX} ${CY}L${at(R + 0.1, 0)}M${CX} ${CY}L${at(R + 0.1, TURN)}`" />
      <TopCar :transform="car(0)" :steer="0.45" opacity="0.45" />
      <TopCar :transform="car(TURN)" :steer="0.45" />
      <path class="line ink" :d="arc(R - 0.1)" />
      <path class="line green" :d="arc(R)" />
      <path class="line red" :d="arc(R + 0.1)" />
      <circle class="fill-ink" :cx="CX" :cy="CY" r="4" />
      <Label :x="at(R - 0.1, 0.5)[0] - 24" :y="at(R - 0.1, 0.5)[1] - 6" math text="Δs_L" />
      <Label :x="at(R, 0.6)[0] + 6" :y="at(R, 0.6)[1] + 16" math text="Δs" color="green" />
      <Label :x="at(R + 0.1, 0.5)[0] + 22" :y="at(R + 0.1, 0.5)[1] + 18" math text="Δs_R" color="red" />
      <Label :x="CX + 26" :y="CY + 52" math text="Δψ" />
    </svg>
    <template #caption>Inner arc: the left rear wheel. Red: the right one. Green: the center of the axle.</template>
  </Demo>
</template>
