<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 0 480 240" role="img" aria-label="One step along an arc, its chord, and the forward Euler step along the first heading">
      <line class="line muted thin dashed" x1="60" y1="200" x2="420" y2="200" />
      <line class="line muted thin dashed" x1="276.5" y1="75" x2="316" y2="6.5" />
      <path class="line ink" d="M60 200A250 250 0 0 0 276.5 75" />
      <line class="line green" x1="60" y1="200" x2="276.5" y2="75" />
      <Arrow :from="[60, 200]" :to="[321.8, 200]" color="red" />
      <line class="line red thin dashed" x1="321.8" y1="200" x2="276.5" y2="75" />
      <path class="line ink thin" d="M150 200A90 90 0 0 0 138 155" />
      <Label :x="150" :y="224" text="Δψ/2" math />
      <circle class="fill-ink" cx="60" cy="200" r="5" />
      <circle class="fill-ink" cx="276.5" cy="75" r="5" />
      <Label :x="152" :y="122" anchor="end" text="chord" color="green" />
      <Label :x="203" :y="186" anchor="start" text="arc, length vΔt" />
      <Label :x="60" :y="224" text="pose k" />
      <Label :x="266" :y="66" anchor="end" text="pose k+1" />
      <Label :x="330" :y="190" anchor="start" text="forward Euler" color="red" />
      <Label :x="312" :y="128" anchor="start" text="error" color="red" />
    </svg>
    <template #caption>One step of a turn. The chord (green) points along the average of the first and last heading. Forward Euler uses the first heading for the whole step.</template>
  </Demo>
</template>
