const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { readBlueprint, shareURL } = require('./dist/blueprint')

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('用法：node portable.cjs <图纸.json> <图纸.html>')
  process.exit(1)
}

const source = file => readFileSync(join(__dirname, 'dist', file), 'utf8')
const model = readBlueprint(readFileSync(input, 'utf8'))
const key = createHash('sha256').update(JSON.stringify(model)).digest('hex').slice(0, 20)
const shell = source('index.html')
const scripts = [...shell.matchAll(/<script defer src="\.\/([a-z-]+\.js)"><\/script>/g)].map(match => match[1])
const payload = shareURL(model, '')
const inline = scripts.map(file => `<script>\n${source(file)}\n</script>`).join('\n')
const outputHTML = shell
  .replace('<link rel="stylesheet" href="./style.css">', () => `<style>\n${source('style.css')}\n</style>`)
  .replace(/  <script defer src="\.\/[^"]+"><\/script>\r?\n/g, '')
  .replace('</body>', () => `<script id="embedded-blueprint" type="text/plain" data-draft="${key}">${payload}</script>\n${inline}\n</body>`)

writeFileSync(output, outputHTML, 'utf8')
