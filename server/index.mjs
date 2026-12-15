import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { generate, getPrompt, validId, configured } from './images.mjs'
const instance = createHash('sha256').update(import.meta.url).digest('hex')
let port = Number(process.env.PORT || 3198)
let host = '127.0.0.1:' + port
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.png': 'image/png',
  '.json': 'application/json',
}
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.headers.host !== host) return res.writeHead(403).end()
  if (req.url === '/health') return res.end(instance)
  if (req.method === 'POST' && req.url.startsWith('/generate/')) {
    try {
      await generate(req, res, host)
    } catch {
      res.writeHead(502).end('生成超时或网络异常，请重试')
    }
    return
  }
  if (req.url.startsWith('/prompt/')) {
    const id = req.url.slice(8)
    return res.end(validId(id) ? getPrompt(id) : '')
  }
  if (req.url === '/status') return res.end(JSON.stringify(configured))
  let path
  try {
    path = decodeURIComponent(req.url.split('?')[0])
  } catch {
    return res.writeHead(400).end()
  }
  if (path.endsWith('/')) path += 'index.html'
  if (!/^\/[a-zA-Z0-9_一-龥/-]+\.[a-z]+$/.test(path) || !types[extname(path)])
    return res.writeHead(404).end()
  try {
    const data = readFileSync(new URL('../public' + path, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(path)] }).end(data)
  } catch {
    res.writeHead(404).end()
  }
})
function openSite() {
  console.log('它趣 http://' + host)
  if (process.argv.includes('--open') && process.platform === 'win32') {
    spawn('explorer.exe', ['http://' + host + '/'], { windowsHide: true }).on('error', () =>
      console.log('请在浏览器打开上方地址'),
    )
  }
}
const first = port
server.on('error', async (error) => {
  if (error.code !== 'EADDRINUSE' && error.code !== 'EACCES') throw error
  try {
    const r = await fetch('http://' + host + '/health', {
      signal: AbortSignal.timeout(1800),
      redirect: 'error',
    })
    if (r.ok && (await r.text()) === instance) {
      console.log('它趣已在运行。')
      openSite()
      return
    }
  } catch {}
  if (port >= first + 8) throw error
  host = '127.0.0.1:' + ++port
  server.listen(port, '127.0.0.1')
})
server.on('listening', openSite)
server.listen(port, '127.0.0.1')
