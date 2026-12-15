const { model, data, palette } = book,
  colors = {
    S: '#bba984',
    P: '#ffaab4',
    R: '#df3432',
    G: '#32954a',
    T: '#00979f',
    C: '#ffe1a3',
    Y: '#ffcc24',
    D: '#62686a',
    B: '#77412c',
  }
const notes = [
  '将四块 8×8 薄板放在平桌上，拼成 16×16 的正方形。暂时用手扶住四角。',
  '先将中心 8×8 薄板跨过四块底板的接缝按紧，再补四边和四角。',
  '从后方红尾向前拼。两只粉脚各宽 3 格，脚尖之间留 4 格空隙。',
  '把尾巴往后延伸一格。按住尾根，再压紧两脚上方的连接砖。',
  '红色延续尾根，绿色铺出后背，亮黄放在前排。',
  '先装两侧青绿长砖，托住外沿再压紧。',
  '两翼各向外伸一格。先压有支撑的一端，再补中间。',
  '换成绿色覆盖翼尖，前方保持黄色。',
  '核对两翼最宽处为 14 格，压实肩部。',
  '向内收一圈，用米黄拼出围脖。',
  '前方中央用深灰砖拼出喙根，左右各留米黄。',
  '脸颊用绿色，深灰喙尖居中，后脑改用红棕。',
  '棕色脸部前沿保持平整，留作贴眼位置。',
  '对齐下面一层的喙尖，检查左右脸颊齐平。',
  '用红棕砖盖住喙根，额头前沿到第 14 行。',
  '四周向内收，检查顶部是否左右对称。',
  '最后一层从第 9 行开始，搭好后轻压中心。',
]
const eye =
  '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#ffe5ad" stroke="#bc9051"/><circle cx="50" cy="50" r="36" fill="#191614"/><circle cx="37" cy="35" r="9" fill="white"/></svg>'
const finish =
  '<p>面向鸟喙，把两枚直径 18 mm 的圆眼贴在棕色正脸。圆心对准第 13、14 层之间的横缝，分别对准 E 列和 L 列的中心线。两眼高光都朝左上。</p><div class="eyes">' +
  eye.repeat(2) +
  '</div><p>用不干胶纸按 100% 实际大小打印，剪下后贴好。下方校准线应长 50 mm。</p><div style="width:50mm;border-top:2px solid"></div>'
const guide = '一格代表一个凸点，粗框内是一块砖。尾巴朝上，脚尖朝下。浅灰点表示上一层可连接的凸点。'
const intro = '采用 8 mm 间距的标准拼插砖，另备两枚眼贴。底座约 12.8 × 12.8 cm，高约 15 cm。'
const warning =
  '按单张图重构，背面与内部为推定设计。弧面改为阶梯形，增加底座。已检查数字模型的重叠和支撑，尚未实物试拼。'
const group = (l) => {
  let m = {}
  data.forEach(({ k, w, d, part, l: n }) => {
    if (!l || n == l) {
      let id = k + part
      m[id] ??= { k, part, size: Math.min(w, d) + '×' + Math.max(w, d), count: 0 }
      m[id].count++
    }
  })
  return Object.values(m).sort((a, b) => a.k.localeCompare(b.k) || a.part - b.part)
}
function parts(l) {
  return (
    '<div class="parts">' +
    group(l)
      .map(
        ({ k, part, size, count }) =>
          '<div><i style="background:' +
          colors[k] +
          '"></i>' +
          palette[k][1] +
          ' ' +
          size +
          ' <small>#' +
          part +
          '</small><b>×' +
          count +
          '</b></div>',
      )
      .join('') +
    '</div>'
  )
}
function grid(l) {
  let s =
    '<svg viewBox="-32 -32 548 556" font-family="Arial" font-size="15" text-anchor="middle"><rect width="512" height="512" fill="#fff" rx="5"/>'
  for (let i = 0; i < 16; i++)
    s +=
      '<text x="' +
      (16 + 32 * i) +
      '" y="-9">' +
      String.fromCharCode(65 + i) +
      '</text><text x="-16" y="' +
      (22 + i * 32) +
      '">' +
      (i + 1) +
      '</text>'
  for (let i = 0; i <= 16; i++)
    s += '<path d="M0 ' + i * 32 + 'h512 M' + i * 32 + ' 0v512" stroke="#dce9e4"/>'
  for (let { x, z, w, d, k, l: n } of data)
    if (n == l || n == l - 1) {
      if (n == l)
        s +=
          '<rect x="' +
          (x * 32 + 1) +
          '" y="' +
          (z * 32 + 1) +
          '" width="' +
          (w * 32 - 2) +
          '" height="' +
          (d * 32 - 2) +
          '" stroke="#172c26" stroke-width="2" fill="' +
          colors[k] +
          '" rx="4"/>'
      for (let i = x; i < x + w; i++)
        for (let j = z; j < z + d; j++)
          s +=
            '<circle cx="' +
            (16 + i * 32) +
            '" cy="' +
            (16 + j * 32) +
            '" r="8" fill="' +
            (n == l ? '#ffffff38' : '#dae2df') +
            '" stroke="#0002"/>'
    }
  return s + '</svg>'
}
function iso(l) {
  let s =
    '<svg viewBox="-15 -16.5 28 26"><defs><filter id="shadow"><feGaussianBlur stdDeviation=".5"/></filter></defs><ellipse cx="0" cy="4.9" rx="10" ry="3" fill="#17493745" filter="url(#shadow)"/>'
  const pt = (x, z, h) => [0.66 * x - 0.751 * z, 0.255 * x + 0.224 * z - 0.94 * h]
  for (let n = 1; n <= l; n++) {
    let a = data.filter((p) => p.l == n),
      above = new Set()
    for (let p of data)
      if (p.l == n + 1 && n < l)
        for (let i = 0; i < p.w; i++)
          for (let j = 0; j < p.d; j++) above.add([p.x + i, p.z + j] + '')
    while (a.length) {
      let index = a.findIndex(
        (p) =>
          !a.some(
            (q) => q.x < p.x + p.w && q.z < p.z + p.d && (q.x + q.w <= p.x || q.z + q.d <= p.z),
          ),
      )
      let { x, z, w, d, k } = a.splice(index, 1)[0],
        y = n <= 2 ? n * 0.4 : 0.8 + (n - 2) * 1.2,
        h = y - (n <= 2 ? 0.4 : 1.2)
      let A = pt(x, z, y),
        B = pt(x + w, z, y),
        C = pt(x + w, z + d, y),
        D = pt(x, z + d, y),
        E = pt(x + w, z, h),
        F = pt(x + w, z + d, h),
        H = pt(x, z + d, h)
      const face = (p, t) =>
        '<polygon points="' +
        p.join(' ') +
        '" fill="' +
        colors[k] +
        '" stroke="#1b160f" stroke-opacity=".5" stroke-width=".035" stroke-linejoin="round"/><polygon points="' +
        p.join(' ') +
        '" fill="' +
        t +
        '"/>'
      s +=
        face([B, C, F, E], '#120b073e') +
        face([D, C, F, H], '#2707000d') +
        face([A, B, C, D], '#fff3')
      for (let i = x; i < x + w; i++)
        for (let j = z; j < z + d; j++)
          if (!above.has([i, j] + '')) {
            let [u, v] = pt(i + 0.5, j + 0.5, y)
            s +=
              '<g transform="translate(' +
              u +
              ' ' +
              v +
              ')"><path d="M-.3 0a.3 .105 0 0 0 .6 0v-.19h-.6Z" fill="' +
              colors[k] +
              '" stroke="#0004" stroke-width=".025"/><ellipse cy="-.19" rx=".3" ry=".105" fill="' +
              colors[k] +
              '" stroke="#fff7" stroke-width=".03"/></g>'
          }
    }
  }
  if (l >= 17)
    for (let x of [4.5, 11.5])
      s += eye.replace(
        '<svg',
        '<svg x="-1.125" y="-1.125" width="2.25" height="2.25" transform="matrix(.66 .255 0 .94 ' +
          pt(x, 14, 14).join(' ') +
          ')"',
      )
  return s + '</svg>'
}
let step = 0,
  three = false
const title = (n) => (n == 18 ? '贴上圆眼睛' : n ? model.layers[n - 1] : '多多 · 红尾小鹦鹉')
const label = (n) => String(n).padStart(2, '0') + '　' + title(n)
function show(n, mode = false) {
  step = Number(n)
  three = mode
  const l = step,
    plan = l && l < 18 && !mode
  stage.innerHTML =
    '<small>' +
    (plan
      ? '俯视定位图　↑ 尾部　↓ 正面'
      : l && l < 18
        ? '已搭至第 ' + l + ' 层'
        : '拼搭效果 · 含眼贴') +
    '</small>' +
    (plan ? grid(l) : iso(l || 17)) +
    (l && l < 18
      ? '<button onclick="show(step,!three)">' +
        (plan ? '查看立体进度' : '返回定位图') +
        '</button>'
      : '')
  info.innerHTML = !l
    ? '<small>17 层拼搭　/　253 件积木　/　2 枚眼贴</small><h1>' +
      title(0) +
      '</h1><p>' +
      intro +
      '</p><hr><div class="line"><img class="ref" src="duoduo-ref.png" alt="原图"><div><b>原图与拼搭版差异</b><br><small>' +
      warning +
      '</small></div></div><button class="go" onclick="show(1)">开始搭建　→</button>'
    : '<small>第 ' +
      l +
      ' 步 / 18</small><progress value="' +
      l +
      '" max="18"></progress><h2>' +
      title(l) +
      '</h2>' +
      (l == 18
        ? finish
        : '<p>' +
          notes[l - 1] +
          '</p><small>' +
          guide +
          '</small><hr><b>本层用料 · ' +
          data.filter((p) => p.l == l).length +
          ' 件' +
          (l < 3 ? '薄板' : '标准砖') +
          '</b>' +
          parts(l))
  bar.innerHTML =
    '<button onclick="show(0)">总览</button><button ' +
    (!l ? 'disabled' : '') +
    ' onclick="show(step-1)">上一步</button><select aria-label="跳到步骤" onchange="show(this.value)">' +
    Array.from(
      { length: 19 },
      (_, i) =>
        '<option value="' + i + '" ' + (i == l ? 'selected' : '') + '>' + label(i) + '</option>',
    ).join('') +
    '</select><button class="go" onclick="show(' +
    (l == 18 ? 0 : l + 1) +
    ')">' +
    (l == 18 ? '完成' : '下一步 →') +
    '</button>'
}
list.innerHTML =
  '<button style="float:right" onclick="list.close()">关闭</button><h2>253 件积木 + 2 枚眼贴</h2><p>编号 3031、3035、41539 为薄板，其余为标准砖。颜色按工坊色库匹配，购买前请核对实物色差与库存。</p>' +
  parts()
function download(name, content) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content]))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function save() {
  download('duoduo.json', JSON.stringify(model, null, 2))
}
function csv() {
  download(
    '多多用料.csv',
    '\uFEFF类型,颜色,规格,编号,数量\n' +
      group()
        .map((p) =>
          [p.k == 'S' ? '薄板' : '标准砖', palette[p.k][1], p.size, p.part, p.count].join(','),
        )
        .join('\n') +
      '\n眼贴,黑色米黄边,18mm,自制,2',
  )
}
if (location.protocol == 'file:') studio.hidden = true
document.onkeydown = (e) => {
  if (list.open || e.target.tagName == 'SELECT') return
  if (e.key == 'ArrowRight' && step < 18) show(step + 1)
  if (e.key == 'ArrowLeft' && step) show(step - 1)
}
show(0)
onbeforeprint = () => {
  paper.innerHTML =
    '<div class="sheet"><h1>' +
    title(0) +
    ' · 搭建手册</h1><p>' +
    intro +
    '</p>' +
    iso(17) +
    '<div class="line"><img src="duoduo-ref.png"><p>' +
    warning +
    '</p></div></div><div class="sheet"><h2>备料清单</h2>' +
    list.innerHTML.slice(list.innerHTML.indexOf('<h2>')) +
    '</div>' +
    model.layers
      .map(
        (t, i) =>
          '<div class="sheet"><h2>' +
          label(i + 1) +
          '　 /　' +
          (i < 2 ? '薄板' : '标准砖') +
          '</h2><p>' +
          notes[i] +
          '</p><small>' +
          guide +
          '</small>' +
          grid(i + 1) +
          parts(i + 1) +
          '</div>',
      )
      .join('') +
    '<div class="sheet"><h2>18　贴上圆眼睛</h2>' +
    finish +
    iso(17) +
    '</div>'
}
