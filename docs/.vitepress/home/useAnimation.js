import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Calls onFrame(dt) for every animation frame while the element is on screen and running is true.
 * reduced tells whether the visitor asked for less motion: then running starts as false.
 */
export function useAnimation(element, onFrame) {
  const running = ref(false)
  const reduced = ref(false)
  let raf = 0
  let last = 0
  let visible = false
  let observer = null

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    if (visible && running.value) onFrame(dt)
  }

  onMounted(() => {
    reduced.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    running.value = !reduced.value
    observer = new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting })
    observer.observe(element.value)
    last = performance.now()
    raf = requestAnimationFrame(frame)
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    observer?.disconnect()
  })
  return { running, reduced }
}
