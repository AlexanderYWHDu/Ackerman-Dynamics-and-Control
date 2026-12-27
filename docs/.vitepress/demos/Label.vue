<script setup>
import { computed } from 'vue'

// Text in a figure. In math mode, "α_f" is set in italics with f as a subscript.
const props = defineProps({
  x: { type: Number, required: true }, y: { type: Number, required: true }, text: { type: String, required: true },
  math: Boolean, anchor: { type: String, default: 'middle' }, color: { type: String, default: 'ink' }
})
const parts = computed(() => props.text.split('_'))
</script>

<template>
  <text :x="x" :y="y" :text-anchor="anchor" :class="['label', `label-${color}`, { math }]"><template v-if="math">{{ parts[0] }}<tspan v-if="parts[1]" class="sub" dy="4">{{ parts[1] }}</tspan></template><template v-else>{{ text }}</template></text>
</template>

<style scoped>
.label { font-size: 14px; paint-order: stroke; stroke: var(--vp-c-bg); stroke-width: 4px; stroke-linejoin: round; }
.math { font-family: 'Cambria Math', Cambria, 'Times New Roman', serif; font-size: 18px; font-style: italic; }
.sub { font-size: 12px; }
.label-ink { fill: var(--map-wall); }
.label-red { fill: var(--vp-c-danger-1); }
.label-green { fill: var(--vp-c-brand-1); }
.label-muted { fill: var(--vp-c-text-2); }
</style>
