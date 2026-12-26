// Saves the code draft and best laps of each track in the browser.

import { SIM_VERSION } from '../sim/race.js'

const keyOf = (trackId) => `ackermann-race:${trackId}`

const isFrame = (f) => Array.isArray(f) && f.length === 5 && f.every(Number.isFinite)
const readLap = (lap) =>
  Number.isFinite(lap?.time) && Array.isArray(lap.frames) && lap.frames.length > 1 && lap.frames.every(isFrame)
    ? lap
    : null

/** Returns { draft, manual, code }, each null if missing. manual and code: { time, frames }, code also has source. */
export function loadTrack(storage, trackId) {
  let data = null
  try {
    data = JSON.parse(storage.getItem(keyOf(trackId)))
  } catch {
    // Storage is blocked or the data is damaged: start empty
  }
  const current = data?.version === SIM_VERSION
  const code = current ? readLap(data.code) : null
  return {
    draft: typeof data?.draft === 'string' ? data.draft : null,
    manual: current ? readLap(data.manual) : null,
    code: typeof code?.source === 'string' ? code : null
  }
}

/** Returns false if the browser does not allow saving. */
export function saveTrack(storage, trackId, { draft, manual, code }) {
  // Frames are shortened to save space. The lap time stays exact, because records are compared with it.
  const round = (key, value) => (typeof value === 'number' && key !== 'time' ? Math.round(value * 1e4) / 1e4 : value)
  try {
    storage.setItem(keyOf(trackId), JSON.stringify({ version: SIM_VERSION, draft, manual, code }, round))
    return true
  } catch {
    return false
  }
}
