(function (root) {
  'use strict'

  const library = typeof module !== 'undefined' ? require('./catalog-geometry') : root.BrickCatalogGeometry
  const index = typeof module !== 'undefined' ? require('./catalog-index') : root.BrickCatalogIndex
  const available = new Map()
  const pending = new Map()
  const unitMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1]

  async function unpack(packed) {
    const decode = bytes => JSON.parse(new TextDecoder().decode(bytes))
    if (typeof module !== 'undefined') {
      return decode(require('node:zlib').gunzipSync(Buffer.from(packed, 'base64')))
    }
    const bytes = Uint8Array.from(atob(packed), byte => byte.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).json()
  }

  async function load(groups) {
    await Promise.all([...new Set(groups)].map(group => {
      if (!library[group] || available.has(group)) return null
      if (!pending.has(group)) {
        const task = unpack(library[group])
          .then(data => { available.set(group, data) })
          .finally(() => { pending.delete(group) })
        pending.set(group, task)
      }
      return pending.get(group)
    }))
  }

  function transform(matrix, point, shift) {
    const [x, y, z] = point
    return [
      matrix[0] * x + matrix[1] * y + matrix[2] * z + shift[0],
      matrix[3] * x + matrix[4] * y + matrix[5] * z + shift[1],
      matrix[6] * x + matrix[7] * y + matrix[8] * z + shift[2],
    ]
  }

  function multiply(a, b) {
    return a.map((_, index) => {
      const row = index - index % 3
      const col = index % 3
      return a[row] * b[col] + a[row + 1] * b[col + 3] + a[row + 2] * b[col + 6]
    })
  }

  function determinant([a, b, c, d, e, f, g, h, i]) {
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
  }

  function facetColor(code, inherited) {
    if (code === '16' || code === '24') return inherited
    if (/^0x2[0-9a-f]{6}$/i.test(code)) return '#' + code.slice(3)
    return index.facets[code] || inherited
  }

  function mesh(spec) {
    const files = available.get(spec.family)
    if (!files) return []
    const [minX, maxY, minZ] = spec.origin
    const result = []
    function visit(file, matrix, shift, inverted, inherited) {
      const source = files[file][1]
      let clockwise = false
      let invertNext = false
      for (const line of source.split('\n')) {
        if (line.startsWith('0 ')) {
          if (line.endsWith('INVERTNEXT')) invertNext = true
          if (line.endsWith(' CCW')) clockwise = false
          if (line.endsWith(' CW')) clockwise = true
          continue
        }
        const [type, code, ...fields] = line.split(' ')
        const hex = facetColor(code, inherited)
        if (type === '1') {
          const ref = fields.pop()
          const values = fields.map(Number)
          const next = values.slice(3)
          const reflected = determinant(next) < 0
          visit(ref, multiply(matrix, next), transform(matrix, values.slice(0, 3), shift),
            (inverted !== invertNext) !== reflected, hex)
          invertNext = false
          continue
        }
        const vertices = []
        for (let index = 0; index < fields.length; index += 3) {
          const [x, y, z] = transform(matrix, fields.slice(index, index + 3).map(Number), shift)
          vertices.push([(x - minX) / 20, (maxY - y) / 20, (z - minZ) / 20])
        }
        if (vertices.length < 3) continue
        if (clockwise === inverted) vertices.reverse()
        const [a, b, c] = vertices
        const u = b.map((value, index) => value - a[index])
        const v = c.map((value, index) => value - a[index])
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        const length = Math.hypot(...cross)
        if (length > .00000001) result.push({ vertices, hex, normal: cross.map(value => value / length), material: 1, twoSided: true })
      }
    }
    visit(spec.file, unitMatrix, [0, 0, 0], false, null)
    return result
  }

  const api = { load, mesh }
  if (typeof module !== 'undefined') module.exports = api
  else root.BrickGeometry = api
})(globalThis)
