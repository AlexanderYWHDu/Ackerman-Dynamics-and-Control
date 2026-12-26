import test from 'node:test'
import assert from 'node:assert/strict'
import { TRACKS, pointAt } from '../docs/.vitepress/sim/track.js'
import { newRace } from '../docs/.vitepress/sim/race.js'
import { carView } from '../docs/.vitepress/sim/driver.js'
import { runPlayerCode } from '../docs/.vitepress/sim/playerCode.js'

const [oval] = TRACKS
const run = (source) => runPlayerCode(source, oval)

test('car fields: left is positive', () => {
  const race = newRace(oval)
  const p = pointAt(oval, 1)
  race.car = { ...race.car, x: p.x - 0.2 * Math.sin(p.psi), y: p.y + 0.2 * Math.cos(p.psi), psi: p.psi, vx: 2, vy: 0 }
  race.place = { s: 1, offset: 0.2 }
  const car = carView(race)
  assert.equal(car.speed, 2)
  assert.equal(car.offset, 0.2)
  assert.equal(car.trackWidth, oval.width)
  assert.equal(car.onTrack, true)
  const ahead = car.ahead(1)
  assert.ok(ahead.angle < 0, 'the line is to the right')
  assert.ok(Math.abs(ahead.distance - Math.hypot(1, 0.2)) < 0.02)
  assert.ok(car.ahead(8).curvature > 0, 'the oval turns left')
  assert.throws(() => car.ahead(), /ahead\(d\) needs a finite number/)
})

test('valid code drives, logs and gives the same result twice', () => {
  const source = `let calls = 0
function drive(car) {
  if (calls++ === 0) console.log('hi', { a: 1 }, undefined)
  return { steer: 2 * car.ahead(1).angle, throttle: car.speed < 2 ? 0.5 : 0 }
}`
  const a = run(source)
  assert.equal(a.error, null)
  assert.equal(a.status, 'finished')
  assert.deepEqual(a.logs, ['hi {"a":1} undefined'])
  assert.deepEqual(run(source), a)
})

test('syntax errors have a line', () => {
  const r = run('function drive(car) {\n  return { steer: 0,, throttle: 0 }\n}')
  assert.equal(r.status, 'error')
  assert.equal(r.error.line, 2)
  assert.ok(!/\(\d+:\d+\)/.test(r.error.message), r.error.message)
  assert.deepEqual(r.frames, [])
})

test('runtime errors have a line and keep the part before the error', () => {
  const r = run(`function drive(car) {
  if (car.time > 1) {
    missing.call()
  }
  return { steer: 0, throttle: 0.2 }
}`)
  assert.equal(r.error.line, 3)
  assert.match(r.error.message, /missing is not defined/)
  assert.ok(r.frames.length > 45 && r.frames.length < 55)
})

test('a clash with a built-in name has a line', () => {
  assert.equal(run('let a\nconst console = 1\nfunction drive() {}').error.line, 2)
})

test('a missing bracket is reported inside the code', () => {
  assert.ok(run('function drive() {\n  return 1').error.line <= 2)
})

test('errors outside drive() have a line', () => {
  assert.equal(run('\n\nnope()\nfunction drive() {}').error.line, 3)
})

for (const [name, body] of Object.entries({
  nothing: '', 'a missing field': 'return { steer: 0 }', NaN: 'return { steer: NaN, throttle: 0 }',
  text: 'return { steer: "1", throttle: 0 }', null: 'return null'
})) {
  test(`returning ${name} is explained`, () => {
    assert.match(run(`function drive(car) { ${body} }`).error.message, /drive\(\) must return/)
  })
}

test('an async drive() is explained', () => {
  assert.match(run('async function drive() { return { steer: 0, throttle: 0 } }').error.message, /drive\(\) must return/)
})

test('code without drive() is explained', () => {
  assert.match(run('const x = 1').error.message, /function named drive/)
})

test('throwing something that is not an Error is reported', () => {
  assert.match(run('function drive() { throw "oops" }').error.message, /oops/)
  assert.ok(run('function drive() { throw null }').error.message)
  assert.ok(run('function drive() { throw { get stack() { throw 1 } } }').error.message)
})

test('controls out of range are clamped', () => {
  const at = (value) => run(`function drive(car) { return { steer: 0, throttle: car.time < 1 ? ${value} : NaN } }`).frames
  assert.deepEqual(at(50), at(1))
})

test('only the last 200 log lines are kept, and odd values can be logged', () => {
  const r = run(`const loop = {}; loop.self = loop
let i = 0
function drive() { console.log(i++, loop, 1n, () => 1); return i > 300 ? 0 : { steer: 0, throttle: 0 } }`)
  assert.equal(r.logs.length, 200)
  assert.match(r.logs.at(-1), /^300 /)
})

test('log lines are also passed on at once', () => {
  const lines = []
  runPlayerCode('console.log("a"); console.log("b"); function drive() {}', oval, (line) => lines.push(line))
  assert.deepEqual(lines, ['a', 'b'])
})
