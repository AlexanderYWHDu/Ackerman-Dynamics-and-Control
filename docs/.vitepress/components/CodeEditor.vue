<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({ modelValue: { type: String, required: true } })
const emit = defineEmits(['update:modelValue', 'run'])

const host = ref(null)
const ready = ref(false)
let view = null
let unmounted = false

onMounted(async () => {
  let modules
  try {
    modules = await Promise.all([
      import('codemirror'), import('@codemirror/lang-javascript'), import('@codemirror/view'),
      import('@codemirror/state'), import('@codemirror/commands'), import('@codemirror/language'), import('@lezer/highlight')
    ])
  } catch {
    return // The plain text field stays usable
  }
  if (unmounted) return
  const [{ basicSetup }, { javascript }, { EditorView, keymap }, { Prec }, { indentWithTab }, { syntaxHighlighting }, { classHighlighter }] = modules
  view = new EditorView({
    parent: host.value,
    doc: props.modelValue,
    extensions: [
      Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { emit('run'); return true } }])),
      basicSetup,
      keymap.of([indentWithTab]),
      javascript(),
      syntaxHighlighting(classHighlighter),
      EditorView.contentAttributes.of({ 'aria-label': 'Driver code' }),
      EditorView.updateListener.of((u) => { if (u.docChanged) emit('update:modelValue', u.state.doc.toString()) })
    ]
  })
  ready.value = true
})

watch(() => props.modelValue, (text) => {
  if (view && text !== view.state.doc.toString()) {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })
  }
})

onBeforeUnmount(() => {
  unmounted = true
  view?.destroy()
})
</script>

<template>
  <div class="editor">
    <textarea
      v-if="!ready" :value="modelValue" aria-label="Driver code" spellcheck="false"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <div v-show="ready" ref="host" class="host" />
  </div>
</template>

<style scoped>
.editor {
  --code-keyword: #8250c4; --code-number: #a34a00; --code-string: #1f7a45; --code-comment: #68707c; --code-def: #0b62b0;
  height: 100%; min-height: 0; overflow: hidden; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg);
}
.dark .editor {
  --code-keyword: #c4a2f5; --code-number: #f0a870; --code-string: #83cf9c; --code-comment: #929aa6; --code-def: #83bdf2;
}
.host { height: 100%; }
textarea { width: 100%; height: 100%; padding: 8px 12px; resize: none; font: 13px/1.5 var(--vp-font-family-mono); }
.editor :deep(.cm-editor) { height: 100%; color: var(--vp-c-text-1); font-size: 13px; }
.editor :deep(.cm-editor.cm-focused) { outline: 2px solid var(--vp-c-brand-1); outline-offset: -2px; }
.editor :deep(.cm-scroller) { font-family: var(--vp-font-family-mono); line-height: 1.5; }
.editor :deep(.cm-gutters) { border-right-color: var(--vp-c-divider); background: var(--vp-c-bg-soft); color: var(--vp-c-text-3); }
.editor :deep(.cm-cursor) { border-left-color: var(--vp-c-text-1); }
.editor :deep(.cm-activeLine), .editor :deep(.cm-activeLineGutter) { background: var(--vp-c-default-soft); }
.editor :deep(.cm-editor .cm-selectionBackground), .editor :deep(.cm-editor.cm-focused .cm-selectionBackground) { background: var(--vp-c-brand-soft) !important; }
.editor :deep(.cm-tooltip) { border-color: var(--vp-c-divider); background: var(--vp-c-bg-elv); color: var(--vp-c-text-1); }
.editor :deep(.tok-keyword) { color: var(--code-keyword); }
.editor :deep(.tok-number), .editor :deep(.tok-bool) { color: var(--code-number); }
.editor :deep(.tok-string) { color: var(--code-string); }
.editor :deep(.tok-comment) { color: var(--code-comment); }
.editor :deep(.tok-definition) { color: var(--code-def); }
</style>
