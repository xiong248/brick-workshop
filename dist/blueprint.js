(function (root) {
  'use strict'

  const colors = {
    azure: ['中天蓝', '#39a9ca'], blue: ['亮蓝', '#1266ae'],
    tan: ['砖黄色', '#e6c581'], sand: ['沙黄色', '#af9567'],
    white: ['白色', '#f3f2eb'], black: ['黑色', '#30343a'], grey: ['中石灰', '#a4a8ac'],
    dark: ['深石灰', '#5b626a'], brown: ['红棕色', '#73462d'], nougat: ['中牛轧糖色', '#be8a5f'],
    orange: ['亮橙', '#f17925'], red: ['亮红', '#ce303a'], yellow: ['亮黄', '#f3cc32'],
    green: ['深绿', '#308948'], earth: ['墨绿', '#215443'], lime: ['黄绿色', '#a5c942'],
    coral: ['亮珊瑚色', '#f48083'], gold: ['荧光黄', '#f2e153'], aqua: ['浅水蓝', '#a3d7d3'],
    royal: ['浅皇家蓝', '#83a9e2'], purple: ['浅紫', '#dba2d0'], navy: ['深蓝', '#304971']
  }

  // Color keys map to LEGO element IDs. The catalog is a curated subset of Pick a Brick.
  function define(name, category, w, d, h, variants, shape = 'box') {
    return { name, category, w, d, h, variants, shape }
  }
  const catalog = {
    '3001': define('2×4 标准砖', '砖块', 4, 2, 3, { blue: 300123, red: 300121, grey: 4211385, navy: 6275133 }),
    '3002': define('2×3 标准砖', '砖块', 3, 2, 3, { tan: 4159739, lime: 4220631 }),
    '3003': define('2×2 标准砖', '砖块', 2, 2, 3, { azure: 4653970, orange: 4159007, white: 300301, green: 300328, black: 300326, grey: 4211387, yellow: 300324 }),
    '3004': define('1×2 标准砖', '砖块', 2, 1, 3, { azure: 6092674, white: 300401, brown: 4211149, tan: 4109995, black: 300426, grey: 4211388, blue: 300423, yellow: 300424, earth: 4245570 }),
    '3005': define('1×1 标准砖', '砖块', 1, 1, 3, { azure: 4619652, white: 300501, brown: 4211242, lime: 4220634, blue: 300523, red: 300521, grey: 4211389 }),
    '3010': define('1×4 标准砖', '砖块', 4, 1, 3, { white: 301001, brown: 4211225, tan: 4113916, grey: 4211394, blue: 301023, aqua: 6218162 }),
    '3020': define('2×4 薄板', '薄板', 4, 2, 1, { tan: 4114309, grey: 4211395, azure: 4655256, white: 302001, brown: 4211186, red: 302021, black: 302026 }),
    '3021': define('2×3 薄板', '薄板', 3, 2, 1, { tan: 4118790, dark: 4211043, white: 302101, navy: 4530028, lime: 6013530 }),
    '3022': define('2×2 薄板', '薄板', 2, 2, 1, { azure: 4625032, grey: 4211397, sand: 6047415, white: 302201, black: 302226, nougat: 6056383, aqua: 6606756 }),
    '3023': define('1×2 薄板', '薄板', 2, 1, 1, { lime: 4164037, tan: 4113917, sand: 4528604, white: 302301, brown: 4211150, azure: 6097419, grey: 4211398, purple: 4654128 }),
    '3024': define('1×1 薄板', '薄板', 1, 1, 1, { brown: 4221744, tan: 4159553, sand: 4549436, grey: 4211399, black: 302426 }),
    '3028': define('6×12 薄板', '薄板', 12, 6, 1, { grey: 4211400 }),
    '3032': define('4×6 薄板', '薄板', 6, 4, 1, { green: 4116671, tan: 4114001, grey: 4211404, dark: 4211115, brown: 4271874 }),
    '3068': define('2×2 光面板', '光面板', 2, 2, 1, { sand: 4507045, dark: 4211055, blue: 306823, tan: 4185177, red: 306821, purple: 4615728 }, 'tile'),
    '3069': define('1×2 光面板', '光面板', 2, 1, 1, { white: 306901, sand: 4496699, dark: 4211052, grey: 4211414, yellow: 306924, navy: 4528488, royal: 6097861 }, 'tile'),
    '3039': define('2×2 斜面砖', '斜面', 2, 2, 3, { orange: 4118828, brown: 4211202, white: 303901, lime: 4650630, blue: 303923 }, 'slope'),
    '3062': define('1×1 圆柱砖', '圆形', 1, 1, 3, { brown: 4211183, white: 306201, red: 306221, black: 306226 }, 'round'),
    '35381': define('1×1 圆形光面板', '圆形', 1, 1, 1, { gold: 6376825, coral: 6311436, aqua: 6322818, red: 6284574, lime: 6284598 }, 'disc')
  }
  const catalogOrder = ['3001', '3004', '3020', '3039', '3003', '3023', '3068', '3062', '3002', '3005', '3010', '3021', '3022', '3024', '3028', '3032', '3069', '35381']
  const index = typeof module !== 'undefined' ? require('./catalog-index') : root.BrickCatalogIndex
  const families = Object.fromEntries(Object.entries(index.families).map(([key, [label, tags]]) => [key, { label, tags, parts: [] }]))
  const familyForQuickPart = { 3068: 'tiles', 3069: 'tiles', 3062: 'round', 35381: 'tiles' }
  const allParts = [...catalogOrder]
  for (const [key, value] of Object.entries(index.colors)) colors['rb_' + key] = value
  for (const [part, localized, english, group, size, palette, ids, file, author, faceCount, origin] of index.parts) {
    const existing = catalog[part]
    const [w, actualHeight, d] = size
    if (!existing) {
      const h = Math.max(1, Math.round(actualHeight / .4))
      catalog[part] = { ...define(localized || english, families[group].label, w, d, h, {}, 'ldraw'),
        size, file, author, faceCount, origin }
      allParts.push(part)
    }
    const spec = catalog[part]
    spec.family = group
    spec.english = english
    spec.designIds = ids
    const knownElements = new Set(Object.values(spec.variants))
    for (const [color, element] of palette) {
      if (!knownElements.has(element)) spec.variants['rb_' + color] = element
    }
  }
  for (const part of catalogOrder) {
    const spec = catalog[part]
    spec.family ||= familyForQuickPart[part] || ({ 砖块: 'bricks', 薄板: 'plates', 斜面: 'slopes', 圆形: 'round', 光面板: 'tiles' })[spec.category]
    spec.designIds ||= [part]
  }
  for (const part of allParts) families[catalog[part].family].parts.push(part)

  function searchText(value) {
    return String(value).toLocaleLowerCase().replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1×')
  }

  const colorFamilies = [
    [['灰', 'gray', 'grey'], /灰|\bgr[ae]y\b/],
    [['蓝', 'blue'], /蓝|\b(?:blue|azure|cyan|aqua)\b/],
    [['黑', 'black'], /黑|\bblack\b/],
    [['白', 'white'], /白|\bwhite\b/],
    [['红', 'red'], /红|\bred\b/],
    [['绿', 'green'], /绿|\b(?:green|lime)\b/],
    [['黄', 'yellow'], /黄|\byellow\b/],
    [['橙', 'orange'], /橙|\borange\b/],
    [['粉', 'pink'], /粉|\bpink\b/],
    [['紫', 'purple'], /紫|\b(?:purple|violet|lavender)\b/],
    [['棕', 'brown'], /棕|\b(?:brown|nougat)\b/],
  ]
  const searchColorText = text => searchText(text).replace(/色$/, '')
  const colorLabels = Object.fromEntries(Object.entries(colors).map(([key, [label]]) => [key, searchColorText(label)]))
  const colorNames = new Set(Object.values(colorLabels))

  function colorMatcher(term) {
    const word = searchColorText(term)
    const family = colorFamilies.find(([names]) => names.includes(word))
    if (family) return color => family[1].test(colorLabels[color])
    if (colorNames.has(word)) return color => colorLabels[color] === word
    return null
  }

  function findParts(family, query = '') {
    const candidates = family === 'all' ? allParts : families[family]?.parts || []
    return findPartMatches(candidates, query).map(match => match.part)
  }

  function findPartMatches(candidates, query = '') {
    const search = searchText(query.trim())
    if (!search) return candidates.map(part => ({ part }))
    const fullColor = colorMatcher(search)
    const colorTerms = fullColor ? [fullColor] : []
    const textTerms = []
    if (!fullColor) {
      for (const term of search.split(/\s+/)) {
        const match = colorMatcher(term)
        if (match) colorTerms.push(match)
        else textTerms.push(term)
      }
    }
    const exact = []
    const similar = []
    for (const part of candidates) {
      const spec = catalog[part]
      const aliases = spec.designIds
      const group = families[spec.family]
      const color = colorTerms.length && Object.keys(spec.variants).find(key => colorTerms.every(matches => matches(key)))
      if (colorTerms.length && !color) continue
      const match = color ? { part, color } : { part }
      if (part === search) exact.unshift(match)
      else if (aliases.includes(search) || (/^\d+$/.test(search) && Object.values(spec.variants).includes(Number(search)))) exact.push(match)
      else {
        const searchable = searchText([part, spec.name, spec.english, group.label, group.tags, ...aliases].join(' '))
        if (textTerms.every(term => searchable.includes(term))) similar.push(match)
      }
    }
    return exact.concat(similar)
  }
  const maxPieces = 360
  const maxInputLength = 300000
  const rotations = [0, 90, 180, 270]

  function footprint(part, rotation) {
    const { w, d } = catalog[part]
    const width = Math.max(1, Math.ceil(w - .01))
    const depth = Math.max(1, Math.ceil(d - .01))
    return rotation % 180 === 0 ? [width, depth] : [depth, width]
  }

  function validate(input) {
    if (!input || input.version !== 1 || !Array.isArray(input.layers) || !Array.isArray(input.pieces)) {
      throw new Error('图纸需要包含 version、layers 和 pieces，请使用版本 1 的格式。')
    }
    const title = typeof input.title === 'string' ? input.title.trim() : ''
    if (!title || title.length > 48) throw new Error('请给图纸填写 1 至 48 字的名称。')
    if (input.layers.length < 1 || input.layers.length > 32 ||
      input.layers.some(name => typeof name !== 'string' || !name.trim() || name.length > 36)) {
      throw new Error('请填写 1 至 32 个拼搭层，每层需要一个简短名称。')
    }
    if (input.pieces.length > maxPieces) throw new Error(`这份图纸超过 ${maxPieces} 件零件。`)
    const ids = new Set()
    const pieces = input.pieces.map((piece, index) => {
      if (!piece || typeof piece !== 'object') throw new Error(`第 ${index + 1} 件零件的信息缺失。`)
      const { id, part, color, x, y, z, rotation, layer, detached } = piece
      const number = `第 ${index + 1} 件零件`
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(id) || ids.has(id)) {
        throw new Error(`${number}需要一个唯一的英文或数字 ID。`)
      }
      if ((typeof part !== 'string' && !Number.isInteger(part)) || typeof color !== 'string' ||
        !Object.hasOwn(catalog, part) || !Object.hasOwn(catalog[part].variants, color)) {
        throw new Error(`${number}（${String(part).slice(0, 24)}）的零件编号或颜色未收录在当前零件库中。`)
      }
      if (![x, y, z].every(Number.isInteger) || x < -96 || x > 96 || z < -96 || z > 96 || y < 0 || y > 144) {
        throw new Error(`${number}的坐标超出范围。X 和 Z 为 -96 至 96，Y 为 0 至 144。`)
      }
      if (!rotations.includes(rotation) || !Number.isInteger(layer) || layer < 1 || layer > input.layers.length) {
        throw new Error(`${number}的旋转角度或拼搭层无效。`)
      }
      if (detached !== undefined && typeof detached !== 'boolean') throw new Error(`${number}的拆件状态无效。`)
      ids.add(id)
      return { id, part: String(part), color, x, y, z, rotation, layer, ...(detached ? { detached: true } : {}) }
    })
    return { version: 1, title, layers: input.layers.map(name => name.trim()), pieces }
  }

  function unpack(token) {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(padded), character => character.charCodeAt(0))
    const [version, title, layers, rows] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    return {
      version, title, layers,
      pieces: rows.map(([id, part, color, x, y, z, rotation, layer, detached]) =>
        ({ id, part, color, x, y, z, rotation, layer, detached }))
    }
  }

  function readBlueprint(raw) {
    if (typeof raw !== 'string' || !raw.trim()) throw new Error('请粘贴图纸内容、分享链接，或选择 JSON 文件。')
    if (raw.length > maxInputLength) throw new Error('图纸内容过长。')
    const input = raw.trim()
    const token = input.match(/^(?:https?:\/\/[^\s#]+)?#model=([A-Za-z0-9_-]+)$/i)
    const fenced = input.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
    let parsed
    try { parsed = token ? unpack(token[1]) : JSON.parse(fenced ? fenced[1] : input) }
    catch { throw new Error('无法读取图纸，请检查 JSON 内容或分享链接是否完整。') }
    return validate(parsed)
  }

  function shareURL(input, base) {
    const data = validate(input)
    const rows = data.pieces.map(({ id, part, color, x, y, z, rotation, layer, detached }) => {
      const row = [id, part, color, x, y, z, rotation, layer]
      if (detached) row.push(true)
      return row
    })
    const bytes = new TextEncoder().encode(JSON.stringify([1, data.title, data.layers, rows]))
    const token = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    return base.split('#')[0] + '#model=' + token
  }

  function visiblePieces(data, through) {
    return data.pieces.filter(piece => !piece.detached && piece.layer <= through)
  }

  function createDemo() {
    const pieces = []
    function add(part, color, x, y, z, layer, rotation = 0) {
      pieces.push({ id: `p${pieces.length + 1}`, part, color, x, y, z, rotation, layer })
    }
    add('3028', 'grey', 0, 0, 0, 1)
    add('3032', 'green', 0, 1, 0, 2, 90)
    for (const z of [0, 2, 4]) {
      add('3020', 'tan', 4, 1, z, 2)
      add('3020', 'tan', 8, 1, z, 2)
    }
    add('3068', 'sand', 5, 2, 4, 2)
    add('3068', 'sand', 8, 2, 4, 2)
    add('3023', 'lime', 0, 2, 4, 2)
    add('3023', 'lime', 1, 2, 5, 2)
    add('35381', 'gold', 0, 3, 4, 2)
    add('35381', 'coral', 1, 3, 4, 2)
    add('35381', 'coral', 1, 3, 5, 2)
    add('35381', 'gold', 2, 3, 5, 2)
    add('3062', 'brown', 1, 2, 1, 2)
    add('3003', 'green', 0, 5, 0, 2)
    add('3039', 'lime', 0, 8, 0, 2)
    add('3005', 'white', 11, 2, 4, 2)
    add('3005', 'white', 11, 2, 5, 2)
    add('3023', 'white', 11, 5, 4, 2, 90)

    for (const [y, layer] of [[2, 3], [5, 4], [9, 4]]) {
      for (const x of [3, 5, 7, 9]) add('3004', 'azure', x, y, 0, layer)
      add('3004', 'azure', 3, y, 1, layer, 90)
      add('3004', y === 5 ? 'black' : 'azure', 10, y, 1, layer, 90)
      add('3004', y === 5 ? 'black' : 'azure', 3, y, 3, layer)
      add('3004', 'brown', 5, y, 3, layer)
      add('3004', y === 5 ? 'black' : 'azure', 7, y, 3, layer)
      add('3004', 'azure', 9, y, 3, layer)
    }
    for (const x of [3, 5, 7, 9]) add('3023', 'azure', x, 8, 0, 4)
    add('3023', 'azure', 3, 8, 1, 4, 90)
    add('3022', 'white', 10, 8, 1, 4)
    add('3022', 'white', 3, 8, 3, 4)
    add('3023', 'brown', 5, 8, 3, 4)
    add('3022', 'white', 7, 8, 3, 4)
    add('3023', 'azure', 9, 8, 3, 4)
    for (const z of [0, 2]) {
      add('3020', 'white', 3, 12, z, 5)
      add('3020', 'white', 7, 12, z, 5)
    }
    for (const x of [2, 4, 6, 8, 10]) {
      add('3039', 'orange', x, 13, 0, 6, 180)
      add('3039', 'orange', x, 13, 2, 6)
    }
    add('3004', 'grey', 8, 16, 1, 6, 90)
    add('3022', 'grey', 8, 19, 1, 6)
    add('3069', 'dark', 8, 20, 1, 6, 90)

    return validate({ version: 1, title: '山间小屋', layers: ['底座', '庭院', '墙基', '门窗', '屋檐', '屋顶'], pieces })
  }

  const api = { catalog, catalogOrder, allParts, families, findParts, findPartMatches, colors, footprint, maxPieces, readBlueprint, shareURL, validate, visiblePieces, demo: createDemo() }
  if (typeof module !== 'undefined') module.exports = api
  else root.BrickBlueprint = api
})(globalThis)
