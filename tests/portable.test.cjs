const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const { readBlueprint } = require('../public/bricks/blueprint.js')

test('离线文件只有用户指定的图纸，脚本与样式全部内嵌', () => {
  const source = 'public/bricks/山间小屋.json'
  const out = 'artifacts/test-house.html'
  execFileSync(process.execPath, ['tools/portable.cjs', source, out])
  const html = readFileSync(out, 'utf8')
  assert.equal(html.split('id="embedded-blueprint"').length, 2)
  const payload = html.split('id="embedded-blueprint"')[1].split('>')[1].split('<')[0]
  assert.deepEqual(readBlueprint(payload), readBlueprint(readFileSync(source, 'utf8')))
  assert.doesNotMatch(html, /<script[^>]* src=|<link rel="stylesheet"|href=".\/manual.html"/)
})
