export const STARTER_CODE = `// drive(car) runs 50 times per second.
// Try other values for SPEED and LOOK first.
// Then slow down only where you need to.

const SPEED = 2.2   // m/s
const LOOK = 0.9    // m

function drive(car) {
  // A point on the center line ahead of the car
  const target = car.ahead(LOOK)
  return {
    // -1 is full right, 1 is full left
    steer: 2 * target.angle,
    // -1 is full brake, 1 is full throttle
    throttle: SPEED - car.speed
  }
}
`
