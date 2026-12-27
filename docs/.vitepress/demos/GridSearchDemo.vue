<script setup>
import { computed, ref } from 'vue'
import { MAP, gridSearch } from '../sim/search.js'
import Demo from './Demo.vue'
import GridMap from './GridMap.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { format, pathThrough } from './geometry.js'
import { MAPS } from './maps.js'

const { cols, rows } = MAP
const SIZE = 25
const start = 5 * cols + 4
const goal = 5 * cols + 20
const name = ref('wall')
const blocked = ref(MAPS.wall.blocked)
const guided = ref(true)
const progress = ref(100)

const load = () => { blocked.value = MAPS[name.value].blocked.map((b, i) => b && i !== start && i !== goal) }
const search = computed(() => ({ guided: gridSearch({ blocked: blocked.value, start, goal }), plain: gridSearch({ blocked: blocked.value, start, goal, guided: false }) }))
const shown = computed(() => search.value[guided.value ? 'guided' : 'plain'])
const corner = (i) => [(i % cols) * SIZE, (rows - 1 - Math.floor(i / cols)) * SIZE]
const center = (i) => corner(i).map((v) => v + SIZE / 2)
const explored = computed(() => shown.value.order.slice(0, Math.max(1, Math.round((shown.value.order.length * progress.value) / 100))).map(corner))
const values = computed(() => [
  ['Path length', shown.value.path.length ? `${format(shown.value.length, 2)} m` : 'no path'],
  ['Cells visited without the estimate', String(search.value.plain.order.length)],
  ['Cells visited with the estimate', String(search.value.guided.order.length)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <label class="choice">Map
        <select v-model="name" @change="load"><option v-for="key in ['wall', 'pocket', 'slalom', 'empty']" :key="key" :value="key">{{ MAPS[key].name }}</option></select>
      </label>
      <Slider v-model="progress" label="Progress of the search" :text="`${progress}%`" :min="0" :max="100" :step="1" />
      <Toggle v-model="guided" label="Use the estimate (A*)" />
      <div><button type="button" @click="load">Reset map</button></div>
    </template>
    <GridMap v-model="blocked" :keep="[start, goal]" label="Map with obstacles, the cells visited by the search and the path found">
      <template #under><rect v-for="([x, y], i) in explored" :key="i" class="seen" :x="x" :y="y" :width="SIZE" :height="SIZE" /></template>
      <g class="top">
        <path v-if="progress === 100" class="line green" style="stroke-width: 5" :d="pathThrough(shown.path.map(center))" />
        <circle class="fill-ink" :cx="center(start)[0]" :cy="center(start)[1]" r="9" />
        <circle class="fill-green" :cx="center(goal)[0]" :cy="center(goal)[1]" r="9" />
        <Label :x="center(start)[0]" :y="center(start)[1] + 30" text="start" />
        <Label :x="center(goal)[0]" :y="center(goal)[1] + 30" text="goal" color="green" />
      </g>
    </GridMap>
    <template #caption>Draw on the map to add blocks, and draw over blocks to remove them. Red: the cells that the search has visited so far.</template>
  </Demo>
</template>

<style scoped>
.seen { fill: var(--map-laser); fill-opacity: 0.25; }
.top { pointer-events: none; }
</style>
