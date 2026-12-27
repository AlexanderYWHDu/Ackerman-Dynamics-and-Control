<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 0 480 220" role="img" aria-label="A unit vector before and after a small rotation. The change is perpendicular to the vector.">
      <line class="line muted thin dashed" x1="60" y1="195" x2="260" y2="195" />
      <Arrow :from="[60, 195]" :to="[253, 143]" color="green" />
      <Arrow :from="[60, 195]" :to="[213, 67]" color="green" />
      <Arrow :from="[253, 143]" :to="[213, 67]" color="red" />
      <path class="line ink thin" d="M156 169A100 100 0 0 0 137 131" />
      <Label :x="170" :y="146" text="dψ" math />
      <Label :x="262" :y="162" anchor="start" text="heading now" color="green" />
      <Label :x="205" :y="54" text="heading a moment later" color="green" />
      <Label :x="248" :y="100" anchor="start" text="change of the vector" color="red" />
    </svg>
    <template #caption>Both green arrows have length 1. For a small turn dψ, the red arrow has length dψ and is perpendicular to the green ones.</template>
  </Demo>
</template>
