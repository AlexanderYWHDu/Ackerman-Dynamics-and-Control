<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { CAR, figureEight, initialState, step } from '../sim/tracking.js'

const canvas = ref(null)
const running = ref(true)
const params = reactive({ method: 'pp', v: 1, lookahead: 0.6, k: 2, tau: 0 })
const stats = reactive({ rear: 0, front: 0, delta: 0 })

const DT = 0.01
const path = figureEight()
let state = initialState(path)
let trail = []
let raf = 0
let last = 0
let acc = 0

function reset() {
  state = initialState(path)
  trail = []
  acc = 0
  draw()
}

function frame(now) {
  acc += running.value ? Math.min((now - last) / 1000, 0.1) : 0
  last = now
  while (acc >= DT) {
    state = step(path, state, params, DT)
    trail.push([state.x, state.y])
    acc -= DT
  }
  if (trail.length > 1500) trail = trail.slice(-1500)
  draw()
  raf = requestAnimationFrame(frame)
}

function draw() {
  const el = canvas.value
  if (!el) return
  stats.rear = state.eRear * 100
  stats.front = state.eFront * 100
  stats.delta = (state.delta * 180) / Math.PI

  const dpr = window.devicePixelRatio || 1
  const w = el.clientWidth
  const h = el.clientHeight
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
  }
  const css = getComputedStyle(el)
  const color = (name) => css.getPropertyValue(name).trim()
  const c = el.getContext('2d')
  const scale = Math.min(w / 7.2, h / 4)
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  // Switch to world coordinates in meters with y pointing up
  c.translate(w / 2, h / 2)
  c.scale(scale, -scale)
  const px = 1 / scale

  c.strokeStyle = color('--vp-c-text-3')
  c.lineWidth = 1.5 * px
  c.setLineDash([6 * px, 5 * px])
  c.beginPath()
  path.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
  c.closePath()
  c.stroke()
  c.setLineDash([])

  c.strokeStyle = color('--vp-c-brand-1')
  c.lineWidth = 2 * px
  c.beginPath()
  trail.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()

  drawCar(c, color('--vp-c-text-1'), color('--vp-c-bg'), px)

  // Drawn after the car, because Stanley's target point lies under the car body
  c.fillStyle = color('--vp-c-danger-1')
  c.beginPath()
  c.arc(state.target.x, state.target.y, 4 * px, 0, 2 * Math.PI)
  c.fill()
}

function drawCar(c, ink, fill, px) {
  const { L, W } = CAR
  c.save()
  c.translate(state.x, state.y)
  c.rotate(state.psi)
  c.strokeStyle = ink
  c.fillStyle = fill
  c.lineWidth = 1.5 * px
  c.beginPath()
  c.rect(-0.07, -W / 2, L + 0.14, W)
  c.fill()
  c.stroke()
  c.fillStyle = ink
  // Each front wheel gets its own Ackermann angle; y is the lateral wheel position
  const t = Math.tan(state.delta)
  for (const y of [-W / 2, W / 2]) {
    for (const [x, a] of [[0, 0], [L, Math.atan((L * t) / (L - y * t))]]) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.fillRect(-0.05, -0.02, 0.1, 0.04)
      c.restore()
    }
  }
  c.restore()
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) running.value = false
  last = performance.now()
  raf = requestAnimationFrame(frame)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div class="sim">
    <canvas ref="canvas" role="img" aria-label="Top view of the car following a figure-eight path" />
    <p class="legend">Dashed: reference path. Green: rear-axle trail. Red dot: controller target point.</p>
    <dl class="stats">
      <div><dt>Rear cross-track error</dt><dd>{{ stats.rear.toFixed(1) }} cm</dd></div>
      <div><dt>Front cross-track error</dt><dd>{{ stats.front.toFixed(1) }} cm</dd></div>
      <div><dt>Steering angle</dt><dd>{{ stats.delta.toFixed(1) }}°</dd></div>
    </dl>
    <div class="controls">
      <label>Controller
        <select v-model="params.method">
          <option value="pp">Pure Pursuit</option>
          <option value="stanley">Stanley</option>
        </select>
      </label>
      <label>Speed {{ params.v.toFixed(1) }} m/s
        <input v-model.number="params.v" type="range" min="0.2" max="3" step="0.1">
      </label>
      <label v-if="params.method === 'pp'">Lookahead {{ params.lookahead.toFixed(2) }} m
        <input v-model.number="params.lookahead" type="range" min="0.1" max="1.5" step="0.05">
      </label>
      <label v-else>Gain k {{ params.k.toFixed(1) }}
        <input v-model.number="params.k" type="range" min="0.2" max="10" step="0.2">
      </label>
      <label>Steering time constant {{ params.tau.toFixed(2) }} s
        <input v-model.number="params.tau" type="range" min="0" max="0.5" step="0.02">
      </label>
    </div>
    <div class="buttons">
      <button type="button" @click="running = !running">{{ running ? 'Pause' : 'Run' }}</button>
      <button type="button" @click="reset">Restart</button>
    </div>
  </div>
</template>

<style scoped>
.sim { margin: 24px 0; padding: 16px; border: 1px solid var(--vp-c-divider); border-radius: 8px; }
canvas { display: block; width: 100%; aspect-ratio: 9 / 5; }
.legend { margin: 8px 0 16px; font-size: 13px; line-height: 1.6; color: var(--vp-c-text-2); }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 0 0 16px; }
.stats dt { font-size: 13px; font-weight: 400; color: var(--vp-c-text-2); }
.stats dd { margin: 0; font-size: 18px; font-variant-numeric: tabular-nums; }
.controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.controls label { display: grid; gap: 6px; font-size: 14px; }
.controls input { width: 100%; accent-color: var(--vp-c-brand-1); }
.controls select, .buttons button { padding: 5px 12px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); font-size: 14px; }
.buttons { display: flex; gap: 8px; margin-top: 16px; }
.buttons button:hover { border-color: var(--vp-c-brand-1); }
</style>
