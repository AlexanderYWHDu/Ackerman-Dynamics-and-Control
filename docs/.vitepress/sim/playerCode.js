// Compiles and runs player code. Runs inside a Web Worker in the browser, see player.worker.js.

import { parse } from 'acorn'
import { runLap } from './driver.js'

const MAX_LOGS = 200
const MAX_LOG_LENGTH = 500
const HEADER = '"use strict";\n'

function stackLine(error) {
  // Chrome and Edge: "<anonymous>:5:10". Firefox: "> Function:5:10". Safari gives no line.
  try {
    const match = /(?:<anonymous>|> Function):(\d+):\d+/.exec(error?.stack ?? '')
    return match ? Number(match[1]) : null
  } catch {
    return null
  }
}

/** Engines add their own lines before the function body, so measure how many. */
function firstLine() {
  try {
    new Function('console', `${HEADER}throw new Error()`)()
  } catch (error) {
    return stackLine(error)
  }
}

function describe(error) {
  const line = stackLine(error)
  const first = firstLine()
  let message
  try {
    message = error instanceof Error ? `${error.name}: ${error.message}` : `Thrown value: ${String(error)}`
  } catch {
    message = 'Unknown error'
  }
  return { message, line: line && first ? line - first + 1 : null }
}

function format(value) {
  try {
    if (typeof value === 'object' && value !== null) return JSON.stringify(value) ?? String(value)
    return String(value)
  } catch {
    return Object.prototype.toString.call(value)
  }
}

/**
 * Runs one lap. Returns { status, time, frames, logs, error: { message, line } | null }.
 * onLog(line) is called right away for the first log lines, so that they survive an endless loop.
 */
export function runPlayerCode(source, track, onLog = () => {}) {
  const logs = []
  const failed = (error) => ({ status: 'error', time: null, frames: [], logs, error })
  let logCount = 0
  const log = (...args) => {
    const line = args.map(format).join(' ').slice(0, MAX_LOG_LENGTH)
    if (logCount++ < MAX_LOGS) onLog(line)
    logs.push(line)
    if (logs.length > MAX_LOGS) logs.shift()
  }

  // new Function() reports syntax errors without a line, so parse the same function first
  try {
    parse(`(function (console) {${HEADER}${source}\n})`, { ecmaVersion: 'latest' })
  } catch (error) {
    const message = `SyntaxError: ${error.message.replace(/ \(\d+:\d+\)$/, '')}`
    const lines = source.trimEnd().split('\n').length
    return failed({ message, line: error.loc ? Math.min(error.loc.line - 1, lines) : null })
  }

  let drive
  try {
    const console = { log, info: log, warn: log, error: log, debug: log }
    drive = new Function('console', `${HEADER}${source}\n;return typeof drive === 'function' ? drive : null`)(console)
  } catch (error) {
    return failed(describe(error))
  }
  if (!drive) return failed({ message: 'The code needs a function named drive', line: null })

  const lap = runLap(track, drive)
  return { ...lap, logs, error: lap.status === 'error' ? describe(lap.error) : null }
}
