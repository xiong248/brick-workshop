const { test } = require('node:test')
const assert = require('node:assert/strict')
const blueprint = require('../public/bricks/blueprint.js')

const fixture = {
  version: 1,
  title: '试搭小屋',
  layers: ['地基', '墙体'],
  pieces: [
    { id: 'base', part: '3020', color: 'tan', x: -2, y: 0, z: 0, rotation: 90, layer: 1 },
    { id: 'wall', part: '3004', color: 'azure', x: 0, y: 1, z: 0, rotation: 0, layer: 2 },
  ],
}

test('chat-ready links and fenced JSON preserve every piece independently', () => {
  const url = blueprint.shareURL(fixture, 'https://example.test/#old')
  assert.deepEqual(blueprint.readBlueprint(url), fixture)
  assert.deepEqual(
    blueprint.readBlueprint('```json\n' + JSON.stringify(fixture) + '\n```'),
    fixture,
  )
})

test('imports reject unsupported design IDs and unlisted color pairings', () => {
  for (const entry of [{ part: '4000000' }, { color: 'invented' }]) {
    const data = structuredClone(fixture)
    Object.assign(data.pieces[0], entry)
    assert.throws(() => blueprint.readBlueprint(JSON.stringify(data)), /官方|零件库/)
  }
})

test('peeling a layer hides only higher layers, without changing the blueprint', () => {
  assert.deepEqual(
    blueprint.visiblePieces(fixture, 1).map((piece) => piece.id),
    ['base'],
  )
  assert.deepEqual(
    blueprint.visiblePieces(fixture, 2).map((piece) => piece.id),
    ['base', 'wall'],
  )
  assert.equal(fixture.pieces.length, 2)
})

test('official footprint rotates without changing the insertion corner', () => {
  assert.deepEqual(blueprint.footprint('3020', 0), [4, 2])
  assert.deepEqual(blueprint.footprint('3020', 90), [2, 4])
})

test('the sample contains editable parts in each of its assembly layers', () => {
  const sample = blueprint.readBlueprint(JSON.stringify(blueprint.demo))
  assert.ok(sample.pieces.length > 55)
  assert.deepEqual([...new Set(sample.pieces.map((piece) => piece.layer))], [1, 2, 3, 4, 5, 6])
})

test('the sample places every elevated piece on at least one stud below it', () => {
  const { pieces } = blueprint.demo
  for (const piece of pieces.filter((item) => item.y > 0)) {
    const [width, depth] = blueprint.footprint(piece.part, piece.rotation)
    const supported = pieces.some((base) => {
      const shape = blueprint.catalog[base.part]
      if (
        base.layer > piece.layer ||
        base.y + shape.h !== piece.y ||
        ['tile', 'disc'].includes(shape.shape)
      )
        return false
      const [w, d] = blueprint.footprint(base.part, base.rotation)
      const x = base.x + (shape.shape === 'slope' && base.rotation === 90 ? 1 : 0)
      const z = base.z + (shape.shape === 'slope' && base.rotation === 180 ? 1 : 0)
      const studWidth = shape.shape === 'slope' && base.rotation % 180 ? 1 : w
      const studDepth = shape.shape === 'slope' && !(base.rotation % 180) ? 1 : d
      return (
        piece.x < x + studWidth &&
        piece.x + width > x &&
        piece.z < z + studDepth &&
        piece.z + depth > z
      )
    })
    assert.equal(supported, true, `${piece.id} (${piece.part}) needs a stud below it`)
  }
})

test('the full catalog can find an addable tire by shape family or LEGO number', () => {
  const { catalog, findParts } = blueprint
  assert.ok(findParts('wheels', '').includes('55976'))
  assert.equal(findParts('all', '55976')[0], '55976')
  assert.ok(findParts('all', '轮胎').includes('55976'))
  assert.ok(!findParts('windows', '55976').includes('55976'))
  const tire = {
    ...fixture.pieces[1],
    part: '55976',
    color: Object.keys(catalog['55976'].variants)[0],
  }
  const project = { ...fixture, pieces: [fixture.pieces[0], tire] }
  assert.deepEqual(
    blueprint.readBlueprint(blueprint.shareURL(project, 'https://example.test/')),
    project,
  )
})

test('brick search matches everyday color names within the selected category', () => {
  for (const query of ['灰色', '蓝色', '黑色', 'grey', 'blue', 'black']) {
    assert.ok(blueprint.findParts('bricks', query).includes('3004'), query)
    assert.ok(!blueprint.findParts('bricks', query).includes('3020'), query)
  }
  assert.ok(blueprint.findParts('bricks', '灰色 1x2 标准砖').includes('3004'))
  assert.ok(!blueprint.findParts('bricks', '灰色 1x2 标准砖').includes('3001'))
})

test('color matches supply an available variant for the thumbnail and newly added part', () => {
  const expected = [
    ['灰色', 'grey'],
    ['蓝色', 'azure'],
    ['黑色', 'black'],
    ['亮蓝', 'blue'],
  ]
  for (const [query, color] of expected) {
    const results = blueprint.findPartMatches(['3004', '55976'], query)
    const brick = results.find((result) => result.part === '3004')
    assert.equal(brick.color, color, query)
    if (query !== '黑色') assert.ok(!results.some((result) => result.part === '55976'), query)
  }
})
