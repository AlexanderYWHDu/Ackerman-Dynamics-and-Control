<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'

// Rear axle at the origin, x to the right along the heading, R = 200, goal at 60° along the arc.
const [X, Y] = [110, 270]
const R = 190
const turn = (62 * Math.PI) / 180
const goal = [X + R * Math.sin(turn), Y - R * (1 - Math.cos(turn))]
const mid = turn / 2
</script>

<template>
  <Demo>
    <svg viewBox="0 56 480 256" role="img" aria-label="Pure Pursuit geometry: an arc that starts along the heading and passes through the goal point">
      <line class="line muted thin dashed" :x1="X" :y1="Y" :x2="440" :y2="Y" />
      <line class="line muted thin dashed" :x1="X" :y1="Y" :x2="X" :y2="Y - R" />
      <line class="line muted thin dashed" :x1="X" :y1="Y - R" :x2="goal[0]" :y2="goal[1]" />
      <path class="line green" :d="`M${X} ${Y}A${R} ${R} 0 0 0 ${goal[0]} ${goal[1]}`" />
      <line class="line ink" :x1="X" :y1="Y" :x2="goal[0]" :y2="goal[1]" />
      <line class="line muted thin" :x1="goal[0]" :y1="goal[1]" :x2="goal[0]" :y2="Y" />
      <path class="line ink thin" :d="`M${X + 78} ${Y}A78 78 0 0 0 ${X + 78 * Math.cos(mid)} ${Y - 78 * Math.sin(mid)}`" />
      <Arrow :from="[X, Y]" :to="[X + 52, Y]" />
      <circle class="fill-ink" :cx="X" :cy="Y" r="5" />
      <circle class="fill-red" :cx="goal[0]" :cy="goal[1]" r="6" />
      <circle class="fill-ink" :cx="X" :cy="Y - R" r="4" />
      <Label :x="X - 10" :y="Y + 22" text="P" math />
      <Label :x="X - 14" :y="Y - R / 2" text="R" math />
      <Label :x="196" :y="116" text="R" math />
      <Label :x="X" :y="Y - R - 10" text="center of the turn" />
      <Label :x="goal[0] + 12" :y="goal[1] + 2" anchor="start" text="goal point" color="red" />
      <Label :x="178" :y="208" text="l_d" math />
      <Label :x="X + 92" :y="Y - 18" text="α" math />
      <Label :x="goal[0] + 18" :y="(goal[1] + Y) / 2 + 4" text="y_g" math />
      <Label :x="428" :y="Y + 20" text="heading" />
    </svg>
    <template #caption>The green arc leaves the rear axle P along the heading and passes through the goal point. Its center must lie straight to the side of P.</template>
  </Demo>
</template>
