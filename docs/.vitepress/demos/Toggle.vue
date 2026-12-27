<script setup>
defineProps({ label: { type: String, required: true } })
const value = defineModel({ type: Boolean, required: true })
</script>

<template>
  <label><input v-model="value" type="checkbox"> {{ label }}</label>
</template>

<style scoped>
label { display: flex; gap: 8px; align-items: center; font-size: 14px; }
input { width: 16px; height: 16px; accent-color: var(--vp-c-brand-1); }
</style>
