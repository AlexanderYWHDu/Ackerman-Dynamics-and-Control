<script setup>
import { computed, useId } from 'vue'
import { format, pathThrough, ticks } from './geometry.js'

const props = defineProps({
  x: { type: Array, required: true }, y: { type: Array, required: true },
  xLabel: { type: String, default: '' }, yLabel: { type: String, default: '' }, label: { type: String, required: true },
  width: { type: Number, default: 340 }, height: { type: Number, default: 260 },
  /** Same scale on both axes. The range that has room to spare is extended. */
  equal: Boolean
})
const clip = useId()
const LEFT = 44
const RIGHT = 10
const TOP = 28
const BOTTOM = 42

const view = computed(() => {
  let [[x0, x1], [y0, y1]] = [props.x, props.y]
  const [w, h] = [props.width - LEFT - RIGHT, props.height - TOP - BOTTOM]
  if (props.equal) {
    const unit = Math.max((x1 - x0) / w, (y1 - y0) / h)
    const [growX, growY] = [(unit * w - (x1 - x0)) / 2, (unit * h - (y1 - y0)) / 2]
    ;[x0, x1, y0, y1] = [x0 - growX, x1 + growX, y0 - growY, y1 + growY]
  }
  const X = (v) => LEFT + ((v - x0) / (x1 - x0)) * w
  const Y = (v) => TOP + ((y1 - v) / (y1 - y0)) * h
  const marks = (min, max, n) => {
    const values = ticks(min, max, n)
    const digits = Math.max(0, ...values.map((v) => (String(v).split('.')[1] ?? '').length))
    return values.map((v) => ({ v, text: format(v, digits) }))
  }
  return { X, Y, w, h, x: [x0, x1], y: [y0, y1], xTicks: marks(x0, x1, w / 55), yTicks: marks(y0, y1, h / 40) }
})
const trace = (points) => pathThrough(points.map(([a, b]) => [view.value.X(a), view.value.Y(b)]))
</script>

<template>
  <svg :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="label">
    <clipPath :id="clip"><rect :x="LEFT" :y="TOP" :width="view.w" :height="view.h" /></clipPath>
    <g class="grid">
      <line v-for="t in view.xTicks" :key="`x${t.v}`" :x1="view.X(t.v)" :x2="view.X(t.v)" :y1="TOP" :y2="TOP + view.h" :class="{ zero: t.v === 0 }" />
      <line v-for="t in view.yTicks" :key="`y${t.v}`" :y1="view.Y(t.v)" :y2="view.Y(t.v)" :x1="LEFT" :x2="LEFT + view.w" :class="{ zero: t.v === 0 }" />
    </g>
    <g class="numbers">
      <text v-for="t in view.xTicks" :key="t.v" :x="view.X(t.v)" :y="TOP + view.h + 16" text-anchor="middle">{{ t.text }}</text>
      <text v-for="t in view.yTicks" :key="t.v" :x="LEFT - 6" :y="view.Y(t.v) + 4" text-anchor="end">{{ t.text }}</text>
    </g>
    <text class="name" :x="LEFT + view.w / 2" :y="height - 6" text-anchor="middle">{{ xLabel }}</text>
    <text class="name" x="4" y="15">{{ yLabel }}</text>
    <g :clip-path="`url(#${clip})`"><slot v-bind="view" :trace="trace" /></g>
    <slot name="over" v-bind="view" :trace="trace" />
  </svg>
</template>

<style scoped>
svg { display: block; width: 100%; }
.grid line { stroke: var(--vp-c-divider); stroke-width: 1; }
.grid .zero { stroke: var(--vp-c-text-3); }
.numbers { fill: var(--vp-c-text-2); font-size: 12px; font-variant-numeric: tabular-nums; }
.name { fill: var(--vp-c-text-1); font-size: 13px; }
</style>
