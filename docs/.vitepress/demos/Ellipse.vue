<script setup>
import { computed } from 'vue'
import { ellipse } from '../sim/estimation.js'
import { pathThrough } from './geometry.js'

// Ellipse of a 2x2 covariance matrix around at, k standard deviations large
const props = defineProps({
  X: { type: Function, required: true }, Y: { type: Function, required: true }, at: { type: Array, required: true }, cov: { type: Array, required: true },
  k: { type: Number, default: 2 }, color: { type: String, default: 'green' }
})
const path = computed(() => {
  const { a, b, angle } = ellipse(props.cov)
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return pathThrough(Array.from({ length: 61 }, (_, i) => {
    const t = (2 * Math.PI * i) / 60
    const [u, v] = [props.k * a * Math.cos(t), props.k * b * Math.sin(t)]
    return [props.X(props.at[0] + c * u - s * v), props.Y(props.at[1] + s * u + c * v)]
  }))
})
</script>

<template>
  <path :class="['line', color]" :d="path" />
</template>
