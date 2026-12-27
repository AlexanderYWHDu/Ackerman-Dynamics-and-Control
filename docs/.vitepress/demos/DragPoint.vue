<script setup>
import { svgPoint } from './pointer.js'

// A point [x, y] that can be dragged or moved with the arrow keys. X, Y map to the figure and back maps [px, py] to [x, y].
const props = defineProps({
  X: { type: Function, required: true }, Y: { type: Function, required: true }, back: { type: Function, required: true },
  range: { type: Array, required: true }, step: { type: Number, default: 0.1 }, name: { type: String, required: true }, color: { type: String, default: 'ink' }, r: { type: Number, default: 7 }
})
const point = defineModel({ type: Array, required: true })
const clamp = (v, [low, high]) => Math.max(low, Math.min(high, v))
const move = (x, y) => { point.value = [clamp(x, props.range[0]), clamp(y, props.range[1])] }
let held = false
function grab(event) { held = true; event.currentTarget.setPointerCapture(event.pointerId) }
function drag(event) { if (held) move(...props.back(svgPoint(event))) }
function key(event) {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
  if (!step) return
  event.preventDefault()
  move(point.value[0] + step[0] * props.step, point.value[1] + step[1] * props.step)
}
</script>

<template>
  <g class="grip" tabindex="0" role="button" :aria-label="`${name}: move with the arrow keys`" @pointerdown="grab" @pointermove="drag" @pointerup="held = false" @pointercancel="held = false" @keydown="key">
    <circle class="touch" :cx="X(point[0])" :cy="Y(point[1])" r="16" />
    <circle :class="`fill-${color}`" :cx="X(point[0])" :cy="Y(point[1])" :r="r" />
  </g>
</template>

<style scoped>
.grip { cursor: grab; touch-action: none; outline: none; }
.grip:active { cursor: grabbing; }
.touch { fill: transparent; }
.grip:focus-visible .touch { stroke: var(--vp-c-brand-1); stroke-width: 2; }
</style>
