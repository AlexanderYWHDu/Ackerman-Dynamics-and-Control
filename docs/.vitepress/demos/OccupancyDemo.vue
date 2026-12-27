<script setup>
import { computed, ref } from 'vue'
import { moveBy, randomSource } from '../sim/estimation.js'
import { addScan, lidar, probability } from '../sim/mapping.js'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'
import { MOVES, ROOM, ROUTE } from './rooms.js'

const S = 90
const CELL = 0.1
const [COLS, ROWS] = [66, 46] // the map reaches 30 cm beyond the walls
const EDGE = 0.3
const [WIDTH, HEIGHT] = [COLS * CELL * S, ROWS * CELL * S]
const X = (x) => S * (x + EDGE)
const Y = (y) => HEIGHT - S * (y + EDGE)
const count = ref(6)
const noise = ref(3)
const drift = ref(false)
// The heading of the drifting car is off by 0.9° more with every step
const believed = computed(() => (drift.value ? MOVES.reduce((path, { ds, dpsi }) => [...path, moveBy(path.at(-1), ds, dpsi + 0.9 * DEG)], [ROUTE[0]]) : ROUTE))
const cells = computed(() => {
  const random = randomSource(6)
  const grid = { cols: COLS, rows: ROWS, size: CELL, cells: new Float32Array(COLS * ROWS) }
  for (let k = 0; k < count.value; k++) {
    const scan = lidar(ROOM, ROUTE[k], { rays: 120, noise: noise.value / 100, random })
    const pose = believed.value[k]
    addScan(grid, { ...pose, x: pose.x + EDGE, y: pose.y + EDGE }, scan)
  }
  return grid.cells
})
/** One path for each of eleven gray levels, made of horizontal strips */
const levels = computed(() => {
  const out = Array.from({ length: 11 }, () => '')
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS;) {
      const level = Math.round(10 * probability(cells.value[r * COLS + c]))
      let end = c + 1
      while (end < COLS && Math.round(10 * probability(cells.value[r * COLS + end])) === level) end++
      if (level !== 5) out[level] += `M${c * CELL * S} ${HEIGHT - (r + 1) * CELL * S}h${(end - c) * CELL * S}v${CELL * S}h${-(end - c) * CELL * S}z`
      c = end
    }
  }
  return out
})
const pose = computed(() => believed.value[count.value - 1])
const walls = ROOM.map(([x0, y0, x1, y1]) => `M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y1)}`).join('')
const known = computed(() => cells.value.reduce((s, l) => s + (l !== 0), 0) / cells.value.length)
const values = computed(() => [['Cells seen so far', `${format(100 * known.value, 0)}%`], ['Cells that count as walls', String(cells.value.reduce((s, l) => s + (l > 0), 0))]])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="count" label="Scans" :text="String(count)" :min="1" :max="ROUTE.length" :step="1" />
      <Slider v-model="noise" label="Noise of the lidar" :text="`${noise} cm`" :min="0" :max="15" :step="1" />
      <Toggle v-model="drift" label="Use poses that drift" />
    </template>
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" aria-label="Grid map built from lidar scans">
      <rect class="unknown" :width="WIDTH" :height="HEIGHT" />
      <path v-for="(d, k) in levels" :key="k" :d="d" :style="{ fill: `color-mix(in srgb, var(--map-wall) ${10 * k}%, var(--vp-c-bg))` }" />
      <path class="line red" style="stroke-width: 1" :d="walls" />
      <path class="line green" :d="pathThrough(believed.slice(0, count).map((p) => [X(p.x), Y(p.y)]))" />
      <TopCar :transform="`translate(${X(pose.x)} ${Y(pose.y)}) scale(${S} ${-S}) rotate(${pose.psi / DEG})`" />
    </svg>
    <template #caption>Each cell is 10 cm wide. The stronger the wall color, the more likely the cell is occupied. The middle tone means unknown. Thin red lines: the true walls. Green: the path that the map uses.</template>
  </Demo>
</template>

<style scoped>
.unknown { fill: color-mix(in srgb, var(--map-wall) 50%, var(--vp-c-bg)); }
</style>
