<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { createMapPainter, readColors } from '../home/draw.js'
import { TITLE_FONT, buildTitleWorld } from '../home/titleWorld.js'
import { useAnimation } from '../home/useAnimation.js'
import { createMapper } from '../sim/mapper.js'

const STATUS = {
  mapping: 'Mapping. The odometry drifts, so the walls slowly bend.',
  closing: 'Back at the start. Scan matching closes the loop and the map straightens.',
  done: 'Map complete. The car now localizes in it.'
}

const { isDark } = useData()
const canvas = ref(null)
const status = ref('')
const { running } = useAnimation(canvas, (dt) => {
  if (!mapper) return
  mapper.advance(dt)
  render()
})

let world = null
let mapper = null
let paint = null
let colors = null
let narrow = null
let observer = null
let unmounted = false

function mapAgain() {
  if (!world) return
  mapper = createMapper(world)
  running.value = true
  render()
}

function finish() {
  for (let i = 0; i < 20000 && mapper.phase !== 'done'; i++) mapper.advance(0.05)
}

function render() {
  if (!paint || !colors) return
  const scale = (canvas.value.clientWidth / world.width) * Math.min(1.5, window.devicePixelRatio || 1)
  if (scale) paint(mapper, colors, scale)
  status.value = STATUS[mapper.phase]
}

function layout() {
  if (unmounted) return
  const isNarrow = canvas.value.parentElement.clientWidth < 720
  if (isNarrow !== narrow) {
    narrow = isNarrow
    // The other layout is another room. Someone who saw the finished map, or paused, gets a finished map again.
    const finished = mapper?.phase === 'done' || !running.value
    world = buildTitleWorld(narrow)
    canvas.value.style.setProperty('--ratio', world.width / world.height)
    paint = createMapPainter(canvas.value, world)
    mapper = createMapper(world)
    if (finished) finish()
  }
  render()
}

onMounted(async () => {
  // The letters are walls, so the font has to be there before the world is built
  try {
    await Promise.race([document.fonts.load(`800 200px ${TITLE_FONT}`), new Promise((resolve) => setTimeout(resolve, 2500))])
  } catch {
    // A fallback font still gives a readable map
  }
  if (unmounted) return
  colors = readColors(canvas.value)
  layout()
  observer = new ResizeObserver(layout)
  observer.observe(canvas.value.parentElement)
})

watch(isDark, () => {
  if (!mapper) return
  colors = readColors(canvas.value)
  render()
}, { flush: 'post' })

onBeforeUnmount(() => {
  unmounted = true
  observer?.disconnect()
})
</script>

<template>
  <div class="hero">
    <canvas ref="canvas" role="img" aria-label="A small car maps a room with a lidar. The walls in the room are the letters of the title, Ackermann Car Notes." />
    <div class="bar">
      <p>{{ status }}</p>
      <button type="button" @click="running = !running">{{ running ? 'Pause' : 'Play' }}</button>
      <button type="button" @click="mapAgain">Map again</button>
    </div>
  </div>
</template>

<style scoped>
.hero { background: var(--map-unknown); }
canvas {
  --ratio: 2;
  display: block;
  width: min(100%, calc((100svh - var(--vp-nav-height) - 190px) * var(--ratio)));
  min-width: min(100%, 720px);
  aspect-ratio: var(--ratio);
  margin: 0 auto;
}
/* The ratio of the narrow room, so that the page does not jump when the map appears */
@media (max-width: 719px) { canvas { --ratio: 1.1714; } }
.bar { display: flex; align-items: center; gap: 8px; max-width: 1200px; min-height: 48px; margin: 0 auto; padding: 0 24px 10px; color: var(--map-wall); font-size: 14px; line-height: 20px; }
.bar p { flex: 1; }
button { flex: none; padding: 3px 12px; border: 1px solid var(--map-wall); border-radius: 4px; color: var(--map-wall); font-size: 14px; }
button:hover { background: var(--map-wall); color: var(--map-unknown); }
button:focus-visible { outline: 2px solid var(--map-wall); outline-offset: 2px; }
</style>
