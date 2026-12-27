<script setup>
import { computed } from 'vue'

const props = defineProps({
  from: { type: Array, required: true }, to: { type: Array, required: true },
  color: { type: String, default: 'ink' }, width: { type: Number, default: 2.5 }
})
const head = computed(() => {
  const [x, y] = props.to
  const [dx, dy] = [x - props.from[0], y - props.from[1]]
  const length = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / length, dy / length]
  const size = Math.min(length, 5 + 2 * props.width)
  const [bx, by] = [x - size * ux, y - size * uy]
  const half = 0.42 * size
  return { base: [bx, by], points: `${x},${y} ${bx - half * uy},${by + half * ux} ${bx + half * uy},${by - half * ux}` }
})
</script>

<template>
  <g :class="['arrow', `arrow-${color}`]">
    <line :x1="from[0]" :y1="from[1]" :x2="head.base[0]" :y2="head.base[1]" :stroke-width="width" />
    <polygon :points="head.points" />
  </g>
</template>

<style scoped>
.arrow line { stroke: currentColor; }
.arrow polygon { fill: currentColor; }
.arrow-ink { color: var(--map-wall); }
.arrow-red { color: var(--map-laser); }
.arrow-green { color: var(--map-path); }
.arrow-muted { color: var(--vp-c-text-3); }
</style>
