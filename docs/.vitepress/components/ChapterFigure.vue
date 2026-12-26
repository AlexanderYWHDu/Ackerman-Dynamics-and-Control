<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { readColors } from '../home/draw.js'
import { FIGURES, STILL, VIEW } from '../home/figures.js'
import { useAnimation } from '../home/useAnimation.js'

const props = defineProps({ kind: { type: String, required: true }, label: { type: String, required: true }, playing: { type: Boolean, required: true } })

const { isDark } = useData()
const canvas = ref(null)
let draw = null
let colors = null
let observer = null
let time = STILL[props.kind]

const { running } = useAnimation(canvas, (dt) => {
  time += dt
  render()
})
watch(() => props.playing, (playing) => { running.value = playing })

function render() {
  const el = canvas.value
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const [w, h] = [Math.round(el.clientWidth * dpr), Math.round(el.clientHeight * dpr)]
  if (!w || !h) return
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  const c = el.getContext('2d')
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  const scale = Math.min(w / VIEW.width, h / VIEW.height)
  c.setTransform(scale, 0, 0, -scale, (w - VIEW.width * scale) / 2, (h + VIEW.height * scale) / 2)
  draw(c, time, colors)
}

onMounted(() => {
  draw = FIGURES[props.kind]()
  colors = readColors(canvas.value)
  observer = new ResizeObserver(render)
  observer.observe(canvas.value)
})
watch(isDark, () => {
  colors = readColors(canvas.value)
  render()
}, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <canvas ref="canvas" role="img" :aria-label="label" />
</template>

<style scoped>
canvas { display: block; width: 100%; height: clamp(180px, 21vw, 290px); }
</style>
