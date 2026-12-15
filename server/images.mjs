import { readFileSync } from 'node:fs'
import { styles } from '../public/styles.mjs'
import { actions } from '../public/actions.mjs'
const read = (file) => readFileSync(new URL('../' + file, import.meta.url))
const avatar = read('prompts/avatar.md').toString().split('\n').slice(1).join('\n').trim()
const stickerPrompt = read('prompts/sticker.md').toString().split('\n').slice(1).join('\n').trim()
const key = process.env.OPENAI_API_KEY
export const configured = Boolean(key)
export const validId = (id) => Object.hasOwn(styles, id) || Object.hasOwn(actions, id)
export function getPrompt(id) {
  const sticker = !Object.hasOwn(styles, id)
  return sticker
    ? stickerPrompt.replace('{action}', actions[id][1])
    : avatar + '\n' + styles[id].join('。')
}
let busy = 0
export async function generate(req, res, host) {
  if (req.headers.origin !== 'http://' + host) return res.writeHead(403).end()
  if (!key) return res.writeHead(503).end('请先配置 OPENAI_API_KEY 并重启服务')
  const id = req.url.slice('/generate/'.length)
  const sticker = !Object.hasOwn(styles, id)
  if (!validId(id)) return res.writeHead(400).end('未知表情')
  if (busy >= 4) return res.writeHead(429).end('任务较多，请稍后重试')
  const chunks = []
  let length = 0
  for await (const part of req) {
    if ((length += part.length) > 10 * 1024 * 1024)
      return res.writeHead(413).end('照片请小于 10 MB')
    chunks.push(part)
  }
  const photo = Buffer.concat(chunks)
  const mime = photo.toString('hex', 0, 8).startsWith('ffd8ff')
    ? 'jpeg'
    : photo.toString('hex', 0, 8) === '89504e470d0a1a0a'
      ? 'png'
      : photo.toString('ascii', 8, 12) === 'WEBP'
        ? 'webp'
        : null
  if (!mime) return res.writeHead(400).end('请上传 JPG、PNG 或 WebP')
  const data = new FormData()
  const prompt = getPrompt(id)
  for (const [k, v] of Object.entries({
    model: 'gpt-image-1.5',
    prompt,
    n: '1',
    size: '1024x1024',
    output_format: 'png',
    quality: 'medium',
    background: sticker ? 'transparent' : 'opaque',
  }))
    data.set(k, v)
  data.append('image[]', new Blob([photo], { type: 'image/' + mime }), 'photo.' + mime)
  data.append(
    'image[]',
    new Blob([read('public/img/' + (sticker ? 'dog' : 'style-' + id) + '.png')], {
      type: 'image/png',
    }),
    'style.png',
  )
  busy++
  try {
    const answer = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: data,
      signal: AbortSignal.timeout(240000),
    })
    if (!answer.ok)
      return res
        .writeHead(502)
        .end(
          {
            401: '请核对 API 密钥',
            403: '请检查模型访问权限',
            429: '请检查额度或稍后重试',
            400: '服务未接受请求，请检查照片或模型配置',
          }[answer.status] || '生成服务暂时不可用',
        )
    const png = (await answer.json()).data[0].b64_json
    res.writeHead(200, { 'Content-Type': 'image/png' }).end(Buffer.from(png, 'base64'))
  } finally {
    busy--
  }
}
