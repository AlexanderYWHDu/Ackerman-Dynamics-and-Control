<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo :panels="2">
    <svg viewBox="0 0 320 210" role="img" aria-label="Side view: the car hangs from two vertical strings">
      <path class="line ink" d="M50 22h220" />
      <path class="line green" d="M90 22v110m140 -110v110" />
      <rect class="body" x="60" y="132" width="200" height="30" rx="8" />
      <circle class="fill-ink" cx="160" cy="147" r="5" />
      <path class="line muted thin" d="M242 22h16m-16 110h16m-8 -110v110M90 172v16m140 -16v16m-140 -8h140" />
      <Label :x="264" :y="82" anchor="start" text="h" math />
      <Label :x="160" :y="204" text="d" math />
    </svg>
    <svg viewBox="0 0 320 210" role="img" aria-label="Top view: the car turned by a small angle, so that the string ends move sideways">
      <rect class="body" x="60" y="85" width="200" height="40" rx="8" opacity="0.4" />
      <g transform="rotate(-18 160 105)"><rect class="body" x="60" y="85" width="200" height="40" rx="8" /></g>
      <line class="line muted thin dashed" x1="40" y1="105" x2="290" y2="105" />
      <Arrow :from="[226.6, 83.4]" :to="[232, 122]" color="red" />
      <Arrow :from="[93.4, 126.6]" :to="[88, 88]" color="red" />
      <circle class="fill-green" cx="226.6" cy="83.4" r="5" />
      <circle class="fill-green" cx="93.4" cy="126.6" r="5" />
      <circle class="fill-ink" cx="160" cy="105" r="5" />
      <path class="line ink thin" d="M205 105A45 45 0 0 0 202.8 91.1" />
      <Label :x="216" :y="103" text="φ" math />
      <Label :x="250" :y="140" text="pull of the string" color="red" />
    </svg>
    <template #caption>Left: the car hangs from two strings. Right: seen from above and turned by φ. Each string is now slightly tilted and pulls its end back.</template>
  </Demo>
</template>
