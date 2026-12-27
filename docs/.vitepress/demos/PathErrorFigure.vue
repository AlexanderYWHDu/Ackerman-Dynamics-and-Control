<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'

const RAD = Math.PI / 180
const near = [190, 226]
const ref = 14 * RAD // path direction at the nearest point
const e1 = 96
const psi = 38 * RAD
const cg = [near[0] - e1 * Math.sin(ref), near[1] - e1 * Math.cos(ref)]
const from = ([x, y], a, d) => [x + d * Math.cos(a), y - d * Math.sin(a)]
const [p, q] = [from(cg, ref, 120), from(cg, psi, 120)]
</script>

<template>
  <Demo>
    <svg viewBox="0 20 480 262" role="img" aria-label="Lateral error and heading error of the car relative to a curved path">
      <path class="line muted dashed" d="M20 256Q110 246 190 226T450 116" />
      <g :transform="`translate(${cg[0]} ${cg[1]}) rotate(${-psi / RAD})`">
        <rect class="body" x="-62" y="-26" width="124" height="52" rx="10" />
        <rect v-for="[x, y] in [[-44, -30], [-44, 30], [44, -30], [44, 30]]" :key="`${x}${y}`" class="fill-ink" :x="x - 13" :y="y - 5" width="26" height="10" rx="3" />
      </g>
      <line class="line muted thin dashed" :x1="cg[0]" :y1="cg[1]" :x2="from(cg, ref, 170)[0]" :y2="from(cg, ref, 170)[1]" />
      <Arrow :from="cg" :to="from(cg, psi, 150)" />
      <line class="line red" :x1="near[0]" :y1="near[1]" :x2="cg[0]" :y2="cg[1]" />
      <Arrow :from="near" :to="from(near, ref, 90)" color="green" />
      <path class="line ink thin" :d="`M${p[0]} ${p[1]}A120 120 0 0 0 ${q[0]} ${q[1]}`" />
      <circle class="fill-ink" :cx="cg[0]" :cy="cg[1]" r="5" />
      <circle class="fill-red" :cx="near[0]" :cy="near[1]" r="5" />
      <Label :x="(near[0] + cg[0]) / 2 + 20" :y="(near[1] + cg[1]) / 2 + 22" text="e_1" math color="red" />
      <Label :x="from(cg, 26 * RAD, 142)[0]" :y="from(cg, 26 * RAD, 142)[1] + 5" text="e_2" math />
      <Label :x="from(cg, psi, 150)[0] + 8" :y="from(cg, psi, 150)[1] - 4" anchor="start" text="heading ψ" />
      <Label :x="from(near, ref, 90)[0] + 8" :y="from(near, ref, 90)[1] + 20" anchor="start" text="path direction" color="green" />
      <Label :x="cg[0] - 10" :y="cg[1] - 10" anchor="end" text="CG" />
      <Label :x="432" :y="106" text="path" />
    </svg>
    <template #caption>Both errors are positive here: the CG is to the left of the path, and the car points to the left of the path direction.</template>
  </Demo>
</template>
