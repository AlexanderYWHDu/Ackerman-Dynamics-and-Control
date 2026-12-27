<script setup>
import { ref } from 'vue'
import { MAP } from '../sim/search.js'
import { svgPoint } from './pointer.js'

// Map of square blocks. Draw with the pointer, or move the cursor with the arrow keys and press space.
const props = defineProps({ label: { type: String, required: true }, /** Cells that must stay free */ keep: { type: Array, default: () => [] } })
const blocked = defineModel({ type: Array, required: true })
const emit = defineEmits(['release'])
const { cols, rows } = MAP
const SIZE = 25
const cursor = ref(null)

// blocked changes only with the next rendering, so all cells of one stroke are collected in one array
function paint(cells, value, map = blocked.value) {
  const change = new Set(cells.filter((cell) => cell >= 0 && !props.keep.includes(cell)))
  return (blocked.value = map.map((b, i) => (change.has(i) ? value : b)))
}
let brush = null // { value, x, y, map } while drawing
const cellAt = (x, y) => {
  const [c, r] = [Math.floor(x / SIZE), rows - 1 - Math.floor(y / SIZE)]
  return c >= 0 && r >= 0 && c < cols && r < rows ? r * cols + c : -1
}
function press(event) {
  const [x, y] = svgPoint(event)
  const cell = cellAt(x, y)
  if (cell < 0) return
  event.currentTarget.setPointerCapture(event.pointerId)
  const value = !blocked.value[cell]
  brush = { value, x, y, map: paint([cell], value) }
}
function move(event) {
  if (!brush) return
  const [x, y] = svgPoint(event)
  const n = Math.ceil(Math.hypot(x - brush.x, y - brush.y) / 8)
  const cells = Array.from({ length: n }, (_, i) => cellAt(brush.x + ((x - brush.x) * (i + 1)) / n, brush.y + ((y - brush.y) * (i + 1)) / n))
  brush = { value: brush.value, x, y, map: paint(cells, brush.value, brush.map) }
}
function lift() {
  if (!brush) return
  brush = null
  emit('release')
}
function key(event) {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
  const [c, r] = cursor.value
  if (step) cursor.value = [Math.max(0, Math.min(cols - 1, c + step[0])), Math.max(0, Math.min(rows - 1, r + step[1]))]
  else if (event.key === ' ') { paint([r * cols + c], !blocked.value[r * cols + c]); emit('release') }
  else return
  event.preventDefault()
}
function focus(event) { if (event.currentTarget.matches(':focus-visible')) cursor.value = [cols / 2, rows / 2] }
</script>

<template>
  <svg :viewBox="`0 0 ${cols * SIZE} ${rows * SIZE}`" role="group" :aria-label="label">
    <rect class="ground" :width="cols * SIZE" :height="rows * SIZE" />
    <slot name="under" />
    <path class="mesh" :d="Array.from({ length: cols - 1 }, (_, i) => `M${(i + 1) * SIZE} 0V${rows * SIZE}`).join('') + Array.from({ length: rows - 1 }, (_, i) => `M0 ${(i + 1) * SIZE}H${cols * SIZE}`).join('')" />
    <template v-for="(b, i) in blocked" :key="i">
      <rect v-if="b" class="block" :x="(i % cols) * SIZE" :y="(rows - 1 - Math.floor(i / cols)) * SIZE" :width="SIZE" :height="SIZE" />
    </template>
    <rect
      class="canvas" tabindex="0" role="button" aria-label="Draw obstacles: move with the arrow keys, press space to add or remove a block"
      :width="cols * SIZE" :height="rows * SIZE"
      @pointerdown="press" @pointermove="move" @pointerup="lift" @pointercancel="lift" @keydown="cursor && key($event)" @focus="focus" @blur="cursor = null"
    />
    <rect v-if="cursor" class="cursor" :x="cursor[0] * SIZE" :y="(rows - 1 - cursor[1]) * SIZE" :width="SIZE" :height="SIZE" />
    <slot />
  </svg>
</template>

<style scoped>
.ground { fill: var(--vp-c-bg); stroke: var(--map-wall); stroke-width: 3; }
.mesh { fill: none; stroke: var(--vp-c-divider); stroke-width: 1; }
.block { fill: var(--map-wall); }
.canvas { fill: transparent; cursor: crosshair; touch-action: none; outline: none; }
.cursor { fill: none; stroke: var(--vp-c-brand-1); stroke-width: 3; }
</style>
