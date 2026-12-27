<script setup>
import { computed } from 'vue'
import { EXAMPLE, steeringGeometry } from '../sim/bicycle.js'

// Top view of the example car in meters, drawn with its rear-axle center at the origin and x forward.
const props = defineProps({ steer: { type: Number, default: 0 } })
const { L, W } = EXAMPLE
const wheels = computed(() => {
  const { left, right } = steeringGeometry(props.steer)
  return [[0, W / 2, 0], [0, -W / 2, 0], [L, W / 2, left], [L, -W / 2, right]]
})
</script>

<template>
  <g>
    <rect class="shell" x="-0.06" :y="-W / 2 + 0.03" :width="L + 0.12" :height="W - 0.06" rx="0.025" />
    <g v-for="([x, y, a], i) in wheels" :key="i" :transform="`translate(${x} ${y}) rotate(${(a * 180) / Math.PI})`">
      <rect class="wheel" x="-0.045" y="-0.018" width="0.09" height="0.036" rx="0.006" />
    </g>
  </g>
</template>

<style scoped>
.shell { fill: var(--vp-c-bg-soft); stroke: var(--map-wall); stroke-width: 0.006; }
.wheel { fill: var(--map-wall); }
</style>
