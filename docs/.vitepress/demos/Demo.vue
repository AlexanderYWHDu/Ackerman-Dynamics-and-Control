<script setup>
// Frame around a figure. Slots: default (the drawing), controls, and caption.
defineProps({ panels: { type: Number, default: 1 }, values: { type: Array, default: () => [] } })
</script>

<template>
  <figure class="demo">
    <div v-if="$slots.controls" class="controls"><slot name="controls" /></div>
    <div :class="['drawing', `panels-${panels}`]"><slot /></div>
    <dl v-if="values.length">
      <div v-for="[name, value] in values" :key="name"><dt>{{ name }}</dt><dd>{{ value }}</dd></div>
    </dl>
    <figcaption><slot name="caption" /></figcaption>
  </figure>
</template>

<style scoped>
.demo { margin: 28px 0; padding: 16px; border: 1px solid var(--vp-c-divider); border-radius: 8px; }
.controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px 20px; align-items: end; margin-bottom: 16px; }
.drawing { display: grid; gap: 16px; }
.panels-1 { max-width: 560px; margin: 0 auto; }
.panels-2 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); }
.panels-3 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); }
dl { display: flex; flex-wrap: wrap; gap: 8px 28px; margin: 14px 0 0; }
dt { color: var(--vp-c-text-2); font-size: 13px; font-weight: 400; line-height: 18px; }
dd { margin: 0; font-size: 17px; font-variant-numeric: tabular-nums; line-height: 24px; }
figcaption { margin-top: 12px; color: var(--vp-c-text-2); font-size: 14px; line-height: 1.6; }

.demo :deep(svg) { display: block; width: 100%; }
.demo :deep(select), .demo :deep(button) { padding: 5px 12px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); font-size: 14px; }
.demo :deep(button:hover) { border-color: var(--vp-c-brand-1); }
.demo :deep(.choice) { display: grid; gap: 6px; font-size: 14px; }

/* Line styles shared by all figures */
.demo :deep(.ink) { stroke: var(--map-wall); }
.demo :deep(.red) { stroke: var(--map-laser); }
.demo :deep(.green) { stroke: var(--map-path); }
.demo :deep(.muted) { stroke: var(--vp-c-text-3); }
.demo :deep(.line) { fill: none; stroke-width: 2.5; stroke-linejoin: round; }
.demo :deep(.thin) { stroke-width: 1.5; }
.demo :deep(.dashed) { stroke-dasharray: 6 5; }
.demo :deep(.fill-ink) { fill: var(--map-wall); }
.demo :deep(.fill-red) { fill: var(--map-laser); }
.demo :deep(.fill-green) { fill: var(--map-path); }
.demo :deep(.body) { fill: var(--vp-c-bg-soft); stroke: var(--map-wall); stroke-width: 1.5; }
</style>
