const TIME_LIMIT = 5000 // ms

const failed = (message, logs = []) => ({ status: 'error', time: null, frames: [], logs, error: { message, line: null } })

/**
 * Computes a whole lap of player code in a new worker.
 * promise resolves to the result of runPlayerCode, and stays pending after cancel().
 */
export function runInWorker(source, trackId) {
  const worker = new Worker(new URL('../sim/player.worker.js', import.meta.url), { type: 'module' })
  const logs = [] // only used if the code never finishes
  let timer = 0
  const cancel = () => {
    clearTimeout(timer)
    worker.terminate()
  }
  const promise = new Promise((resolve) => {
    const finish = (result) => {
      cancel()
      resolve(result)
    }
    worker.onerror = () => finish(failed('The code runner could not be loaded. Reload the page and try again.'))
    worker.onmessageerror = worker.onerror
    worker.onmessage = ({ data }) => {
      if (data?.type === 'log') logs.push(data.line)
      if (data?.type === 'result') finish(data.result)
      if (data?.type !== 'ready') return
      // Counted from here, so that a slow download does not use up the time
      timer = setTimeout(() => finish(failed('Stopped after 5 seconds. Check for a loop that never ends.', logs)), TIME_LIMIT)
      worker.postMessage({ source, trackId })
    }
  })
  return { promise, cancel }
}
