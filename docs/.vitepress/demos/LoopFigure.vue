<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 20 480 150" role="img" aria-label="Block diagram of the speed control loop">
      <Arrow :from="[14, 70]" :to="[78, 70]" />
      <circle class="line ink thin" cx="90" cy="70" r="12" />
      <Label :x="90" :y="75" text="Σ" />
      <Label :x="69" :y="60" text="+" />
      <Label :x="76" :y="98" text="−" />
      <Arrow :from="[102, 70]" :to="[160, 70]" />
      <rect class="body" x="160" y="44" width="92" height="52" rx="6" />
      <Label :x="206" :y="75" text="controller" />
      <Arrow :from="[252, 70]" :to="[318, 70]" color="red" />
      <rect class="body" x="318" y="44" width="78" height="52" rx="6" />
      <Label :x="357" :y="75" text="motor" />
      <Arrow :from="[396, 70]" :to="[466, 70]" color="green" />
      <path class="line green" d="M430 70V146H90V96" />
      <Arrow :from="[90, 100]" :to="[90, 82]" color="green" />
      <Label :x="40" :y="56" text="v_ref" math />
      <Label :x="131" :y="56" text="e_v" math />
      <Label :x="285" :y="56" text="u" math color="red" />
      <Label :x="446" :y="56" text="v" math color="green" />
      <Label :x="250" :y="138" text="measured speed" color="green" />
    </svg>
    <template #caption>The speed loop. The controller sees only the error between the target speed and the measured speed.</template>
  </Demo>
</template>
