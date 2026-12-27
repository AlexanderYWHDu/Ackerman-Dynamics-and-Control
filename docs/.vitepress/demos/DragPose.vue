<script setup>
import { computed, ref } from 'vue'
import TopCar from './TopCar.vue'
import { DEG } from './geometry.js'
import { svgPoint } from './pointer.js'

// A car that can be dragged, with a knob in front that turns it. Near the edge, the knob moves to the back. The arrow keys do the same.
// The world has its origin in the lower left corner of the figure.
const props = defineProps({
  scale: { type: Number, required: true }, width: { type: Number, required: true }, height: { type: Number, required: true },
  name: { type: String, required: true }, color: { type: String, default: 'ink' }
})
const pose = defineModel({ type: Object, required: true })
const emit = defineEmits(['release'])
const EDGE = 0.2
const held = ref('')
let side = 1
/** Position of the knob in meters from the rear axle. It does not change sides while it is held. */
const knob = computed(() => {
  const [x, y] = [pose.value.x + 0.52 * Math.cos(pose.value.psi), pose.value.y + 0.52 * Math.sin(pose.value.psi)]
  const inside = x > 0.05 && y > 0.05 && x < props.width / props.scale - 0.05 && y < props.height / props.scale - 0.05
  if (held.value !== 'knob') side = inside ? 1 : -1
  return side > 0 ? 0.52 : -0.22
})

const limit = (v, max) => Math.max(EDGE, Math.min(max / props.scale - EDGE, v))
const place = (x, y) => { pose.value = { ...pose.value, x: limit(x, props.width), y: limit(y, props.height) } }
const turnTo = (degrees) => { pose.value = { ...pose.value, psi: (((degrees + 540) % 360) - 180) * DEG } }

let grip = [0, 0]
const world = (event) => { const [x, y] = svgPoint(event); return [x / props.scale, (props.height - y) / props.scale] }
function grab(event, part) {
  held.value = part
  event.currentTarget.setPointerCapture(event.pointerId)
  const [x, y] = world(event)
  grip = [pose.value.x - x, pose.value.y - y]
}
function drag(event) {
  if (!held.value) return
  const [x, y] = world(event)
  if (held.value === 'car') place(x + grip[0], y + grip[1])
  else turnTo(Math.round(Math.atan2(side * (y - pose.value.y), side * (x - pose.value.x)) / DEG / 5) * 5)
}
function release() {
  if (!held.value) return
  held.value = ''
  emit('release')
}
function key(event, part) {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
  if (!step) return
  event.preventDefault()
  if (part === 'car') place(pose.value.x + 0.05 * step[0], pose.value.y + 0.05 * step[1])
  else turnTo(Math.round(pose.value.psi / DEG) + 5 * (step[1] - step[0]))
  emit('release')
}
const events = (part) => ({
  pointerdown: (e) => { e.stopPropagation(); grab(e, part) }, pointermove: drag, pointerup: release, pointercancel: release, keydown: (e) => key(e, part)
})
</script>

<template>
  <g :class="['pose', `pose-${color}`]" :transform="`translate(${scale * pose.x} ${height - scale * pose.y}) scale(${scale} ${-scale}) rotate(${pose.psi / DEG})`">
    <line class="stem" :x1="knob > 0 ? 0.36 : -0.06" y1="0" :x2="knob" y2="0" />
    <g class="grip" tabindex="0" role="button" :aria-label="`${name}: move with the arrow keys`" v-on="events('car')">
      <rect class="touch" x="-0.14" y="-0.2" width="0.54" height="0.4" rx="0.05" />
      <TopCar />
    </g>
    <g class="grip" tabindex="0" role="button" :aria-label="`${name}: turn with the arrow keys`" v-on="events('knob')">
      <circle class="touch" :cx="knob" cy="0" r="0.13" />
      <circle class="knob" :cx="knob" cy="0" r="0.05" />
    </g>
  </g>
</template>

<style scoped>
.pose-ink { color: var(--map-wall); }
.pose-red { color: var(--map-laser); }
.pose-green { color: var(--map-path); }
.stem { stroke: currentColor; stroke-width: 0.02; }
.knob { fill: currentColor; }
.pose :deep(.shell) { stroke: currentColor; stroke-width: 0.02; }
.grip { cursor: grab; touch-action: none; outline: none; }
.grip:active { cursor: grabbing; }
.touch { fill: transparent; }
.grip:focus-visible .touch { stroke: var(--vp-c-brand-1); stroke-width: 0.02; }
</style>
