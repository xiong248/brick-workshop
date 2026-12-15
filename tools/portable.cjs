const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { readBlueprint, shareURL } = require('../public/bricks/blueprint')

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('用法：node tools/portable.cjs <图纸.json> <图纸.html>')
  process.exit(1)
}

const source = (file) => readFileSync(join(__dirname, '../public/bricks', file), 'utf8')
const model = readBlueprint(readFileSync(input, 'utf8'))
const key = createHash('sha256').update(JSON.stringify(model)).digest('hex').slice(0, 20)
const shell = source('index.html')
  .replace(/<a href=".\/manual.html".*?<\/a>/, '')
  .replace('href=/ style=', 'href="#" style=')
  .replace('返回它趣首页', '积木工坊')
  .replace('← 它趣', '积木工坊')
const scripts = [...shell.matchAll(/<script defer src="\.\/([a-z-]+\.js)"><\/script>/g)].map(
  (match) => match[1],
)
const payload = shareURL(model, '')
const inline = scripts.map((file) => `<script>\n${source(file)}\n</script>`).join('\n')
const outputHTML = shell
  .replace(
    '<link rel="stylesheet" href="./style.css">',
    () => `<style>\n${source('style.css')}\n</style>`,
  )
  .replace(/  <script defer src="\.\/[^"]+"><\/script>\r?\n/g, '')
  .replace(
    '</body>',
    () =>
      `<script id="embedded-blueprint" type="text/plain" data-draft="${key}">${payload}</script>\n${inline}\n</body>`,
  )

require('node:fs').mkdirSync(require('node:path').dirname(output), { recursive: true })
writeFileSync(output, outputHTML, 'utf8')
