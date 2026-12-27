<script setup>
import { computed, ref } from 'vue'
import { fitLine } from '../sim/estimation.js'
import Demo from './Demo.vue'
import DragPoint from './DragPoint.vue'
import Plot from './Plot.vue'
import Toggle from './Toggle.vue'
import { format } from './geometry.js'

const first = [[0.5, 0.8], [1.5, 1.1], [2.5, 1.9], [3.5, 2.2], [4.5, 2.9], [5.5, 3.3]]
const points = ref(first)
const robust = ref(false)
const fit = computed(() => fitLine(points.value, robust.value ? 0.3 : Infinity))
const at = (x) => fit.value.m * x + fit.value.c
const residuals = computed(() => points.value.map(([x, y]) => y - at(x)))
const [WIDTH, HEIGHT] = [500, 340]
// The inverse of the mapping in Plot.vue, for the ranges below
const back = ([px, py]) => [((px - 44) / (WIDTH - 54)) * 6, 5 - ((py - 28) / (HEIGHT - 70)) * 5.5]
const values = computed(() => [
  ['Line', `y = ${format(fit.value.m, 2)} x ${fit.value.c < 0 ? '−' : '+'} ${format(Math.abs(fit.value.c), 2)}`],
  ['Sum of squares', `${format(residuals.value.reduce((s, r) => s + r * r, 0), 2)} m²`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Toggle v-model="robust" label="Limit the pull of far points" />
      <div><button type="button" @click="points = first">Reset points</button></div>
    </template>
    <Plot :x="[0, 6]" :y="[-0.5, 5]" x-label="x (m)" y-label="y (m)" label="Six points that can be moved and the line that fits them best" :width="WIDTH" :height="HEIGHT">
      <template #default="{ X, Y, trace }">
        <path class="line red" :d="points.map(([x, y]) => trace([[x, y], [x, at(x)]])).join('')" />
        <path class="line green" :d="trace([[0, at(0)], [6, at(6)]])" />
        <DragPoint v-for="(p, i) in points" :key="i" :model-value="p" :X="X" :Y="Y" :back="back" :range="[[0.1, 5.9], [-0.3, 4.8]]" :name="`Point ${i + 1}`" @update:model-value="(v) => { points = points.map((q, k) => (k === i ? v : q)) }" />
      </template>
    </Plot>
    <template #caption>Drag the points. Green: the best line. Red: the residuals.</template>
  </Demo>
</template>
