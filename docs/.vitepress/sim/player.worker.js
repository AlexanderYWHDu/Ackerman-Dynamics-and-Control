// Runs player code away from the page, so that an endless loop cannot freeze it.

import { runPlayerCode } from './playerCode.js'
import { TRACKS } from './track.js'

self.onmessage = ({ data }) => {
  const track = TRACKS.find((t) => t.id === data.trackId)
  const onLog = (line) => self.postMessage({ type: 'log', line })
  self.postMessage({ type: 'result', result: runPlayerCode(data.source, track, onLog) })
}
self.postMessage({ type: 'ready' })
