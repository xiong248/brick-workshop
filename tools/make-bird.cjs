const B = require('../public/bricks/blueprint'),
  fs = require('fs')
const rows = [
  [2, 'RR RR RR RR RR RRRR RRRRR RRRRR RRRR P2 P2 P P'],
  [1, 'RR RR RR RR RR RR RRRR RRRRR RRRRR RRRR RRR P2'],
  [2, 'RR RR RR RR RRRR GGGG GGGGG GGGGG GGGGG YYYY YYYY'],
  [4, 'GG GGGG GGGG TTGGGG TTGGGG TTGGGG TTGGGG YYYY YYYYY'],
  [4, 'GGG GGGGG GGGGG TTTGGGG TTTGGGG TTTGGGG TTTGGGG GGGYYY YYYYY YYY'],
  [4, 'GGG GGGGG GGGGGG GGGGGGG GGGGGGG GGGGGGG GGGGGGG GGYYYY YYYYY YYY'],
  [4, 'GGG GGGGG GGGGGG GGGGGGG GGGGGGG GGGGGGG GGGGGGG GGYYYY YYYYY YYY'],
  [5, 'GGG GGGGG GGGGGG GGGGGG GGGGGG GGGGGG GCCCC CCCCC CCC'],
  [6, 'GGG GGGG GGGGG GGGGG GGGGG GGGGG GCCCC CCDD DD'],
  [6, 'BBB BBBB BBBBB BBBBB GGGGG GGGGG GGGDD GGGDD DD D'],
  [6, 'BBB BBBB BBBBB BBBBB BBBBB BBBBB BBBBB BBBDD DD D'],
  [6, 'BBB BBBB BBBBB BBBBB BBBBB BBBBB BBBBB BBBDD DD D'],
  [6, 'BBB BBBB BBBBB BBBBB BBBBB BBBBB BBBBB BBBBB'],
  [7, 'BBB BBBB BBBB BBBB BBBB BBBB BBB'],
  [8, 'BB BBB BBB BBB BB'],
]
const palette = {
  S: [28, '沙褐'],
  P: [29, '浅粉'],
  R: [4, '亮红'],
  Y: [14, '亮黄'],
  G: [2, '绿色'],
  T: [3, '青绿'],
  C: [19, '米黄'],
  B: [70, '红棕'],
  D: [72, '深灰'],
}
const layers = [
  '拼齐底板',
  '错缝加固',
  '粉脚与红尾',
  '连接双脚',
  '腹部起形',
  '青绿翼尖',
  '展开双翼',
  '黄色胸羽',
  '绿色翼肩',
  '奶油色围脖',
  '下喙',
  '绿色脸颊',
  '上喙下半',
  '上喙上半',
  '棕色额头',
  '头顶收边',
  '封顶',
]
let pieces = [],
  prev = {},
  next = {},
  data = []
function add(l, x, z, w, d, k) {
  const part = String(
    (l <= 2 ? [41539, 3035, 3031] : [3001, 3002, 3003, 3010, 3622, 3004, 3005]).find(
      (p) => B.catalog[p].w == Math.max(w, d) && B.catalog[p].d == Math.min(w, d),
    ),
  )
  const color = B.catalog[part].variants['rb_' + palette[k][0]]
    ? 'rb_' + palette[k][0]
    : { R: 'red', B: 'brown', G: 'green', C: 'tan' }[k]
  const id = 'b' + (pieces.length + 1)
  pieces.push({
    id,
    part,
    color,
    x: x - 8,
    z: z - 8,
    y: l < 3 ? l - 1 : 2 + 3 * (l - 3),
    rotation: w < d ? 90 : 0,
    layer: l,
  })
  data.push({ x, z, w, d, k, l, part })
  for (let i = x; i < x + w; i++)
    for (let j = z; j < z + d; j++) {
      if (next[[i, j]]) throw Error('overlap')
      next[[i, j]] = id
    }
}
for (let s of [8, 4]) {
  let a = s == 8 ? [8, 8] : [4, 8, 4],
    x = 0
  for (let w of a) {
    let z = 0
    for (let d of a) {
      add(s == 8 ? 1 : 2, x, z, w, d, 'S')
      z += d
    }
    x += w
  }
  prev = next
  next = {}
}
rows.forEach(([start, line], idx) => {
  let cells = {},
    l = idx + 3
  line.split(' ').forEach((r, j) => {
    if (r == 'P') r = 'PPP..'
    if (r == 'P2') r = 'PPPRR'
    ;[...r].forEach((k, i) => {
      if (k != '.') for (let x of [8 - r.length + i, 7 + r.length - i]) cells[[x, start + j]] = k
    })
  })
  while (Object.keys(cells).length) {
    let key = Object.keys(cells).find((a) => !prev[a]) || Object.keys(cells)[0],
      k = cells[key],
      [u, v] = key.split(',').map(Number),
      best = -1,
      choice
    for (let [w, d] of [
      [4, 2],
      [2, 4],
      [3, 2],
      [2, 3],
      [2, 2],
      [1, 4],
      [4, 1],
      [3, 1],
      [1, 3],
      [2, 1],
      [1, 2],
      [1, 1],
    ]) {
      for (let x = u - w + 1; x <= u; x++)
        for (let z = v - d + 1; z <= v; z++) {
          if (k == 'T' && w * d == 6) continue
          let a = Array.from({ length: w * d }, (_, i) => [x + (i % w), z + Math.floor(i / w)])
          if (a.some((p) => cells[p] != k)) continue
          let support = a.map((p) => prev[p]).filter(Boolean)
          if (!support.length) continue
          let score =
            a.length +
            new Set(support).size * 0.8 +
            support.length * 0.25 +
            (w > d == !!(idx % 2) ? 0.2 : 0)
          if (score > best) {
            best = score
            choice = [x, z, w, d, a]
          }
        }
    }
    if (!choice) throw Error([l, key, k])
    let [x, z, w, d, a] = choice
    add(l, x, z, w, d, k)
    a.forEach((p) => delete cells[p])
  }
  prev = next
  next = {}
})
console.log(data.length)
const model = B.validate({ version: 1, title: '多多 · 红尾小鹦鹉', layers, pieces })
fs.writeFileSync('public/bricks/duoduo.json', JSON.stringify(model, null, 2))
fs.writeFileSync(
  'public/bricks/manual-data.js',
  'const book=' + JSON.stringify({ model, data, palette }),
)
