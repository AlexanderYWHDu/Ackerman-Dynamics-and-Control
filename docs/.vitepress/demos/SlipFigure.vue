<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
</script>

<template>
  <Demo>
    <svg viewBox="0 74 480 218" role="img" aria-label="Bicycle model in a left turn, with the slip angles and the side forces of both axles">
      <line class="line muted thin dashed" x1="80" y1="190" x2="465" y2="190" />
      <line class="line ink" x1="80" y1="190" x2="330" y2="190" />
      <rect class="fill-ink" x="52" y="181" width="56" height="18" rx="4" />
      <g transform="translate(330 190) rotate(-35)"><rect class="fill-ink" x="-28" y="-9" width="56" height="18" rx="4" /></g>
      <line class="line muted thin dashed" x1="330" y1="190" x2="444" y2="110" />
      <Arrow :from="[330, 190]" :to="[437, 163]" color="green" />
      <Arrow :from="[80, 190]" :to="[187, 217]" color="green" />
      <Label :x="455" :y="166" text="v_f" math color="green" />
      <Label :x="202" :y="228" text="v_r" math color="green" />
      <path class="line ink thin" d="M412.5 169.400A85 85 0 0 0 399.6 141.2" />
      <Label :x="424" :y="148" text="α_f" math />
      <path class="line ink thin" d="M385 190A55 55 0 0 0 375 158.5" />
      <Label :x="396" :y="190" text="δ" math />
      <path class="line ink thin" d="M165 190A85 85 0 0 1 162.5 210.6" />
      <Label :x="184" :y="207" text="α_r" math />
      <Arrow :from="[330, 190]" :to="[284, 124]" color="red" />
      <Arrow :from="[80, 190]" :to="[80, 110]" color="red" />
      <Label :x="272" :y="114" text="F_yf" math color="red" />
      <Label :x="80" :y="98" text="F_yr" math color="red" />
      <circle class="fill-ink" cx="205" cy="190" r="6" />
      <Label :x="205" :y="172" text="CG" />
      <path class="line ink thin" d="M233 152A47 47 0 0 0 184 148" />
      <path class="fill-ink" d="M176 154l5 -11l6 9z" />
      <Label :x="209" :y="134" text="r" math />
      <path class="line muted thin" d="M80 246v16m125 -16v16m125 -16v16M80 254h250" />
      <Label :x="142" :y="280" text="l_r" math />
      <Label :x="267" :y="280" text="l_f" math />
    </svg>
    <template #caption>
      A left turn, seen from above, with the angles exaggerated. Each slip angle is measured from the direction in which the wheel moves (green) to the direction in which it points. Both side forces (red) push the car into the turn.
    </template>
  </Demo>
</template>
