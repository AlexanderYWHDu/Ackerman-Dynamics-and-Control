import test from 'node:test'
import assert from 'node:assert/strict'
import { RACER } from '../docs/.vitepress/sim/car.js'
import { TRACKS } from '../docs/.vitepress/sim/track.js'
import { TICK } from '../docs/.vitepress/sim/race.js'
import { runLap } from '../docs/.vitepress/sim/driver.js'
import { runPlayerCode } from '../docs/.vitepress/sim/playerCode.js'
import { OPPONENTS, createRacer } from '../docs/.vitepress/sim/opponents.js'
import { STARTER_CODE } from '../docs/.vitepress/sim/starter.js'
import { keyboardControls } from '../docs/.vitepress/sim/keyboard.js'

// Found by random search. They show that gold can be beaten.
const FAST = {
  oval: { look: 2.41, lookGain: 0.072, grip: 14.2, brake: 1.57, cut: 2.01 },
  esses: { look: 0.682, lookGain: 0.265, grip: 13.075, brake: 3.374, cut: 1.07 },
  hairpin: { look: 0.9, lookGain: 0.307, grip: 12.5, brake: 2.33, cut: 0.8 }
}

/** Steers and brakes with on/off keys only, and slows down early like a careful player. */
function keyPresser() {
  let controls = { steer: 0, throttle: 0 }
  return (car) => {
    const target = car.ahead(0.4 + 0.2 * Math.max(0, car.speed))
    const want = Math.atan((2 * (RACER.lf + RACER.lr) * Math.sin(target.angle)) / target.distance) / RACER.maxSteer
    let speed = RACER.topSpeed
    for (let d = 0; d < 4; d += 0.2) {
      speed = Math.min(speed, Math.sqrt(3.5 / Math.max(0.05, Math.abs(car.ahead(d).curvature)) + 4 * d))
    }
    const keys = {
      left: want - controls.steer > 0.08, right: want - controls.steer < -0.08,
      up: car.speed < speed, down: car.speed > speed + 0.4
    }
    controls = keyboardControls(controls, keys, car.speed, TICK)
    return controls
  }
}

for (const track of TRACKS) {
  test(`${track.id}: starter < bronze < silver < gold, and gold can be beaten by 3%`, () => {
    const starter = runPlayerCode(STARTER_CODE, track)
    assert.equal(starter.status, 'finished')
    const times = [starter.time, ...OPPONENTS.map((o) => runLap(track, o.create(track.id)).time)]
    times.forEach((time, i) => {
      assert.ok(time > 0)
      if (i) assert.ok(time < times[i - 1], `times ${times}`)
    })
    const racer = createRacer(FAST[track.id])
    const fast = runLap(track, (car) => {
      assert.ok(car.onTrack)
      return racer(car)
    })
    assert.equal(fast.error, null)
    assert.ok(fast.time < 0.97 * times.at(-1), `fast ${fast.time}, gold ${times.at(-1)}`)
  })

  test(`${track.id}: one changed number makes the starter code much faster`, () => {
    const slow = runPlayerCode(STARTER_CODE, track).time
    const quick = runPlayerCode(STARTER_CODE.replace('SPEED = 2.2', 'SPEED = 3'), track).time
    assert.ok(quick < 0.8 * slow, `${slow} -> ${quick}`)
  })

  test(`${track.id}: on/off keys are enough to beat bronze`, () => {
    const bronze = runLap(track, OPPONENTS[0].create(track.id)).time
    const keys = runLap(track, keyPresser())
    assert.equal(keys.status, 'finished')
    assert.ok(keys.time < bronze, `keys ${keys.time}, bronze ${bronze}`)
  })
}

test('full throttle leaves the track at a hairpin', () => {
  const { look, lookGain } = FAST.hairpin
  let left = false
  runLap(TRACKS[2], (car) => {
    left ||= !car.onTrack
    return { ...createRacer({ look, lookGain, grip: 4, brake: 3 })(car), throttle: 1 }
  })
  assert.ok(left)
})

test('released steering returns to the center, and steering is reduced at speed', () => {
  const none = { up: false, down: false, left: false, right: false }
  const hold = (speed, keys, c = { steer: 0, throttle: 0 }) => {
    for (let i = 0; i < 25; i++) c = keyboardControls(c, keys, speed, TICK)
    return c
  }
  const slow = hold(1, { ...none, left: true, up: true })
  assert.deepEqual(slow, { steer: 1, throttle: 1 })
  assert.ok(hold(6, { ...none, right: true }).steer > -0.5)
  assert.deepEqual(hold(1, none, slow), { steer: 0, throttle: 0 })
  assert.equal(hold(1, { ...none, left: true, right: true }).steer, 0)
})
