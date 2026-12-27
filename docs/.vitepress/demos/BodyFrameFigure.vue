<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
import TopCar from './TopCar.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 50 480 240" role="img" aria-label="The car in the world frame, with its heading, its body axes and a point fixed to it">
      <Arrow :from="[30, 262]" :to="[110, 262]" color="muted" />
      <Arrow :from="[30, 262]" :to="[30, 182]" color="muted" />
      <Label :x="122" :y="267" text="x" math color="muted" />
      <Label :x="30" :y="174" text="y" math color="muted" />
      <Label :x="42" :y="282" anchor="start" text="world frame" color="muted" />
      <TopCar transform="translate(170 200) scale(420 -420) rotate(28)" />
      <line class="line muted thin dashed" x1="170" y1="200" x2="370" y2="200" />
      <path class="line ink thin" d="M340 200A170 170 0 0 0 320 120" />
      <Label :x="352" :y="170" text="ψ" math />
      <line class="line muted thin dashed" x1="281.3" y1="140.9" x2="355" y2="101" />
      <line class="line ink thin dashed" x1="170" y1="200" x2="281.3" y2="140.9" />
      <line class="line ink thin dashed" x1="281.3" y1="140.9" x2="261.6" y2="103.8" />
      <Label :x="266" :y="168" text="a" math />
      <Label :x="288" :y="122" text="b" math />
      <Arrow :from="[170, 200]" :to="[232, 167]" color="green" />
      <Arrow :from="[170, 200]" :to="[137, 138]" color="green" />
      <Label :x="226" :y="194" text="e_x" math color="green" />
      <Label :x="120" :y="140" text="e_y" math color="green" />
      <circle class="fill-ink" cx="170" cy="200" r="4.5" />
      <Label :x="160" :y="222" text="P" math />
      <circle class="fill-red" cx="261.6" cy="103.8" r="5" />
      <Label :x="258" :y="84" text="p" math color="red" />
    </svg>
    <template #caption>The rear-axle center P, the heading ψ, and the body axes. The point p, here the left front wheel, is a distance a ahead of P and a distance b to its left.</template>
  </Demo>
</template>
