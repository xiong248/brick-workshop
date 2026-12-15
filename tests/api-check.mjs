import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { styles } from '../public/styles.mjs'
import { actions } from '../public/actions.mjs'
process.env.PORT = '3193'
process.env.OPENAI_API_KEY = 'stub'
const localFetch = globalThis.fetch
const source = readFileSync('public/img/cat.png')
const calls = []
globalThis.fetch = async (url, { body }) => {
  calls.push(body)
  return Response.json({ data: [{ b64_json: source.toString('base64') }] })
}
await import('../server/index.mjs')
const origin = 'http://127.0.0.1:3193'
for (const id of [...Object.keys(styles), ...Object.keys(actions)]) {
  const res = await localFetch(origin + '/generate/' + id, {
    method: 'POST',
    headers: { origin },
    body: source,
  })
  assert.equal(res.status, 200)
  const data = calls.at(-1)
  if (Object.hasOwn(styles, id))
    assert.deepEqual(
      Buffer.from(await data.getAll('image[]')[1].arrayBuffer()),
      readFileSync('public/img/style-' + id + '.png'),
    )
  assert.equal(data.get('n'), '1')
  assert.equal(data.getAll('image[]').length, 2)
  assert.ok(data.get('prompt').includes(Object.hasOwn(styles, id) ? styles[id][1] : actions[id][1]))
  assert.equal(data.get('background'), Object.hasOwn(styles, id) ? 'opaque' : 'transparent')
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), source)
}
assert.equal(calls.length, 14)
console.log('14 single image requests passed')
process.exit(0)
