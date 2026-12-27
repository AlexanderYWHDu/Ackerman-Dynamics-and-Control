<script setup>
defineProps({ label: { type: String, required: true }, text: { type: String, required: true }, min: Number, max: Number, step: Number })
const value = defineModel({ type: Number, required: true })
</script>

<template>
  <label>
    <span>{{ label }} <b aria-hidden="true">{{ text }}</b></span>
    <input v-model.number="value" type="range" :min="min" :max="max" :step="step" :aria-valuetext="text">
  </label>
</template>

<style scoped>
label { display: grid; gap: 6px; font-size: 14px; }
b { font-weight: 600; font-variant-numeric: tabular-nums; }
input { width: 100%; accent-color: var(--vp-c-brand-1); }
</style>
