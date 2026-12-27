<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo :panels="2">
    <svg viewBox="0 0 320 220" role="img" aria-label="A wheel can move along its heading but not sideways">
      <g transform="translate(125 135) rotate(-20)"><rect class="fill-ink" x="-34" y="-12" width="68" height="24" rx="4" /></g>
      <Arrow :from="[161, 122]" :to="[245, 91]" color="green" />
      <Label :x="235" :y="78" text="rolls" color="green" />
      <Arrow :from="[118, 116]" :to="[92, 45]" color="red" />
      <path class="line red" d="M96 73l18 14m-15 5l12 -24" />
      <Label :x="104" :y="34" text="does not slide" color="red" />
    </svg>
    <svg viewBox="0 0 320 220" role="img" aria-label="Velocity of the front wheel, made of the forward speed and the sideways speed from turning">
      <line class="line muted thin dashed" x1="60" y1="170" x2="290" y2="170" />
      <g transform="translate(70 170) rotate(-30)"><rect class="fill-ink" x="-34" y="-12" width="68" height="24" rx="4" /></g>
      <Arrow :from="[70, 170]" :to="[230, 170]" />
      <Arrow :from="[230, 170]" :to="[230, 78]" />
      <Arrow :from="[70, 170]" :to="[230, 78]" color="green" />
      <path class="line ink thin" d="M145 170A75 75 0 0 0 135 132.5" />
      <Label :x="160" :y="156" text="δ" math />
      <Label :x="165" :y="194" text="v" math />
      <Label :x="240" :y="130" anchor="start" text="L dψ/dt" math />
      <Label :x="138" :y="106" anchor="end" text="along the wheel" color="green" />
    </svg>
    <template #caption>
      Left: a rolling wheel moves only along its heading. Right: the front wheel moves forward with the car at v, and sideways at L times the yaw rate because the car turns. The sum must point along the wheel, which fixes the ratio of the two.
    </template>
  </Demo>
</template>
