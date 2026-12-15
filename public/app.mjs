import { styles } from './styles.mjs'
import { actions } from './actions.mjs'
const $ = (s) => document.querySelector(s)
const cards = [
  ['#portrait', 'styles', '宠物头像', '四种画风，画出你最熟悉的那张脸'],
  ['#stickers', 'dog', '专属表情包', '把它的喜怒哀乐，变成聊天里的小表情'],
  ['/bricks/', 'blocks', '积木工坊', '跟着图纸，一块一块拼出它的模样'],
]
$('.cards').innerHTML = cards
  .map(
    ([url, pic, name, text]) => `
<a href="${url}" class="card">
<div class="art"><img src="/img/${pic}.png" alt="${name}概念展示"></div>
<div class="foot"><h2>${name}</h2><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20L19 5M5 5H19V19"/></svg></div><p>${text}</p></a>`,
  )
  .join('')
$('#explore').onclick = () => {
  $('.cards').scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
  })
  $('.card').focus({ preventScroll: true })
}
$('#help').onclick = () => $('dialog').showModal()
let mode = 'home',
  file,
  busy = false,
  ready = false
const chosen = new Set(['love'])
const results = { portrait: [], stickers: [] }
let look = 'portrait'
for (const [id, [name]] of Object.entries(styles)) {
  const b = document.createElement('button')
  b.dataset.look = id
  b.innerHTML = '<img src="/img/style-' + id + '.png" alt=""><span>' + name + '</span>'
  b.onclick = () => {
    look = id
    update()
    show()
  }
  $('#styles').append(b)
}
const ids = () => (mode === 'portrait' ? [look] : [...chosen])
const label = (id) => actions[id]?.[0] || styles[id][0] + '头像'
for (const [key, [name]] of Object.entries(actions)) {
  const b = document.createElement('button')
  b.textContent = name
  b.dataset.key = key
  b.onclick = () => {
    if (chosen.has(key)) chosen.delete(key)
    else chosen.add(key)
    update()
  }
  $('#choices').append(b)
}
$('#all').onclick = () => {
  if (chosen.size === Object.keys(actions).length) chosen.clear()
  else Object.keys(actions).forEach((id) => chosen.add(id))
  update()
}
function update() {
  const stickers = mode === 'stickers'
  $('#options').hidden = !stickers
  $('#looks').hidden = stickers
  for (const b of document.querySelectorAll('#styles button')) {
    b.setAttribute('aria-pressed', b.dataset.look === look)
    b.disabled = busy
  }
  $('#all').textContent = chosen.size === Object.keys(actions).length ? '取消全选' : '全选'
  for (const b of document.querySelectorAll('#choices button')) {
    b.setAttribute('aria-pressed', chosen.has(b.dataset.key))
    b.disabled = busy
  }
  $('#go').textContent = busy
    ? '正在绘制…'
    : stickers
      ? '生成 ' + chosen.size + ' 张独立表情'
      : '生成' + label(look)
  $('#go').disabled = busy || !ids().length
  $('#copy').disabled = !ids().length
  $('#upload input').disabled = $('#all').disabled = busy
  $('#note').textContent = stickers
    ? '每个动作单独生成一张透明 PNG，可逐张加字、保存。'
    : '选一张脸部清晰的近照，每次生成一张方形头像。'
  $('#status').textContent = ready
    ? '生成时照片将发送给 OpenAI，每张单独计费。'
    : '尚未配置 API 密钥，可先体验示例或复制提示词。'
}
function show() {
  if (mode === 'home') return
  const items = results[mode]
  $('#title').textContent = items.length
    ? '我的作品'
    : mode === 'portrait'
      ? styles[look][0] + ' · 效果示例'
      : '效果示例'
  $('#results').className = items.length > 1 ? 'many' : ''
  $('#results').replaceChildren(...items)
  if (!items.length) {
    const tile = document.createElement('div')
    tile.className = 'tile'
    $('#results').append(tile)
    display(
      tile,
      mode === 'portrait' ? look : 'love',
      '/img/' + (mode === 'portrait' ? 'style-' + look : 'dog') + '.png',
      true,
    )
  }
}
function route() {
  mode = ['portrait', 'stickers'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'
  $('#home').hidden = mode !== 'home'
  $('#studio').hidden = mode === 'home'
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.classList.toggle('active', a.hash === '#' + mode))
  $('.heading h1').textContent = mode === 'portrait' ? '宠物头像' : '专属表情包'
  update()
  show()
  window.scrollTo(0, 0)
}
window.onhashchange = route
route()
fetch('/status')
  .then((r) => r.json())
  .then((v) => {
    ready = v
    update()
  })
async function select(photo) {
  if (!photo || busy) return
  const error = (msg) => ($('#status').textContent = msg)
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(photo.type) || photo.size > 10485760)
    return error('请选择 10 MB 以内的 JPG、PNG 或 WebP。')
  const img = new Image()
  img.src = URL.createObjectURL(photo)
  try {
    await img.decode()
  } catch {
    URL.revokeObjectURL(img.src)
    return error('照片读取失败，请换一张。')
  }
  if (busy) {
    URL.revokeObjectURL(img.src)
    return
  }
  const preview = $('#upload img')
  URL.revokeObjectURL(preview.src)
  preview.src = img.src
  preview.hidden = false
  $('#upload strong').textContent = '更换照片'
  file = photo
  update()
}
$('#upload input').onchange = (e) => select(e.target.files[0])
$('#upload').ondragover = (e) => e.preventDefault()
$('#upload').ondrop = (e) => {
  e.preventDefault()
  select(e.dataTransfer.files[0])
}
$('#copy').onclick = async () => {
  const reference = mode === 'portrait' ? 'style-' + look : 'dog'
  const prompts = await Promise.all(
    ids().map(async (id) => label(id) + '\n' + (await (await fetch('/prompt/' + id)).text())),
  )
  try {
    await navigator.clipboard.writeText(prompts.join('\n\n'))
    $('#status').innerHTML =
      '已复制。请逐条使用，附上宠物原照和 <a style="text-decoration:underline" download href="/img/' +
      reference +
      '.png">画风参考图</a>。'
  } catch {
    $('#status').textContent = prompts.join('\n\n')
  }
}
function button(tile, name, click) {
  const b = document.createElement('button')
  b.textContent = name
  b.onclick = click
  tile.append(b)
}
function download(url, name) {
  const a = document.createElement('a')
  a.download = '它趣-' + name + '.png'
  a.href = url
  a.click()
}
function display(tile, id, url, sample = false) {
  const name = (sample ? '示例·' : '') + label(id)
  tile.replaceChildren()
  const img = new Image()
  img.alt = name
  let save = () => download(url, name)
  if (Object.hasOwn(styles, id)) {
    tile.classList.add('avatar')
    const preview = document.createElement('div')
    preview.className = 'mini'
    const small = new Image(48, 48)
    small.alt = '圆形头像效果'
    small.src = url
    preview.append(small, styles[id][0] + ' · 圆形预览')
    tile.append(img, preview)
  } else {
    tile.innerHTML =
      '<b></b><canvas width="1024" height="1024"></canvas><input type="text" maxlength="12" placeholder="加一句话（选填）" aria-label="表情文字"><label>文字上下位置<input type="range" min="65" max="960" value="950"></label>'
    tile.querySelector('b').textContent = name
    const [caption, y] = tile.querySelectorAll('input')
    const canvas = tile.querySelector('canvas'),
      ctx = canvas.getContext('2d')
    function render() {
      if (!img.naturalWidth) return
      ctx.clearRect(0, 0, 1024, 1024)
      const size = caption.value ? 850 : 1024
      ctx.drawImage(img, (1024 - size) / 2, caption.value && y.value < 512 ? 155 : 0, size, size)
      ctx.font = 'bold 90px Microsoft YaHei,sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.strokeStyle = 'white'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 18
      ctx.strokeText(caption.value, 512, +y.value, 965)
      ctx.fillStyle = '#37261d'
      ctx.fillText(caption.value, 512, +y.value, 965)
    }
    caption.oninput = y.oninput = img.onload = render
    save = () => {
      if (img.naturalWidth) download(canvas.toDataURL(), name)
    }
  }
  img.src = url
  button(tile, '保存 PNG', save)
  if (!sample) button(tile, '再画一张', () => run([id]))
}
async function run(list, retry) {
  if (busy) return
  if (!file) {
    $('#status').textContent = '请先选择一张宠物照片。'
    return
  }
  if (!ready) {
    $('dialog').showModal()
    return
  }
  const group = results[mode],
    photo = file
  const jobs = list.map((id) => {
    const tile = retry || document.createElement('div')
    tile.className = 'tile'
    tile.textContent = label(id) + ' · 等待中'
    if (!retry) group.unshift(tile)
    return { id, tile }
  })
  busy = true
  update()
  show()
  try {
    for (const { id, tile } of jobs) {
      tile.textContent = label(id) + ' · 绘制中…'
      try {
        const r = await fetch('/generate/' + id, { method: 'POST', body: photo })
        if (!r.ok) throw Error(await r.text())
        display(tile, id, URL.createObjectURL(await r.blob()))
      } catch (e) {
        tile.textContent = label(id) + ' · ' + e.message
        button(tile, '重试', () => run([id], tile))
      }
    }
  } finally {
    busy = false
    update()
  }
}
$('#go').onclick = () => run(ids())
