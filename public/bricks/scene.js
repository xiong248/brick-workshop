(function (root) {
  'use strict'

  const { catalog, colors, footprint } = root.BrickBlueprint
  const plateHeight = .4
  const studHeight = .215
  const meshCache = new Map()
  const thumbnailCache = new Map()
  const poses = { orbit: [.61, .49], front: [0, 0], right: [Math.PI / 2, 0], top: [0, Math.PI / 2] }

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const minus = (a, b) => a.map((value, index) => value - b[index])
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = a => { const magnitude = Math.hypot(...a); return a.map(value => value / magnitude) }
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
  const average = values => values.reduce((sum, value) => sum + value, 0) / values.length
  const light = unit([-.48, .85, .58])
  const softLight = unit([.65, .3, -.6])

  function face(vertices, inside, material = 1) {
    let normal = unit(cross(minus(vertices[1], vertices[0]), minus(vertices[2], vertices[0])))
    if (dot(normal, minus(vertices[0], inside)) < 0) {
      vertices = [...vertices].reverse()
      normal = normal.map(value => -value)
    }
    return { vertices, normal, material }
  }

  function shell(faces, rings, inside, cap = 1) {
    faces.push(face(rings[0], inside, .96), face(rings.at(-1), inside, cap))
    for (let number = 0; number < rings.length - 1; number++) {
      const low = rings[number]
      const high = rings[number + 1]
      for (let i = 0; i < low.length; i++) {
        const next = (i + 1) % low.length
        faces.push(face([low[i], low[next], high[next], high[i]], inside))
      }
    }
  }

  function rectangle(w, d, y, inset) {
    return [[inset, y, inset], [w - inset, y, inset], [w - inset, y, d - inset], [inset, y, d - inset]]
  }

  function cylinder(faces, x, z, y, height, radius, segments, material) {
    const ring = (altitude, size) => Array.from({ length: segments }, (_, index) => {
      const rad = index * 2 * Math.PI / segments
      return [x + Math.cos(rad) * size, altitude, z + Math.sin(rad) * size]
    })
    const bevel = Math.min(.022, height / 4)
    shell(faces, [
      ring(y, radius - bevel), ring(y + bevel, radius),
      ring(y + height - bevel, radius), ring(y + height, radius - bevel)
    ], [x, y + height / 2, z], material)
  }

  function slope(faces, h) {
    const outline = [[.024, 0], [1.976, 0], [1.976, .28], [.995, h], [.024, h]]
    const left = outline.map(([z, y]) => [.018, y, z])
    const right = outline.map(([z, y]) => [1.982, y, z])
    const inside = [1, .39, .72]
    faces.push(face(left, inside), face(right, inside))
    for (let i = 0; i < outline.length; i++) {
      const next = (i + 1) % outline.length
      faces.push(face([left[i], left[next], right[next], right[i]], inside))
    }
  }

  function mesh(part) {
    if (meshCache.has(part)) return meshCache.get(part)
    const spec = catalog[part]
    const { w, d, h, shape } = spec
    if (shape === 'ldraw') {
      const faces = root.BrickGeometry.mesh(spec)
      if (faces.length) {
        if (meshCache.size >= 140) meshCache.delete(meshCache.keys().next().value)
        meshCache.set(part, faces)
      }
      return faces
    }
    const height = h * plateHeight
    const faces = []
    if (shape === 'slope') {
      slope(faces, height)
    } else if (shape === 'round' || shape === 'disc') {
      cylinder(faces, .5, .5, 0, height, .479, 20, 1.025)
    } else {
      const edge = .016
      const bevel = shape === 'tile' ? .039 : .028
      shell(faces, [
        rectangle(w, d, 0, edge + bevel), rectangle(w, d, bevel, edge),
        rectangle(w, d, height - bevel, edge), rectangle(w, d, height, edge + bevel)
      ], [w / 2, height / 2, d / 2], 1.018)
    }
    if (shape !== 'tile' && shape !== 'disc') {
      for (let x = 0; x < w; x++) {
        for (let z = 0; z < (shape === 'slope' ? 1 : d); z++) {
          cylinder(faces, x + .5, z + .5, height, studHeight, .30, 12, 1.055)
        }
      }
    }
    meshCache.set(part, faces)
    return faces
  }

  function orient(x, z, w, d, rotation) {
    if (rotation === 90) return [d - z, x]
    if (rotation === 180) return [w - x, d - z]
    if (rotation === 270) return [z, w - x]
    return [x, z]
  }

  function rotateNormal(normal, rotation) {
    const [x, z] = orient(normal[0], normal[2], 0, 0, rotation)
    return [x, normal[1], z]
  }

  function cameraAxes(yaw, pitch) {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    return {
      eye: [sin * Math.cos(pitch), Math.sin(pitch), cos * Math.cos(pitch)],
      right: [cos, 0, -sin],
      up: [-sin * Math.sin(pitch), Math.cos(pitch), -cos * Math.sin(pitch)]
    }
  }

  function projection(axes, target, anchor, scale) {
    return point => {
      const relative = minus(point, target)
      return [anchor[0] + dot(relative, axes.right) * scale, anchor[1] - dot(relative, axes.up) * scale, dot(relative, axes.eye)]
    }
  }

  function rgb(hex) {
    const value = Number.parseInt(hex.slice(1), 16)
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
  }

  function litColor(base, normal, material, selected) {
    const direct = Math.max(0, dot(normal, light))
    const shade = (.62 + .38 * direct + .12 * Math.max(0, dot(normal, softLight))) * material
    const reflection = Math.max(...base) < 44 ? 24 * direct : 0
    return base.map((channel, index) => clamp((channel * shade + reflection + (selected ? [16, 11, 6][index] : 0)) / 255, 0, 1))
  }

  function projectedFaces(pieces, axes, project, spread = 0, selected = null) {
    const faces = []
    for (const piece of pieces) {
      const { w, d } = catalog[piece.part]
      const color = rgb(colors[piece.color][1])
      const transparent = colors[piece.color][2]
      const offset = piece.y * plateHeight + (piece.layer - 1) * spread
      for (const surface of mesh(piece.part)) {
        let normal = rotateNormal(surface.normal, piece.rotation)
        const facing = dot(normal, axes.eye)
        if (!surface.twoSided && facing < .0001) continue
        if (surface.twoSided && facing < 0) normal = normal.map(value => -value)
        const points = surface.vertices.map(([x, y, z]) => {
          const [px, pz] = orient(x, z, w, d, piece.rotation)
          return project([piece.x + px, y + offset, piece.z + pz])
        })
        const base = surface.hex ? rgb(surface.hex) : color
        faces.push({ points, color: litColor(base, normal, surface.material, piece.id === selected),
          alpha: transparent && !surface.hex ? .43 : 1, id: piece.id, depth: average(points.map(point => point[2])) })
      }
    }
    return faces
  }

  function paintFaces(context, faces) {
    faces.sort((a, b) => a.depth - b.depth)
    for (const { points, color, alpha } of faces) {
      context.fillStyle = `rgba(${color.map(channel => Math.round(channel * 255)).join(',')},${alpha})`
      context.beginPath()
      context.moveTo(points[0][0], points[0][1])
      for (const [x, y] of points.slice(1)) context.lineTo(x, y)
      context.closePath()
      context.fill()
      context.strokeStyle = context.fillStyle
      context.lineWidth = .5
      if (alpha === 1) context.stroke()
    }
  }

  function webglPainter(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true })
    if (!gl) return null
    function shader(type, source) {
      const value = gl.createShader(type)
      gl.shaderSource(value, source)
      gl.compileShader(value)
      if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(value))
      return value
    }
    const program = gl.createProgram()
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec3 p; attribute vec4 c; varying vec4 color; void main(){gl_Position=vec4(p,1.0);color=c;}'))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec4 color; void main(){gl_FragColor=color;}'))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (const [name, length, offset] of [['p', 3, 0], ['c', 4, 12]]) {
      const index = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index, length, gl.FLOAT, false, 28, offset)
    }
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    return (faces, width, height, outline) => {
      const values = []
      function write([x, y, depth], color, alpha = 1, above = 0) {
        values.push(x * 2 / width - 1, 1 - y * 2 / height, -depth / 650 - above, ...color, alpha)
      }
      function triangleFace({ points, color, alpha }) {
        for (let i = 1; i < points.length - 1; i++) {
          write(points[0], color, alpha)
          write(points[i], color, alpha)
          write(points[i + 1], color, alpha)
        }
      }
      const translucent = []
      for (const facet of faces) {
        if (facet.alpha === 1) triangleFace(facet)
        else translucent.push(facet)
      }
      const opaque = values.length / 7
      translucent.sort((a, b) => a.depth - b.depth).forEach(triangleFace)
      const triangles = values.length / 7
      for (const [a, b] of outline) {
        write(a, [.035, .37, .29], 1, .00009)
        write(b, [.035, .37, .29], 1, .00009)
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, opaque)
      if (opaque < triangles) {
        gl.enable(gl.BLEND)
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.depthMask(false)
        gl.drawArrays(gl.TRIANGLES, opaque, triangles - opaque)
        gl.depthMask(true)
        gl.disable(gl.BLEND)
      }
      gl.drawArrays(gl.LINES, triangles, values.length / 7 - triangles)
    }
  }

  function depthAt(point, a, b, c) {
    const determinant = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if (Math.abs(determinant) < 1e-8) return -Infinity
    const u = ((b[1] - c[1]) * (point[0] - c[0]) + (c[0] - b[0]) * (point[1] - c[1])) / determinant
    const v = ((c[1] - a[1]) * (point[0] - c[0]) + (a[0] - c[0]) * (point[1] - c[1])) / determinant
    const w = 1 - u - v
    return Math.min(u, v, w) >= 0 ? u * a[2] + v * b[2] + w * c[2] : -Infinity
  }

  function bounds(pieces, spread) {
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (const piece of pieces) {
      const spec = catalog[piece.part]
      const [w, d] = spec.shape === 'ldraw' ? (piece.rotation % 180 ? [spec.d, spec.w] : [spec.w, spec.d]) : footprint(piece.part, piece.rotation)
      const y = piece.y * plateHeight + (piece.layer - 1) * spread
      const low = [piece.x, y, piece.z]
      const high = [piece.x + w, y + (spec.size?.[1] || spec.h * plateHeight + studHeight), piece.z + d]
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], low[i])
        max[i] = Math.max(max[i], high[i])
      }
    }
    return pieces.length ? [min, max] : [[-2, 0, -2], [2, 4, 2]]
  }

  function boundsCorners([min, max]) {
    return [min[0], max[0]].flatMap(x => [min[1], max[1]].flatMap(y => [min[2], max[2]].map(z => [x, y, z])))
  }

  function selectionOutline(piece, project, spread) {
    if (!piece) return []
    const y = piece.y * plateHeight + (piece.layer - 1) * spread + .012
    const { w, d, h, shape } = catalog[piece.part]
    const outline = shape === 'slope'
      ? [[.016, .016, .016], [1.984, .016, .016], [1.984, h * plateHeight, .016], [.016, h * plateHeight, .016]]
      : rectangle(w, d, .017, .012)
    function corner([x, height, z]) {
      const [px, pz] = orient(x, z, w, d, piece.rotation)
      return project([piece.x + px, height + y, piece.z + pz])
    }
    const [min, max] = bounds([piece], spread)
    const box = boundsCorners([min, max])
    const output = []
    for (let i = 0; i < box.length; i++) {
      for (const bit of [1, 2, 4]) {
        const end = i ^ bit
        if (end <= i) continue
        const start = box[i]
        const delta = minus(box[end], start)
        const middleStart = start.map((value, index) => value + delta[index] * .24)
        const middleEnd = start.map((value, index) => value + delta[index] * .76)
        output.push([project(start), project(middleStart)], [project(middleEnd), project(box[end])])
      }
    }
    if (shape !== 'slope') {
      const points = outline.map(corner)
      for (let i = 0; i < points.length; i++) output.push([points[i], points[(i + 1) % points.length]])
    }
    return output
  }

  class Scene {
    constructor(canvas, floor, onPick, onCamera) {
      this.canvas = canvas
      this.floor = floor
      this.floorContext = floor.getContext('2d')
      this.onPick = onPick
      this.onCamera = onCamera
      this.pieces = []
      this.reference = []
      this.spread = 0
      this.zoom = 1
      this.pan = [0, 0]
      this.yaw = poses.orbit[0]
      this.pitch = poses.orbit[1]
      this.target = [0, 1, 0]
      this.faces = []
      this.gl = webglPainter(canvas)
      this.context = this.gl ? null : canvas.getContext('2d')
      this.resizeObserver = new ResizeObserver(() => this.requestDraw())
      this.resizeObserver.observe(canvas)
      this.bind()
    }

    bind() {
      let drag
      this.canvas.addEventListener('pointerdown', event => {
        if (drag || event.button > 2) return
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false, pan: event.button !== 0 || event.shiftKey }
        this.canvas.setPointerCapture(event.pointerId)
      })
      this.canvas.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return
        if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return
        drag.moved = true
        this.canvas.classList.add('dragging')
        const dx = event.clientX - drag.lastX
        const dy = event.clientY - drag.lastY
        if (drag.pan) {
          this.pan[0] += dx
          this.pan[1] += dy
        } else {
          this.yaw -= dx * .009
          this.pitch = clamp(this.pitch + dy * .009, -1.43, Math.PI / 2)
          this.onCamera(this.zoom, 'custom')
        }
        drag.lastX = event.clientX
        drag.lastY = event.clientY
        this.requestDraw()
      })
      const end = event => {
        if (drag?.id !== event.pointerId) return
        if (event.type === 'pointerup' && !drag.moved && !drag.pan) this.pick(event)
        drag = null
        this.canvas.classList.remove('dragging')
      }
      this.canvas.addEventListener('pointerup', end)
      this.canvas.addEventListener('pointercancel', end)
      this.canvas.addEventListener('lostpointercapture', end)
      this.canvas.addEventListener('contextmenu', event => event.preventDefault())
      this.canvas.addEventListener('wheel', event => {
        event.preventDefault()
        this.changeZoom(Math.exp(-clamp(event.deltaY, -200, 200) * .0025))
      }, { passive: false })
    }

    set(pieces, reference, selected, spread) {
      this.pieces = pieces
      this.reference = reference
      this.selected = selected
      this.spread = spread
      this.requestDraw()
    }

    changeZoom(factor) {
      this.zoom = clamp(this.zoom * factor, .35, 4)
      this.onCamera(this.zoom)
      this.requestDraw()
    }

    pose(name) {
      ;[this.yaw, this.pitch] = poses[name]
      this.fit()
      this.onCamera(this.zoom, name)
    }

    fit() {
      this.zoom = 1
      this.pan = [0, 0]
      this.fitBounds = bounds(this.reference, this.spread)
      this.target = this.fitBounds[0].map((value, index) => (value + this.fitBounds[1][index]) / 2)
      const axes = cameraAxes(this.yaw, this.pitch)
      const corners = boundsCorners(this.fitBounds)
      const scaledWidth = corners.map(point => dot(point, axes.right))
      const scaledHeight = corners.map(point => dot(point, axes.up))
      this.fitWidth = Math.max(...scaledWidth) - Math.min(...scaledWidth)
      this.fitHeight = Math.max(...scaledHeight) - Math.min(...scaledHeight)
      this.onCamera(this.zoom)
      this.requestDraw()
    }

    requestDraw() {
      if (this.pending) return
      this.pending = requestAnimationFrame(() => {
        this.pending = 0
        this.draw()
      })
    }

    drawFloor(project, width, height, pixelRatio) {
      const context = this.floorContext
      if (!context) return
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, width, height)
      const [min, max] = bounds(this.pieces, 0)
      const centerX = (min[0] + max[0]) / 2
      const centerZ = (min[2] + max[2]) / 2
      const radius = Math.max(max[0] - min[0], max[2] - min[2], 9) * 1.6
      const stride = Math.max(1, Math.ceil(radius / 27))
      for (let x = Math.floor(centerX - radius); x <= centerX + radius; x += stride) {
        for (let z = Math.floor(centerZ - radius); z <= centerZ + radius; z += stride) {
          const normalized = Math.hypot(x - centerX, z - centerZ) / radius
          if (normalized >= 1) continue
          const [px, py] = project([x, -.06, z])
          if (px < 0 || px > width || py < 0 || py > height) continue
          context.fillStyle = `rgba(101,132,144,${.26 * (1 - normalized * normalized)})`
          context.beginPath()
          context.arc(px, py, .9, 0, 2 * Math.PI)
          context.fill()
        }
      }
      if (!this.pieces.length || this.pitch < .08) return
      const ground = this.pieces.filter(piece => piece.y <= 1)
      if (!ground.length) return
      const [lower, upper] = bounds(ground, 0)
      const points = [[lower[0], lower[2]], [upper[0], lower[2]], [upper[0], upper[2]], [lower[0], upper[2]]]
        .map(([x, z]) => project([x + .28, -.08, z + .28]))
      context.save()
      context.shadowColor = '#394b6194'
      context.shadowBlur = 17 * pixelRatio
      context.fillStyle = '#3a52624f'
      context.beginPath()
      context.moveTo(points[0][0], points[0][1])
      for (const [x, y] of points.slice(1)) context.lineTo(x, y)
      context.closePath()
      context.fill()
      context.restore()
    }

    draw() {
      const width = this.canvas.clientWidth
      const height = this.canvas.clientHeight
      if (!width || !height) return
      const pixelRatio = Math.min(devicePixelRatio || 1, 2)
      for (const canvas of [this.floor, this.canvas]) {
        const w = Math.round(width * pixelRatio)
        const h = Math.round(height * pixelRatio)
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      }
      const axes = cameraAxes(this.yaw, this.pitch)
      const anchor = [width * .5 + this.pan[0], height * .535 + this.pan[1]]
      const scale = Math.min(width * .82 / Math.max(1, this.fitWidth || 10), height * .73 / Math.max(1, this.fitHeight || 10)) * this.zoom
      const project = projection(axes, this.target, anchor, scale)
      this.drawFloor(project, width, height, pixelRatio)
      this.faces = projectedFaces(this.pieces, axes, project, this.spread, this.selected)
      const outline = selectionOutline(this.pieces.find(piece => piece.id === this.selected), project, this.spread)
      if (this.gl) {
        this.gl(this.faces, width, height, outline)
      } else if (this.context) {
        this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
        this.context.clearRect(0, 0, width, height)
        paintFaces(this.context, this.faces)
        this.context.strokeStyle = '#086751'
        this.context.lineWidth = 1
        for (const [a, b] of outline) {
          this.context.beginPath()
          this.context.moveTo(a[0], a[1])
          this.context.lineTo(b[0], b[1])
          this.context.stroke()
        }
      }
    }

    pick(event) {
      const rect = this.canvas.getBoundingClientRect()
      const at = [event.clientX - rect.left, event.clientY - rect.top]
      let selected = null
      let closest = -Infinity
      for (const { points, id } of this.faces) {
        for (let i = 1; i < points.length - 1; i++) {
          const depth = depthAt(at, points[0], points[i], points[i + 1])
          if (depth > closest) { closest = depth; selected = id }
        }
      }
      this.onPick(selected)
    }
  }

  function thumbnail(canvas, part, color, view = 'orbit') {
    const cacheKey = part + ':' + color + ':' + view
    if (!thumbnailCache.has(cacheKey)) {
      const cached = document.createElement('canvas')
      const width = 180
      const height = 126
      cached.width = width
      cached.height = height
      const context = cached.getContext('2d')
      const { w, d, h, size } = catalog[part]
      const altitude = size?.[1] || h * plateHeight
      const axes = cameraAxes(...(view === 'orbit' ? [.58, .44] : poses[view]))
      const target = [w / 2, altitude / 2, d / 2]
      const corners = boundsCorners([[0, 0, 0], [w, altitude, d]])
      const span = axis => Math.max(...corners.map(point => dot(point, axis))) - Math.min(...corners.map(point => dot(point, axis)))
      const scale = Math.min(121 / Math.max(.3, span(axes.right)), 80 / Math.max(.3, span(axes.up)))
      const project = projection(axes, target, [width / 2, height / 2 + 2], scale)
      const piece = { part, color, x: 0, y: 0, z: 0, rotation: 0, layer: 1 }
      context.fillStyle = '#243f502b'
      context.filter = 'blur(4px)'
      const [shadowX, shadowY] = project([w / 2 + .16, -.1, d / 2 + .16])
      context.beginPath()
      context.ellipse(shadowX, shadowY, Math.min(55, scale * (w + d) * .32), 11, 0, 0, 2 * Math.PI)
      context.fill()
      context.filter = 'none'
      paintFaces(context, projectedFaces([piece], axes, project))
      if (thumbnailCache.size >= 140) thumbnailCache.delete(thumbnailCache.keys().next().value)
      thumbnailCache.set(cacheKey, cached)
    }
    const image = thumbnailCache.get(cacheKey)
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
  }

  root.BrickScene = { Scene, thumbnail }
})(globalThis)
