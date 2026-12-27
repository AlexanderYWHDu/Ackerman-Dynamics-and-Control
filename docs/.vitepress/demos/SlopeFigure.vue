<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 74 480 176" role="img" aria-label="Side view of a car on a slope with the forces along the road and its weight">
      <line class="line muted thin dashed" x1="40" y1="230" x2="200" y2="230" />
      <path class="line ink thin" d="M130 230A90 90 0 0 0 127 206.7" />
      <Label :x="146" :y="223" text="θ" math />
      <g transform="translate(40 230) rotate(-15)">
        <line class="line ink" x1="0" y1="0" x2="420" y2="0" />
        <rect class="body" x="150" y="-52" width="130" height="34" rx="8" />
        <circle class="fill-ink" cx="178" cy="-15" r="15" />
        <circle class="fill-ink" cx="252" cy="-15" r="15" />
        <Arrow :from="[288, -34]" :to="[368, -34]" color="green" />
        <Arrow :from="[142, -44]" :to="[92, -44]" color="red" />
        <Arrow :from="[142, -20]" :to="[82, -20]" color="red" />
        <Label :x="384" :y="-30" text="F_x" math color="green" />
        <Label :x="84" :y="-41" anchor="end" text="drag" color="red" />
        <Label :x="74" :y="-14" anchor="end" text="rolling" color="red" />
      </g>
      <circle class="fill-ink" cx="238.6" cy="140.6" r="5" />
      <Arrow :from="[238.6, 140.6]" :to="[238.6, 232]" />
      <Label :x="250" :y="226" anchor="start" text="mg" math />
    </svg>
    <template #caption>Forces on a car that climbs a slope. The part of the weight along the road is mg sin θ, and the part that presses on the road is mg cos θ.</template>
  </Demo>
</template>
