<script setup>
import { computed, ref, watch } from 'vue'
import { BODY, hybridSearch } from '../sim/search.js'
import Demo from './Demo.vue'
import DragPose from './DragPose.vue'
import GridMap from './GridMap.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import Toggle from './Toggle.vue'
import { DEG, format, pathThrough } from './geometry.js'
import { MAPS } from './maps.js'

const [WIDTH, HEIGHT, SCALE] = [600, 400, 100]
const name = ref('wall')
const blocked = ref(MAPS.wall.blocked)
const start = ref(MAPS.wall.start)
const goal = ref(MAPS.wall.goal)
const heuristic = ref('both')
const reverse = ref(true)
const progress = ref(100)

const run = () => hybridSearch({ blocked: blocked.value, start: start.value, goal: goal.value, reverse: reverse.value, heuristic: heuristic.value })
const search = ref(run())
// While something is being dragged, the last result stays. The new search starts on release.
const update = () => { search.value = run() }
watch([heuristic, reverse], update)
function load() {
  ({ blocked: blocked.value, start: start.value, goal: goal.value } = MAPS[name.value])
  update()
}

const screen = ({ x, y }) => [SCALE * x, HEIGHT - SCALE * y]
const count = computed(() => Math.max(1, Math.round((search.value.expanded.length * progress.value) / 100)))
const tree = computed(() => search.value.expanded.slice(0, count.value).map((arc) => arc.map(screen).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')).join(''))
const found = computed(() => search.value.path.length > 0)
const stretches = computed(() => {
  const out = []
  for (const [i, p] of search.value.path.entries()) {
    if (i && p.direction !== out.at(-1)?.direction) out.push({ direction: p.direction, points: [screen(search.value.path[i - 1])] })
    out.at(-1)?.points.push(screen(p))
  }
  return out
})
const length = computed(() => search.value.path.reduce((sum, p, i, all) => (i ? sum + Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) : 0), 0))
/** Outlines of the car about every 40 cm */
const ghosts = computed(() => {
  const out = []
  let since = 0
  search.value.path.forEach((p, i, all) => {
    if (i) since += Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y)
    if (since > 0.4) { out.push(p); since = 0 }
  })
  return out
})
const values = computed(() => [
  ['Path length', found.value ? `${format(length.value, 2)} m` : 'no path found'],
  ['Changes of direction', found.value ? String(Math.max(0, stretches.value.length - 1)) : 'none'],
  ['Poses tried', String(search.value.expanded.length)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <label class="choice">Map
        <select v-model="name" @change="load"><option v-for="(map, key) in MAPS" :key="key" :value="key">{{ map.name }}</option></select>
      </label>
      <label class="choice">Estimate
        <select v-model="heuristic">
          <option value="both">Larger of the two</option>
          <option value="turns">Path without obstacles</option>
          <option value="walls">Way for a point</option>
          <option value="none">None</option>
        </select>
      </label>
      <Slider v-model="progress" label="Progress of the search" :text="`${progress}%`" :min="0" :max="100" :step="1" />
      <Toggle v-model="reverse" label="The car may reverse" />
      <div><button type="button" @click="load">Reset map</button></div>
    </template>
    <GridMap v-model="blocked" label="Map with obstacles, the arcs tried by the search and the path found" @release="update">
      <g class="top">
        <path class="line muted" style="stroke-width: 1" :d="tree" />
        <template v-if="progress === 100">
          <rect v-for="(p, i) in ghosts" :key="i" class="ghost" :x="-BODY.rear" :y="-BODY.width / 2" :width="BODY.length" :height="BODY.width" rx="0.03" :transform="`translate(${screen(p)}) scale(${SCALE} ${-SCALE}) rotate(${p.psi / DEG})`" />
          <path v-for="(s, i) in stretches" :key="`s${i}`" style="stroke-width: 4" :class="['line', s.direction > 0 ? 'green' : 'red']" :d="pathThrough(s.points)" />
        </template>
        <Label v-if="!found" :x="WIDTH / 2" :y="30" :text="search.expanded.length ? 'No path found' : 'The start or the goal is too close to a wall'" color="red" />
      </g>
      <DragPose v-model="start" name="Start" :scale="SCALE" :width="WIDTH" :height="HEIGHT" @release="update" />
      <DragPose v-model="goal" name="Goal" color="green" :scale="SCALE" :width="WIDTH" :height="HEIGHT" @release="update" />
    </GridMap>
    <template #caption>Draw on the map to add or remove blocks. Drag the cars to move them, and their knobs to turn them. Thin lines: the arcs that the search has tried. Green: forward. Red: reverse.</template>
  </Demo>
</template>

<style scoped>
.top { pointer-events: none; }
.ghost { fill: none; stroke: var(--vp-c-text-2); stroke-width: 0.01; }
</style>
