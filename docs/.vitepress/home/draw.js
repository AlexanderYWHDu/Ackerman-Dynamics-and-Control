// Drawing shared by the home page animations. Colors come from the --map-* variables in theme/style.css.

export function readColors(element) {
  const css = getComputedStyle(element)
  return Object.fromEntries(['unknown', 'free', 'wall', 'laser', 'path'].map((name) => [name, css.getPropertyValue(`--map-${name}`).trim()]))
}

/** Top view of the car. size is its wheelbase in the units of the canvas. */
export function drawCar(c, { x, y, a }, steer, size, colors) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(size / 22, size / 22)
  c.fillStyle = colors.wall
  for (const side of [-9, 9]) {
    for (const [along, turn] of [[-11, 0], [11, steer]]) {
      c.save()
      c.translate(along, side)
      c.rotate(turn)
      c.fillRect(-5, -2.5, 10, 5)
      c.restore()
    }
  }
  c.fillStyle = colors.laser
  c.beginPath()
  c.roundRect(-18, -8, 36, 16, 4)
  c.fill()
  c.fillStyle = '#fff'
  c.beginPath()
  c.arc(0, 0, 4.5, 0, 2 * Math.PI)
  c.fill()
  c.restore()
}

/** Paints a mapping run. Scans that are already on the map are kept in two layers and only redrawn when they move. */
export function createMapPainter(canvas, world) {
  const c = canvas.getContext('2d')
  const free = document.createElement('canvas')
  const walls = document.createElement('canvas')
  let drawn = 0
  let signature = ''
  let first = null

  return function paint(mapper, colors, scale) {
    const { keys, pose, scan, revision, phase } = mapper
    const next = [scale, revision, ...Object.values(colors)].join()
    if (next !== signature || keys[0] !== first) {
      for (const layer of [canvas, free, walls]) {
        const [w, h] = [Math.round(world.width * scale), Math.round(world.height * scale)]
        if (layer.width !== w || layer.height !== h) Object.assign(layer, { width: w, height: h })
        else layer.getContext('2d').clearRect(0, 0, w, h)
      }
      signature = next
      first = keys[0]
      drawn = 0
    }
    const [f, w] = [free.getContext('2d'), walls.getContext('2d')]
    f.fillStyle = colors.free
    w.fillStyle = colors.wall
    if (drawn === 0) {
      // While the map straightens it is redrawn in every frame, so half of the free space has to do
      const every = phase === 'closing' ? 2 : 1
      for (let i = 0; i < keys.length; i += every) stampFree(f, keys[i], scale, every)
      paintWalls(w, keys, colors.wall, scale)
      drawn = keys.length
    }
    for (; drawn < keys.length; drawn++) {
      stampFree(f, keys[drawn], scale, 1)
      stampWalls(w, keys[drawn], scale)
    }

    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = colors.unknown
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.drawImage(free, 0, 0)
    c.drawImage(walls, 0, 0)
    c.setTransform(scale, 0, 0, scale, 0, 0)

    c.strokeStyle = c.fillStyle = colors.path
    c.lineWidth = 2
    c.beginPath()
    for (const k of keys) c.lineTo(k.x, k.y)
    if (phase !== 'done') c.lineTo(pose.x, pose.y)
    c.stroke()
    c.beginPath()
    for (const k of keys) {
      c.moveTo(k.x + 2.6, k.y)
      c.arc(k.x, k.y, 2.6, 0, 2 * Math.PI)
    }
    c.fill()

    if (phase !== 'closing') drawLaser(c, pose, scan, colors)
    drawCar(c, pose, mapper.steer, 22, colors)
  }
}

/** Calls visit(px, py) for the points of a scan in canvas pixels. */
function eachPoint({ x, y, a, scan: { points, hits } }, scale, every, onlyHits, visit) {
  const [cos, sin] = [Math.cos(a) * scale, Math.sin(a) * scale]
  for (let i = 0; i < hits.length; i += every) {
    if (onlyHits && !hits[i]) continue
    visit(x * scale + cos * points[2 * i] - sin * points[2 * i + 1], y * scale + sin * points[2 * i] + cos * points[2 * i + 1])
  }
}

function stampFree(c, key, scale, every) {
  c.beginPath()
  eachPoint(key, scale, every, false, (px, py) => c.lineTo(px, py))
  c.fill()
}

function stampWalls(c, key, scale) {
  const dot = Math.max(1, Math.round(2.6 * scale))
  eachPoint(key, scale, 1, true, (px, py) => c.fillRect(Math.round(px - dot / 2), Math.round(py - dot / 2), dot, dot))
}

/** Same as stampWalls for all scans at once, but much faster because it writes the pixels itself. */
function paintWalls(c, keys, color, scale) {
  const { width, height } = c.canvas
  const image = c.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  // The color is given as #rrggbb, and pixels are stored as red, green, blue, alpha
  const value = new Uint32Array(Uint8Array.of(...[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), 255).buffer)[0]
  const dot = Math.max(1, Math.round(2.6 * scale))
  for (const key of keys) {
    eachPoint(key, scale, 1, true, (px, py) => {
      const [left, top] = [Math.round(px - dot / 2), Math.round(py - dot / 2)]
      for (let y = Math.max(0, top); y < Math.min(height, top + dot); y++) {
        for (let x = Math.max(0, left); x < Math.min(width, left + dot); x++) pixels[y * width + x] = value
      }
    })
  }
  c.putImageData(image, 0, 0)
}

export function drawLaser(c, pose, { points, hits }, colors, dot = 4) {
  c.save()
  c.translate(pose.x, pose.y)
  c.rotate(pose.a)
  c.strokeStyle = c.fillStyle = colors.laser
  c.lineWidth = dot / 4
  c.globalAlpha = 0.18
  c.beginPath()
  for (let i = 0; i < hits.length; i += 3) {
    c.moveTo(0, 0)
    c.lineTo(points[2 * i], points[2 * i + 1])
  }
  c.stroke()
  c.globalAlpha = 1
  for (let i = 0; i < hits.length; i++) if (hits[i]) c.fillRect(points[2 * i] - dot / 2, points[2 * i + 1] - dot / 2, dot, dot)
  c.restore()
}
