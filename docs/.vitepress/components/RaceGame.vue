<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowReactive, shallowRef, watch } from 'vue'
import { useData } from 'vitepress'
import CodeEditor from './CodeEditor.vue'
import { drawScene, drawTrack } from '../game/draw.js'
import { runInWorker } from '../game/runInWorker.js'
import { loadTrack, saveTrack } from '../game/storage.js'
import { runLap } from '../sim/driver.js'
import { keyboardControls } from '../sim/keyboard.js'
import { OPPONENTS } from '../sim/opponents.js'
import { TICK, newRace, stepRace } from '../sim/race.js'
import { STARTER_CODE } from '../sim/starter.js'
import { TRACKS } from '../sim/track.js'

const COLORS = { manual: '#ff5fa8', code: '#3fd0f7', bronze: '#d6925a', silver: '#d3dade', gold: '#f2c230' }
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
}
const COUNTDOWN = 3 // s

const { isDark } = useData()
const stage = ref(null)
const canvas = ref(null)
const track = shallowRef(TRACKS[0])
const draft = ref(STARTER_CODE)
const best = shallowReactive({ manual: null, code: null })
const opponents = shallowRef([])
const visible = reactive({ manual: true, code: true, bronze: true, silver: false, gold: false })
const canDrive = ref(true)
const canSave = ref(true)

// 'idle' | 'computing' | 'running' | 'paused' | 'done'. A running lap starts with a countdown, where time is negative.
const mode = ref('idle')
const hud = reactive({ time: 0, speed: 0, notice: '' })
const lap = shallowRef(null) // the last lap: { kind, status, time, record }
const output = shallowRef({ logs: [], error: null })
// While a code lap plays, the table still shows the time from before it: { time } or null
const before = shallowRef(null)
const runKey = ref('Ctrl')

let session = null // the lap on screen: { kind, frames, time, race, controls, ghosts, result }
let job = null
let storage = null
let raf = 0
let last = 0
let background = null
let backgroundKey = ''
let saveTimer = 0
const keys = { up: false, down: false, left: false, right: false }

const rows = computed(() => {
  const all = [
    { id: 'manual', name: 'You', time: best.manual?.time },
    { id: 'code', name: 'Your code', time: before.value ? before.value.time : best.code?.time },
    ...OPPONENTS.map(({ id, name }) => ({ id, name, time: opponents.value.find((o) => o.id === id)?.time }))
  ]
  return all.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity))
})

const seconds = (t) => t.toFixed(2)

function gapText(time) {
  if (!time || !lap.value?.time) return ''
  const gap = time - lap.value.time
  if (Math.abs(gap) < 0.005) return 'same time'
  return `${seconds(Math.abs(gap))} s ${gap > 0 ? 'slower' : 'faster'}`
}

const resultText = computed(() => {
  if (mode.value !== 'done' || !lap.value) return ''
  const { kind, status, time, record } = lap.value
  if (status === 'error') return 'Your code stopped with an error'
  if (status === 'dnf') return 'No lap after 90 seconds'
  return `${kind === 'manual' ? 'You' : 'Your code'}: ${seconds(time)} s${record ? ', a new best' : ''}`
})

// --- Tracks and saved data ---

function save() {
  clearTimeout(saveTimer)
  saveTimer = 0
  // Another tab may have saved a faster lap in the meantime
  const stored = loadTrack(storage, track.value.id)
  for (const kind of ['manual', 'code']) {
    if (stored[kind] && !(best[kind]?.time <= stored[kind].time)) best[kind] = stored[kind]
  }
  canSave.value = saveTrack(storage, track.value.id, { draft: draft.value, manual: best.manual, code: best.code })
}

function selectTrack(next) {
  if (saveTimer) save()
  stop()
  track.value = next
  const saved = loadTrack(storage, next.id)
  draft.value = saved.draft ?? STARTER_CODE
  best.manual = saved.manual
  best.code = saved.code
  output.value = { logs: [], error: null }
  lap.value = null
  opponents.value = OPPONENTS.map((o) => ({ id: o.id, ...runLap(next, o.create(next.id)) }))
}

function edit(text) {
  draft.value = text
  clearTimeout(saveTimer)
  saveTimer = setTimeout(save, 400)
}

function resetCode() {
  if (draft.value === STARTER_CODE || window.confirm('Replace your code for this track with the starter code?')) edit(STARTER_CODE)
}

function loadBest() {
  const { source } = best.code
  if (draft.value === source || window.confirm('Replace your current code with the code of your best lap?')) edit(source)
}

// --- Laps ---

function stop() {
  job?.cancel()
  job = null
  session = null
  before.value = null
  releaseKeys()
  hud.time = 0
  hud.speed = 0
  hud.notice = ''
  mode.value = 'idle'
}

function begin(kind, frames, extra) {
  // The ghosts are fixed here, so that a new record does not replace a car on screen
  const laps = [['manual', best.manual], ['code', best.code], ...opponents.value.map((o) => [o.id, o])]
  // Running the best code again would only put a second car on top of the first
  const ghosts = laps.filter(([id, l]) => l && !(id === 'code' && l.source === extra.result?.source))
    .map(([id, l]) => ({ id, frames: l.frames }))
  session = { kind, frames, ghosts, ...extra }
  lap.value = null
  mode.value = 'running'
  stage.value.scrollIntoView({ block: 'nearest' })
}

function drive() {
  stop()
  const race = newRace(track.value)
  begin('manual', race.frames, { race, controls: { steer: 0, throttle: 0 }, time: -COUNTDOWN })
  stage.value.focus()
}

function resume() {
  mode.value = 'running'
  stage.value.focus()
}

async function runCode() {
  stop()
  const source = draft.value
  output.value = { logs: [], error: null }
  mode.value = 'computing'
  const current = (job = runInWorker(source, track.value.id))
  const result = await current.promise
  if (job !== current) return
  job = null
  output.value = { logs: result.logs, error: result.error }
  if (result.frames.length < 2) {
    mode.value = 'idle'
    return
  }
  const previous = { time: best.code?.time }
  begin('code', result.frames, { result: { ...result, source }, time: 0 })
  // Saved now, so that the lap counts even if the player does not watch it to the end
  session.record = keepRecord('code', { time: result.time, frames: result.frames, source }, result.status)
  before.value = previous
}

/** Saves the lap if it is the fastest of its kind. */
function keepRecord(kind, newLap, status) {
  if (status !== 'finished' || best[kind]?.time <= newLap.time) return false
  best[kind] = newLap
  save()
  return best[kind] === newLap
}

function finish() {
  const { kind, race, frames, result } = session
  const { status, time } = race ?? result
  const record = kind === 'manual' ? keepRecord('manual', { time, frames }, status) : session.record
  before.value = null
  lap.value = { kind, status, time, record }
  mode.value = 'done'
}

function advance(dt) {
  session.time += dt
  const { race } = session
  if (race) {
    while (race.status === 'racing' && race.t < session.time) {
      session.controls = keyboardControls(session.controls, keys, race.car.vx, TICK)
      stepRace(race, session.controls)
    }
  }
  const end = (session.frames.length - 1) * TICK
  const complete = race ? race.status !== 'racing' : true
  if (complete && session.time >= end) {
    session.time = end
    finish()
  }
}

function updateHud() {
  const { time, frames, race } = session
  const i = Math.min(frames.length - 1, Math.max(1, Math.ceil(time / TICK)))
  hud.speed = time > 0 && frames[i] ? Math.hypot(frames[i][0] - frames[i - 1][0], frames[i][1] - frames[i - 1][1]) / TICK : 0
  hud.time = mode.value === 'done' && lap.value.time ? lap.value.time : time
  if (mode.value !== 'running') hud.notice = ''
  else if (race?.missed) hud.notice = 'Checkpoint missed. Drive through the yellow line.'
  else hud.notice = race && !race.onTrack ? 'Off the track' : ''
}

function carsOnScreen() {
  const label = (id) => (id === 'manual' ? 'You' : id === 'code' ? 'Your code' : OPPONENTS.find((o) => o.id === id).name)
  if (!session) {
    return [{ frames: newRace(track.value).frames, color: COLORS.manual, label: 'You', main: true }]
  }
  const { kind, ghosts, frames } = session
  const cars = ghosts.filter((g) => visible[g.id]).map((g) => ({
    frames: g.frames, color: COLORS[g.id], label: g.id === kind ? 'Best' : label(g.id), main: false
  }))
  return [...cars, { frames, color: COLORS[kind], label: label(kind), main: true }]
}

function frame(now) {
  raf = requestAnimationFrame(frame)
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  if (session) {
    if (mode.value === 'running') advance(dt)
    updateHud()
  }
  const w = canvas.value.clientWidth
  const h = canvas.value.clientHeight
  if (!w || !h) return
  const dpr = window.devicePixelRatio || 1
  const key = [track.value.id, w, h, dpr, isDark.value].join()
  if (key !== backgroundKey) {
    drawTrack(background, track.value, w, h, dpr, isDark.value)
    backgroundKey = key
  }
  drawScene(canvas.value, background, {
    track: track.value, cars: carsOnScreen(), t: Math.max(0, session?.time ?? 0),
    gate: session?.race?.missed ? session.race.nextGate : null, w, h, dpr, dark: isDark.value
  })
}

// --- Keyboard ---

function releaseKeys() {
  for (const key in keys) keys[key] = false
}

function onKeydown(event) {
  // event.code is the physical key, so this also works with an input method or caps lock on
  if (session?.kind !== 'manual' || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'Escape') stop()
  else if (event.code === 'KeyR') { if (!event.repeat) drive() }
  else if (!KEYS[event.code]) return
  else if (mode.value === 'running') keys[KEYS[event.code]] = true
  // Also after the finish, where a key that is still held would scroll the page
  event.preventDefault()
}

function onKeyup(event) {
  if (KEYS[event.code]) keys[KEYS[event.code]] = false
}

function onFocusout(event) {
  if (session?.kind !== 'manual' || mode.value !== 'running' || stage.value.contains(event.relatedTarget)) return
  releaseKeys()
  mode.value = 'paused'
}

onMounted(() => {
  try {
    storage = window.localStorage
  } catch {
    storage = null
  }
  canDrive.value = !window.matchMedia('(hover: none) and (pointer: coarse)').matches
  if (/Mac|iPhone|iPad/.test(navigator.platform)) runKey.value = 'Cmd'
  background = document.createElement('canvas')
  selectTrack(TRACKS[0])
  window.addEventListener('pagehide', flush)
  last = performance.now()
  raf = requestAnimationFrame(frame)
})

function flush() {
  if (saveTimer) save()
}

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('pagehide', flush)
  flush()
  job?.cancel()
})

const log = ref(null)
watch(output, () => { if (log.value) log.value.scrollTop = 0 })
</script>

<template>
  <div class="game">
    <header>
      <h1>Race your code</h1>
      <p>Drive a lap, then write a driver that beats you.</p>
      <div class="tracks" role="group" aria-label="Track">
        <button v-for="t in TRACKS" :key="t.id" type="button" :aria-pressed="t.id === track.id" @click="selectTrack(t)">{{ t.name }}</button>
      </div>
    </header>

    <section class="race" aria-label="Race">
      <div ref="stage" class="stage" tabindex="-1" @keydown="onKeydown" @keyup="onKeyup" @focusout="onFocusout">
        <canvas ref="canvas" role="img" :aria-label="`${track.name} track seen from above`" />
        <div class="hud">
          <strong>{{ seconds(Math.max(0, hud.time)) }}</strong>
          <span>{{ hud.speed.toFixed(1) }} m/s</span>
        </div>
        <p v-if="hud.notice" class="notice">{{ hud.notice }}</p>
        <p v-if="mode === 'running' && hud.time < 0" class="count">{{ Math.ceil(-hud.time) }}</p>
        <div v-if="mode === 'paused'" class="pause"><button type="button" class="primary" @click="resume">Resume</button></div>
        <p class="result" role="status">{{ resultText }}</p>
      </div>

      <div class="bar">
        <button v-if="canDrive" type="button" class="primary" @click="drive">{{ lap?.kind === 'manual' ? 'Drive again' : 'Drive' }}</button>
        <button v-if="['computing', 'running', 'paused'].includes(mode)" type="button" @click="stop">Stop</button>
        <p v-if="canDrive" class="hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys to drive, <kbd>R</kbd> to restart, <kbd>Esc</kbd> to stop</p>
        <p v-else class="hint">Driving needs a keyboard. You can still run code here.</p>
      </div>

      <table>
        <caption>Best laps. Tick a car to race against it.</caption>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <td>
              <label>
                <input v-model="visible[row.id]" type="checkbox">
                <span class="swatch" :style="{ background: COLORS[row.id] }" />{{ row.name }}
              </label>
            </td>
            <td class="time">{{ row.time ? `${seconds(row.time)} s` : 'No lap yet' }}</td>
            <td class="gap">{{ gapText(row.time) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!canSave" class="hint">This browser does not allow saving, so your laps and code are lost when you close the page.</p>
    </section>

    <section class="code" aria-label="Driver code">
      <div class="editor-box"><CodeEditor :key="track.id" :model-value="draft" @update:model-value="edit" @run="runCode" /></div>
      <div class="bar">
        <button type="button" class="primary" :disabled="mode === 'computing'" @click="runCode">{{ mode === 'computing' ? 'Running…' : 'Run code' }}</button>
        <button type="button" @click="resetCode">Reset</button>
        <button type="button" :disabled="!best.code" @click="loadBest">Load best</button>
        <p v-if="canDrive" class="hint"><kbd>{{ runKey }}</kbd><kbd>Enter</kbd> also runs it</p>
      </div>
      <div ref="log" class="output" role="log" aria-label="Code output" tabindex="0">
        <p v-if="output.error" class="error">{{ output.error.line ? `Line ${output.error.line}: ` : '' }}{{ output.error.message }}</p>
        <pre v-if="output.logs.length">{{ output.logs.join('\n') }}</pre>
        <p v-else-if="!output.error" class="empty">Output of console.log appears here.</p>
      </div>
      <details>
        <summary>What drive(car) can use</summary>
        <dl>
          <div><dt>car.speed</dt><dd>Forward speed in m/s. The top speed is about 6.5.</dd></div>
          <div><dt>car.ahead(d)</dt><dd>The point on the center line d meters ahead, with <code>angle</code> and <code>distance</code> from the car, <code>curvature</code> of the track (1/m), <code>x</code> and <code>y</code>.</dd></div>
          <div><dt>car.offset, car.trackWidth</dt><dd>Distance from the center line and width of the track in m.</dd></div>
          <div><dt>car.onTrack</dt><dd>False on the turf, where the car is slow.</dd></div>
          <div><dt>car.slip, car.yawRate</dt><dd>Slide angle of the rear (rad) and turning speed (rad/s).</dd></div>
          <div><dt>car.x, car.y, car.heading</dt><dd>Position in m and direction in rad.</dd></div>
          <div><dt>car.time</dt><dd>Seconds since the start.</dd></div>
        </dl>
        <p>Angles, offsets and curvature are positive to the left. Variables outside <code>drive</code> keep their value during a lap. In the editor, press <kbd>Esc</kbd> and then <kbd>Tab</kbd> to move on to the buttons.</p>
      </details>
    </section>
  </div>
</template>

<style scoped>
.game { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 20px 24px; max-width: 1480px; margin: 0 auto; padding: 24px 24px 64px; }
header { display: flex; grid-column: 1 / -1; flex-wrap: wrap; align-items: baseline; gap: 4px 20px; }
h1 { font-family: var(--font-heading); font-size: 36px; font-weight: 600; line-height: 1.2; }
header p { color: var(--vp-c-text-2); }
.tracks { display: flex; gap: 4px; margin-left: auto; }

button { padding: 6px 14px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); font-size: 14px; font-weight: 500; line-height: 20px; }
button:hover:not(:disabled) { border-color: var(--vp-c-brand-1); }
button:disabled { opacity: 0.5; cursor: default; }
button:focus-visible, summary:focus-visible, .output:focus-visible, input:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
button.primary { border-color: transparent; background: var(--vp-button-brand-bg); color: var(--vp-button-brand-text); }
button.primary:hover:not(:disabled) { background: var(--vp-button-brand-hover-bg); }
.tracks button[aria-pressed='true'] { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }

.stage { position: relative; overflow: hidden; border-radius: 6px; outline: none; scroll-margin: calc(var(--vp-nav-height) + 8px) 0 8px; }
canvas { display: block; width: 100%; aspect-ratio: 16.6 / 10.4; }
.hud { position: absolute; top: 12px; left: 16px; display: grid; color: #fff; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7); font-variant-numeric: tabular-nums; pointer-events: none; }
.hud strong { font-size: clamp(24px, 3.4vw, 44px); font-weight: 700; line-height: 1; }
.hud span { margin-top: 4px; font-size: 14px; }
.notice, .result:not(:empty) { position: absolute; bottom: 12px; left: 50%; width: max-content; max-width: calc(100% - 24px); padding: 6px 14px; border-radius: 4px; background: rgba(16, 18, 22, 0.88); color: #fff; font-weight: 600; transform: translateX(-50%); }
.notice { font-size: 14px; }
.count { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 120px; font-weight: 700; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.6); pointer-events: none; }
.pause { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(16, 18, 22, 0.45); }

.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0; }
.hint { color: var(--vp-c-text-2); font-size: 13px; }
.bar .hint { margin-left: 4px; }
kbd { margin-right: 2px; padding: 1px 5px; border: 1px solid var(--vp-c-divider); border-radius: 3px; background: var(--vp-c-bg-soft); font: 12px var(--vp-font-family-base); }

table { width: 100%; max-width: 560px; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
caption { padding-bottom: 4px; color: var(--vp-c-text-2); font-size: 13px; text-align: left; }
td { padding: 5px 12px 5px 0; }
label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
input { accent-color: var(--vp-c-brand-1); }
.swatch { width: 18px; height: 9px; border-radius: 2px; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25); }
.time { text-align: right; }
.gap { min-width: 110px; color: var(--vp-c-text-2); }

.code { display: flex; flex-direction: column; min-width: 0; }
.editor-box { height: clamp(300px, 46vh, 520px); }
.output { height: 120px; overflow: auto; padding: 8px 12px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); font: 13px/1.5 var(--vp-font-family-mono); }
.output pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.output .error { color: var(--vp-c-danger-1); overflow-wrap: anywhere; }
.output .empty { color: var(--vp-c-text-2); }
details { margin-top: 12px; font-size: 14px; }
summary { cursor: pointer; font-weight: 500; }
dl { margin: 8px 0; }
dl div { padding: 4px 0; }
dt, details code { font-family: var(--vp-font-family-mono); font-size: 13px; }
dd { margin: 0; color: var(--vp-c-text-2); }

@media (max-width: 959px) {
  .game { grid-template-columns: minmax(0, 1fr); padding: 16px 16px 48px; }
  .tracks { width: 100%; margin: 4px 0 0; }
  .count { font-size: 72px; }
}
</style>
