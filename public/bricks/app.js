(async function () {
  'use strict'

  const B = window.BrickBlueprint
  const { Scene, thumbnail } = window.BrickScene
  const { catalog, catalogOrder, colors, findPartMatches } = B
  const $ = id => document.getElementById(id)
  const embedded = $('embedded-blueprint')
  const manualMode = location.search === '?duoduo'
  const storageKey = (manualMode ? 'duoduo-manual-v1' : 'brick-workshop-draft-v1') + (embedded?.dataset.draft ? ':' + embedded.dataset.draft : '')
  const icons = {
    edit: '<path d="M12 19h8M4 20l4-.8L19 8l-3-3L5 16l-1 4ZM14.5 6.5l3 3"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 0 1 5.6 0c0 2-2.8 2.2-2.8 4M12 16.5h.01"/>',
    import: '<path d="M5 13v6h14v-6M12 4v11m-4-4 4 4 4-4"/>',
    export: '<path d="M5 13v6h14v-6M12 15V4m-4 4 4-4 4 4"/>',
    bricks: '<path d="M3 10h18v8H3zM6 10V7h4v3m4 0V7h4v3"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/>',
    verified: '<path d="m12 3 7 3v5c0 4-3 7-7 10-4-3-7-6-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9"/>',
    undo: '<path d="M8 6 4 10l4 4m-4-4h10a5 5 0 0 1 5 5v3"/>',
    redo: '<path d="m16 6 4 4-4 4m4-4H10a5 5 0 0 0-5 5v3"/>',
    chevron: '<path d="m7 10 5 5 5-5"/>',
    mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 6v4"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M5 12h14m-7-7v14"/>',
    fit: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 12h6m-3-3v6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
    spread: '<path d="m12 2 6 3.5-6 3.5-6-3.5L12 2ZM6 12l6 3.5 6-3.5m-12 7 6 3.5 6-3.5"/>',
    left: '<path d="m14 6-6 6 6 6"/>',
    right: '<path d="m10 6 6 6-6 6"/>',
    sliders: '<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    ccw: '<path d="M3 4v6h6M4 10a8 8 0 1 1 2 8"/>',
    cw: '<path d="M21 4v6h-6m5 0a8 8 0 1 0-2 8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 6V4H4v11h2"/>',
    detach: '<path d="m9 14 6-6m-7 4-2 2a3 3 0 0 0 4 4l2-2m0-8 2-2a3 3 0 0 1 4 4l-2 2m-9-5L4 4m13 13 3 3"/>',
    link: '<path d="m9 15 6-6m-5 1 3-3a4 4 0 0 1 6 6l-3 3m-2-2-3 3a4 4 0 0 1-6-6l3-3"/>',
    circle: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    window: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 4v16M5 12h14"/>',
    wheel: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8"/>',
    leaf: '<path d="M5 19c4-1 7-5 9-9m-9 4C3 9 8 4 20 4c0 12-6 16-11 14"/>',
    person: '<circle cx="12" cy="7" r="3"/><path d="M6 20v-3a6 6 0 0 1 12 0v3z"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Zm8 0v5h4m-9 4h6m-6 4h6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>'
  }

  function icon(name) {
    return `<span data-icon="${name}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></span>`
  }

  function escape(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]))
  }

  for (const element of document.querySelectorAll('[data-icon]')) element.outerHTML = icon(element.dataset.icon)

  let project = structuredClone(B.demo)
  let selected = project.pieces.find(piece => piece.part === '3039' && piece.x === 8 && piece.z === 2)?.id || null
  let through = project.layers.length
  let inspectorTab = 'properties'
  let category = '全部'
  let exploded = false
  let toastTimer
  let initialError
  let identifier = 0
  const undo = []
  const redo = []
  const startingHash = location.hash
  const siteBase = /^https?:$/.test(location.protocol) ? location.href.split('#')[0] : ''

  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) project = B.readBlueprint(saved)
    else if (embedded?.textContent.trim()) project = B.readBlueprint(embedded.textContent.trim())
    else if (siteBase) {
      const response = await fetch(manualMode ? './duoduo.json' : './bird.json')
      if (!response.ok) throw new Error('示例图纸加载失败')
      project = B.readBlueprint(await response.text())
    }
  } catch { /* An unavailable or unreadable draft leaves the example open. */ }
  if (startingHash.startsWith('#model=')) {
    try { project = B.readBlueprint(startingHash) }
    catch (error) { initialError = error.message }
  }
  selected = project.pieces.some(piece => piece.id === selected && !piece.detached) ? selected : null
  through = project.layers.length
  try { await loadShapes(project) }
  catch { initialError = '有些 3D 零件加载失败，图纸仍可以导出。' }

  const scene = new Scene($('stage'), $('stage-floor'), id => select(id), (zoom, camera) => {
    $('zoom-value').textContent = Math.round(zoom * 100) + '%'
    if (camera && camera !== 'custom') $('camera-direction').value = camera
    if (camera === 'custom') $('camera-direction').selectedIndex = -1
  })
  const tabs = ['properties', 'structure', 'tray']
  const panel = $('inspector-body')

  function select(id) {
    selected = id
    inspectorTab = 'properties'
    render()
  }

  function toast(message) {
    const target = $('toast')
    clearTimeout(toastTimer)
    target.textContent = message
    target.hidden = false
    toastTimer = setTimeout(() => { target.hidden = true }, 2750)
  }

  function save() {
    let saved = false
    try {
      localStorage.setItem(storageKey, JSON.stringify(project))
      saved = true
    } catch { /* Export remains available when browser storage is blocked. */ }
    $('save-status').innerHTML = saved ? icon('check-circle') + '已保存在此浏览器' : icon('info') + '请导出以保存'
  }

  function snapshot() {
    return { project: structuredClone(project), selected, through, inspectorTab }
  }

  function clearModelHash() {
    if (!location.hash.startsWith('#model=')) return
    try { history.replaceState(null, '', location.href.split('#')[0]) }
    catch { /* Direct file previews may disallow history updates. */ }
  }

  function change(update, { fit = false, keepInspector = false } = {}) {
    undo.push(snapshot())
    if (undo.length > 75) undo.shift()
    redo.length = 0
    update()
    save()
    clearModelHash()
    render(fit, keepInspector)
  }

  function navigateHistory(source, destination) {
    if (!source.length) { toast('没有可操作的记录'); return }
    destination.push(snapshot())
    const previous = source.pop()
    const differs = previous.project.title !== project.title || previous.project.layers.length !== project.layers.length
    ;({ project, selected, through, inspectorTab } = previous)
    save()
    clearModelHash()
    render(differs)
  }

  function loadShapes(data) {
    const groups = data.pieces.map(piece => catalog[piece.part])
      .filter(spec => spec.shape === 'ldraw').map(spec => spec.family)
    return window.BrickGeometry.load(groups)
  }

  async function openProject(data) {
    await loadShapes(data)
    change(() => {
      project = structuredClone(data)
      selected = null
      through = project.layers.length
      exploded = false
      inspectorTab = 'properties'
    }, { fit: true })
    closeModal()
    toast('已打开「' + project.title + '」')
  }

  function setThrough(value) {
    through = Math.max(0, Math.min(project.layers.length, value))
    if (project.pieces.some(piece => piece.id === selected && !piece.detached && piece.layer > through)) selected = null
    render()
    if (through > 0) $('layer-track').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  function renderLibrary() {
    const tabs = ['全部', '砖块', '薄板', '斜面', '光面板', '圆形']
    $('categories').innerHTML = tabs.map(name => `<button type="button" data-category="${name}" aria-pressed="${category === name}">${name === '光面板' ? '光面' : name}</button>`).join('')
    const candidates = category === '全部' ? catalogOrder : catalogOrder.filter(part => catalog[part].category === category)
    const parts = findPartMatches(candidates, $('part-search').value)
    const grid = $('part-grid')
    grid.innerHTML = parts.length ? parts.map(({ part, color }) => {
      const spec = catalog[part]
      const colorLabel = color ? escape(colors[color][0]) : ''
      return `<button type="button" class="part-card" data-add="${part}" data-add-color="${color || ''}" title="添加 ${spec.name} #${part}" aria-label="添加 ${spec.name}，设计编号 ${part}${color ? '，' + colorLabel : ''}">
        <span class="part-art"><canvas aria-hidden="true"></canvas></span><span class="part-add">${icon('plus')}</span>
        <strong class="part-name">${spec.name}</strong><span class="part-number">#${part}${color ? ' · ' + colorLabel : ''}</span></button>`
    }).join('') : '<div class="empty-panel">没有找到匹配的零件</div>'
    for (const card of grid.querySelectorAll('[data-add]')) {
      const part = card.dataset.add
      thumbnail(card.querySelector('canvas'), part, card.dataset.addColor || Object.keys(catalog[part].variants)[0])
    }
  }

  function renderLayers() {
    const active = project.pieces.filter(piece => !piece.detached)
    $('model-count').textContent = active.length + ' 件零件'
    $('model-layers').textContent = project.layers.length + ' 个拼搭层'
    $('layer-counter').textContent = through + ' / ' + project.layers.length
    $('layer-back').disabled = through === 0
    $('layer-next').disabled = through === project.layers.length
    $('explode').setAttribute('aria-pressed', String(exploded))
    $('layer-track').innerHTML = project.layers.map((name, index) => {
      const layer = index + 1
      const count = active.filter(piece => piece.layer === layer).length
      return `<button class="layer-tile ${layer > through ? 'future' : ''}" type="button" data-layer="${layer}" aria-pressed="${layer === through}" title="显示至第 ${layer} 层 · ${escape(name)}">
        <span class="layer-number">${layer}</span><span><span class="layer-label">${escape(name)}</span><span class="layer-piece-count">${count} 件</span></span>
      </button>`
    }).join('')
  }

  function propertyActions(piece) {
    return piece.detached
      ? `<button class="button primary" data-command="restore">${icon('import')}装回模型</button><button class="button secondary detach-button" data-command="remove">${icon('trash')}删除</button>`
      : `<button class="button secondary" data-command="duplicate">${icon('copy')}复制零件</button><button class="button secondary detach-button" data-command="detach">${icon('detach')}拆下零件</button>`
  }

  function propertyPanel(piece) {
    if (!piece) {
      return '<div class="empty-panel"><strong>还没有选中零件</strong>点击 3D 模型中的一块积木，或在「模型零件」里选取。</div>'
    }
    const spec = catalog[piece.part]
    const swatches = Object.keys(spec.variants).map(key => {
      const [name, shade] = colors[key]
      return `<button type="button" class="swatch" data-color="${key}" aria-label="${escape(name)}" title="${escape(name)}" aria-pressed="${key === piece.color}" style="--swatch:${shade}"><span></span></button>`
    }).join('')
    return `<div class="selection-card">
      <div class="selection-art"><canvas aria-hidden="true"></canvas></div>
      <div><strong>${escape(spec.name)}</strong><span class="part-number">零件编号 #${piece.part}</span></div>
    </div>
    <section class="property-group">
      <div class="property-title">颜色<span>${escape(colors[piece.color][0])}</span></div>
      ${Object.keys(spec.variants).length > 13
        ? `<div class="layer-select"><select data-piece-color aria-label="零件颜色">${Object.keys(spec.variants).map(key =>
          `<option value="${key}" ${key === piece.color ? 'selected' : ''}>${escape(colors[key][0])}</option>`).join('')}</select>${icon('chevron')}</div>`
        : `<div class="swatches">${swatches}</div>`}
    </section>
    <section class="property-group">
      <div class="property-title">位置<span>X/Z 按凸点 · Y 按薄板</span></div>
      <div class="position-fields">${['x', 'y', 'z'].map(axis => `<label class="coordinate"><span>${axis.toUpperCase()}</span><input type="number" data-coordinate="${axis}" aria-label="${axis.toUpperCase()} 坐标" step="1" min="${axis === 'y' ? 0 : -96}" max="${axis === 'y' ? 144 : 96}" value="${piece[axis]}"></label>`).join('')}</div>
    </section>
    <section class="property-group inline-property">
      <div class="property-title">水平旋转</div>
      <div class="rotate-control">
        <button class="icon-button outlined" title="向左旋转 90°" aria-label="向左旋转 90°" data-command="ccw">${icon('ccw')}</button>
        <span class="rotate-value">${piece.rotation}°</span>
        <button class="icon-button outlined" title="向右旋转 90°" aria-label="向右旋转 90°" data-command="cw">${icon('cw')}</button>
      </div>
    </section>
    <section class="property-group inline-property">
      <label class="property-title" for="piece-layer">所属拼搭层</label>
      <div class="layer-select"><select id="piece-layer" data-coordinate="layer">${project.layers.map((name, index) => `<option value="${index + 1}" ${piece.layer === index + 1 ? 'selected' : ''}>${index + 1} · ${escape(name)}</option>`).join('')}</select>${icon('chevron')}</div>
    </section>
    <div class="edit-actions">${propertyActions(piece)}</div>`
  }

  function pieceRow(piece) {
    return `<button class="assembly-row" data-pick="${piece.id}" aria-current="${selected === piece.id}" title="选中 ${escape(catalog[piece.part].name)} ${piece.id}">
      <span class="piece-dot" style="background:${colors[piece.color][1]}"></span>
      <span>${escape(catalog[piece.part].name)}</span><span class="piece-id">${piece.id}</span>
    </button>`
  }

  function renderInspector() {
    const focus = document.activeElement
    const movement = focus?.dataset?.coordinate
    const command = focus?.dataset?.command
    const scroll = panel.scrollTop
    const detached = project.pieces.filter(piece => piece.detached)
    const piece = project.pieces.find(piece => piece.id === selected)
    for (const tab of tabs) $(tab + '-tab').setAttribute('aria-pressed', String(tab === inspectorTab))
    $('tray-count').textContent = detached.length || ''
    if (inspectorTab === 'structure') {
      const active = project.pieces.filter(piece => !piece.detached)
      panel.innerHTML = active.length ? project.layers.map((name, index) => {
        const pieces = active.filter(piece => piece.layer === index + 1)
        return pieces.length ? `<section class="assembly-section"><h3>${index + 1} · ${escape(name)}</h3>${pieces.map(pieceRow).join('')}</section>` : ''
      }).join('') : '<div class="empty-panel"><strong>还没有零件</strong>从左边的零件库添加零件。</div>'
    } else if (inspectorTab === 'tray') {
      panel.innerHTML = detached.length ? '<p class="assembly-filter">点击零件可编辑，也可以直接装回原位。</p>' +
        detached.map(piece => `<div class="tray-row">${pieceRow(piece)}<button class="icon-button outlined" data-restore="${piece.id}" title="装回原位" aria-label="装回原位">${icon('import')}</button></div>`).join('')
        : '<div class="empty-panel"><strong>拆件盒是空的</strong>从模型中单独拆下的零件会放在这里。</div>'
    } else {
      panel.innerHTML = propertyPanel(piece)
      if (piece) thumbnail(panel.querySelector('canvas'), piece.part, piece.color)
    }
    panel.scrollTop = scroll
    if (movement) panel.querySelector(`[data-coordinate="${movement}"]`)?.focus({ preventScroll: true })
    if (command) panel.querySelector(`[data-command="${command}"]`)?.focus({ preventScroll: true })
  }

  function render(fit = false, keepInspector = false) {
    $('model-title').textContent = project.title
    $('header-title').textContent = project.title
    document.title = project.title + ' · 积木工坊'
    $('undo').disabled = !undo.length
    $('redo').disabled = !redo.length
    renderLayers()
    if (!keepInspector) renderInspector()
    const visible = B.visiblePieces(project, through)
    const reference = B.visiblePieces(project, project.layers.length)
    $('empty-stage').hidden = visible.length > 0
    $('empty-title').textContent = reference.length ? '当前没有可见零件' : '拼上第一块积木'
    $('empty-description').textContent = reference.length ? '选择下方的拼搭层，可把积木装回去' : '从零件库添加，或导入聊天中完成的图纸'
    scene.set(visible, reference, selected, exploded ? 1.12 : 0)
    if (fit) scene.fit()
  }

  function newId() {
    const existing = new Set(project.pieces.map(piece => piece.id))
    let id
    do { id = 'p' + (++identifier) } while (existing.has(id))
    return id
  }

  function placement(part, rotation, anchor) {
    const [w, d] = B.footprint(part, rotation)
    const onGrid = (x, z) => x >= -96 && x <= 96 && z >= -96 && z <= 96
    const active = project.pieces.filter(piece => !piece.detached)
    function available(x, y, z) {
      return onGrid(x, z) && y >= 0 && y <= 144 && !active.some(piece => {
        const [pw, pd] = B.footprint(piece.part, piece.rotation)
        return x < piece.x + pw && x + w > piece.x &&
          z < piece.z + pd && z + d > piece.z &&
          y < piece.y + catalog[piece.part].h && y + catalog[part].h > piece.y
      })
    }
    const start = anchor || active.find(piece => piece.layer === through) || active[0]
    if (!start) return { x: 0, y: 0, z: 0 }
    const { x, y, z } = start
    const [sw, sd] = B.footprint(start.part, start.rotation)
    const candidates = [[x + sw, y, z], [x, y, z + sd], [x - w, y, z], [x, y, z - d], [x, y + catalog[start.part].h, z]]
    for (const [px, py, pz] of candidates) if (available(px, py, pz)) return { x: px, y: py, z: pz }
    for (let offset = 1; offset <= 12; offset++) {
      for (const px of [x - offset, x + offset]) if (available(px, 0, z)) return { x: px, y: 0, z }
    }
    for (let pz = -96; pz <= 96; pz++) {
      for (let px = -96; px <= 96; px++) if (available(px, 0, pz)) return { x: px, y: 0, z: pz }
    }
    return null
  }

  function addPart(part, duplicate, color) {
    if (project.pieces.length >= B.maxPieces) { toast('图纸已达到 ' + B.maxPieces + ' 件零件'); return false }
    const anchor = duplicate || project.pieces.find(piece => piece.id === selected && !piece.detached)
    const rotation = duplicate?.rotation || 0
    const position = placement(part, rotation, anchor)
    if (!position) { toast('当前工作区没有可放置的位置'); return false }
    const fit = !project.pieces.some(piece => !piece.detached)
    change(() => {
      const id = newId()
      const layer = duplicate?.layer || Math.max(1, through)
      project.pieces.push({ id, part, color: color || duplicate?.color || Object.keys(catalog[part].variants)[0], ...position, rotation, layer })
      selected = id
      through = Math.max(through, layer)
      inspectorTab = 'properties'
    }, { fit })
    toast(duplicate ? '已复制零件' : '已添加 ' + catalog[part].name)
    return true
  }

  function restore(piece) {
    if (!piece?.detached) return
    const fit = !project.pieces.some(candidate => !candidate.detached)
    change(() => {
      delete piece.detached
      through = Math.max(through, piece.layer)
      selected = piece.id
      inspectorTab = 'properties'
    }, { fit })
    toast('已装回原位')
  }

  function detach(piece) {
    if (!piece || piece.detached) return
    change(() => {
      piece.detached = true
      selected = null
      inspectorTab = 'tray'
    })
    toast('已放入拆件盒')
  }

  function rotate(piece, degrees) {
    change(() => { piece.rotation = (piece.rotation + degrees + 360) % 360 })
  }

  const modal = $('modal')
  const dialogBody = $('dialog-body')
  function openModal(title, body) {
    $('dialog-title').textContent = title
    dialogBody.innerHTML = body
    if (!modal.open) modal.showModal()
    dialogBody.querySelector('[data-modal-focus]')?.focus()
  }

  function closeModal() { if (modal.open) modal.close() }
  function dialogError(message) { $('dialog-error').textContent = message }

  function importDialog() {
    openModal('导入图纸', `
      <p class="dialog-description">在聊天里完成设计后，打开分享链接，或在这里粘贴 JSON、上传图纸文件。</p>
      <form id="import-form">
        <textarea class="dialog-input" id="import-text" aria-label="JSON 图纸或分享链接" placeholder="粘贴 JSON 图纸或分享链接…" data-modal-focus></textarea>
        <div id="dialog-error" class="dialog-error" role="alert"></div>
        <input id="import-file" type="file" accept=".json,application/json" hidden>
        <div class="dialog-actions"><button class="button secondary" id="choose-file" type="button">${icon('file')}上传 JSON</button><button class="button primary" type="submit">${icon('import')}打开图纸</button></div>
      </form>
      <div class="dialog-aux"><button class="button secondary" id="copy-prompt" type="button">复制聊天设计格式</button><button class="button secondary" id="blank-project" type="button">新建空白</button></div>`)
    $('import-form').addEventListener('submit', async event => {
      event.preventDefault()
      try { await openProject(B.readBlueprint($('import-text').value)) }
      catch (error) { dialogError(error.message) }
    })
    $('choose-file').onclick = () => $('import-file').click()
    $('import-file').onchange = async event => {
      const file = event.target.files[0]
      if (!file) return
      try {
        if (file.size > 300000) throw new Error('文件超过 300 KB。')
        await openProject(B.readBlueprint(await file.text()))
      } catch (error) { dialogError(error.message) }
      finally { event.target.value = '' }
    }
    $('copy-prompt').onclick = () => copy(chatPrompt(), '已复制聊天设计格式')
    $('blank-project').onclick = () => openProject({ version: 1, title: '新建图纸', layers: ['底座'], pieces: [] })
  }

  function chatPrompt() {
    const parts = catalogOrder.map(id => {
      const { name, w, d, h, variants } = catalog[id]
      return `${id} ${name} ${w}×${d}×${h} 可用颜色 ${Object.keys(variants).join(',')}`
    }).join('\n')
    return [
      '请在聊天中与我确认积木设计，随后为「积木工坊」生成一份可编辑的完整 JSON 图纸。',
      siteBase ? '请提供可下载的 .json 文件，并生成能打开这份图纸的链接。' : '请提供可导入的 .json 文件，并用工坊项目中的 tools/portable.cjs 生成一份双击即可打开的 HTML 图纸。',
      '图纸格式示例：{"version":1,"title":"我的模型","layers":["底座","墙体"],"pieces":[{"id":"p1","part":"3020","color":"tan","x":0,"y":0,"z":0,"rotation":0,"layer":1}]}',
      '每一块积木写成一项，id 必须唯一。X 和 Z 按凸点计，从零件旋转后的最小 X/Z 角落算起，+Z 朝前。Y 是零件底部高度，以薄板为单位，1 块标准砖高 3。rotation 为 0、90、180 或 270，90° 将零件沿 +X 的方向转到 +Z。3039 斜面砖在旋转 0 时靠 -Z 一侧较高。',
      'X/Z 是 -96 至 96 的整数，Y 是 0 至 144 的整数。层号从 1 开始，按拼搭顺序划分，最多 32 层和 360 件。只用下列设计编号及对应颜色。检查零件不重叠并能由下面的凸点支撑。',
      parts,
      siteBase && ('打开链接的生成方式：将图纸变为 [1,title,layers,rows]，每个 row 为 [id,part,color,x,y,z,rotation,layer]，将整个数组序列化为紧凑 JSON，经 UTF-8 编码后做无填充的 base64url 编码，加在 ' + siteBase + '#model= 后面。')
    ].filter(Boolean).join('\n\n')
  }

  async function copy(value, message) {
    try {
      await navigator.clipboard.writeText(value)
      toast(message)
    } catch {
      openModal('复制内容', '<p class="dialog-description">请选中并复制下面的内容。</p><textarea id="copy-fallback" class="dialog-input" aria-label="待复制内容" readonly data-modal-focus></textarea>')
      $('copy-fallback').value = value
      $('copy-fallback').select()
    }
  }

  function download(project) {
    const blob = new Blob([JSON.stringify(project, null, 2) + '\n'], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = project.title.replace(/[\\/:*?"<>|]+/g, '-').trim() + '.json'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已导出图纸文件')
  }

  function exportDialog() {
    const description = siteBase ? '下载 JSON 文件继续编辑，或复制一个能直接打开当前图纸的链接。' : '下载或复制 JSON，可以在积木工坊的任何副本里重新打开。'
    openModal('导出图纸', `<p class="dialog-description">${description}</p>
      <div class="dialog-actions"><button class="button secondary" id="share-project">${siteBase ? icon('link') + '复制打开链接' : icon('copy') + '复制 JSON'}</button><button class="button primary" id="download-project">${icon('export')}下载 JSON</button></div>`)
    $('share-project').onclick = () => siteBase
      ? copy(B.shareURL(project, siteBase), '已复制图纸打开链接')
      : copy(JSON.stringify(project, null, 2), '已复制图纸 JSON')
    $('download-project').onclick = () => download(project)
  }

  function helpDialog() {
    openModal('操作说明', `<ul class="help-list">
      <li><strong>打开聊天图纸</strong>　把「导入图纸」里的聊天设计格式发给我。设计完成后，${siteBase ? '点击图纸链接' : '双击 HTML 图纸'}，或在这里导入 JSON。</li>
      <li><strong>看清模型</strong>　拖动旋转，滚轮缩放。按住 Shift 拖动可平移，也可以切换到正面、侧面或俯视。</li>
      <li><strong>添加陌生形状</strong>　点「添加零件」，按分类翻看缩略图。选中形状后预览方向、选择颜色，再添加到模型。</li>
      <li><strong>改一块积木</strong>　点选零件后可以改位置、颜色、方向和所属层。拆下的零件可从「拆件盒」装回。</li>
      <li><strong>逐层拆解</strong>　点拼搭层只显示该层及下方各层，使用两侧切换按钮逐层拆装。「爆炸视图」会拉开层与层之间的距离。</li>
      <li><strong>撤销或重做</strong>　使用画布右上角按钮，或按 Ctrl / ⌘ + Z。按住 Shift 同时按这组键可重做。</li>
      </ul><div class="dialog-aux"><button class="button secondary" id="open-example">打开示例图纸</button><button class="button secondary" id="copy-help-prompt">复制聊天设计格式</button></div>`)
    $('open-example').onclick = () => openProject(B.demo)
    $('copy-help-prompt').onclick = () => copy(chatPrompt(), '已复制聊天设计格式')
  }

  function renameDialog() {
    openModal('重命名图纸', `<form id="rename-form"><input class="dialog-input" id="new-title" maxlength="48" required aria-label="图纸名称" value="${escape(project.title)}" data-modal-focus>
      <div id="dialog-error" class="dialog-error" role="alert"></div>
      <div class="dialog-actions"><button class="button primary" type="submit">保存名称</button></div></form>`)
    $('new-title').select()
    $('rename-form').onsubmit = event => {
      event.preventDefault()
      const title = $('new-title').value.trim()
      if (!title) { dialogError('请输入图纸名称。'); return }
      if (title !== project.title) change(() => { project.title = title })
      closeModal()
    }
  }

  function layerDialog() {
    if (project.layers.length >= 32) { toast('图纸已达到 32 个拼搭层'); return }
    openModal('添加拼搭层', `<form id="layer-form"><input class="dialog-input" id="new-layer-name" maxlength="36" required aria-label="拼搭层名称" placeholder="例如：第二层墙体" data-modal-focus>
      <div id="dialog-error" class="dialog-error" role="alert"></div>
      <div class="dialog-actions"><button class="button primary" type="submit">添加拼搭层</button></div></form>`)
    $('layer-form').onsubmit = event => {
      event.preventDefault()
      const name = $('new-layer-name').value.trim()
      if (!name) { dialogError('请输入拼搭层名称。'); return }
      change(() => {
        project.layers.push(name)
        through = project.layers.length
      })
      $('layer-track').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      closeModal()
      toast('已添加拼搭层')
    }
  }

  $('categories').onclick = event => {
    const button = event.target.closest('[data-category]')
    if (!button) return
    category = button.dataset.category
    renderLibrary()
    $('categories').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
    $('part-grid').scrollTop = 0
  }
  $('part-search').oninput = renderLibrary
  $('part-grid').onclick = event => {
    const card = event.target.closest('[data-add]')
    if (card) addPart(card.dataset.add, null, card.dataset.addColor)
  }
  for (const tab of tabs) $(tab + '-tab').onclick = () => {
    inspectorTab = tab
    panel.scrollTop = 0
    renderInspector()
  }

  panel.onclick = event => {
    const action = event.target.closest('button')?.dataset
    if (!action) return
    const piece = project.pieces.find(piece => piece.id === selected)
    if (action.pick) {
      const item = project.pieces.find(piece => piece.id === action.pick)
      if (!item.detached) through = Math.max(through, item.layer)
      panel.scrollTop = 0
      select(item.id)
    } else if (action.restore) restore(project.pieces.find(piece => piece.id === action.restore))
    else if (piece && action.color && action.color !== piece.color) change(() => { piece.color = action.color })
    else if (piece && action.command) {
      switch (action.command) {
        case 'ccw': rotate(piece, -90); break
        case 'cw': rotate(piece, 90); break
        case 'duplicate': addPart(piece.part, piece); break
        case 'detach': detach(piece); break
        case 'restore': restore(piece); break
        case 'remove':
          change(() => {
            project.pieces = project.pieces.filter(candidate => candidate.id !== piece.id)
            selected = null
            inspectorTab = 'tray'
          })
          toast('已删除零件，可以撤销')
          break
      }
    }
  }

  panel.onchange = event => {
    const target = event.target
    const field = target.dataset.coordinate
    const piece = project.pieces.find(piece => piece.id === selected)
    if (piece && target.hasAttribute('data-piece-color')) {
      change(() => { piece.color = target.value })
      return
    }
    if (!field || !piece) return
    const value = Number(event.target.value)
    const min = field === 'layer' ? 1 : field === 'y' ? 0 : -96
    const max = field === 'layer' ? project.layers.length : field === 'y' ? 144 : 96
    if (!event.target.value || !Number.isInteger(value) || value < min || value > max) {
      event.target.value = piece[field]
      toast(`请输入 ${min} 至 ${max} 的整数`)
      return
    }
    if (value !== piece[field]) change(() => {
      piece[field] = value
      if (field === 'layer' && !piece.detached) through = Math.max(through, value)
    }, { keepInspector: true })
  }

  $('layer-track').onclick = event => {
    const button = event.target.closest('[data-layer]')
    if (!button) return
    setThrough(Number(button.dataset.layer))
    $('layer-track').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
  }
  $('layer-back').onclick = () => setThrough(through - 1)
  $('layer-next').onclick = () => setThrough(through + 1)
  $('new-layer').onclick = layerDialog
  $('explode').onclick = () => { exploded = !exploded; render(true) }
  $('orbit-home').onclick = () => scene.pose('orbit')
  $('camera-direction').onchange = event => scene.pose(event.target.value)
  $('camera-reset').onclick = () => scene.fit()
  $('zoom-in').onclick = () => scene.changeZoom(1.2)
  $('zoom-out').onclick = () => scene.changeZoom(1 / 1.2)
  $('undo').onclick = () => navigateHistory(undo, redo)
  $('redo').onclick = () => navigateHistory(redo, undo)
  $('import-open').onclick = importDialog
  $('export-open').onclick = exportDialog
  $('rename').onclick = renameDialog
  $('help').onclick = helpDialog
  $('shortcut-help').onclick = helpDialog
  $('close-modal').onclick = closeModal

  window.addEventListener('keydown', event => {
    if (modal.open || $('parts-catalog').open || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return
    const modifier = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()
    if (modifier && key === 'z') {
      event.preventDefault()
      if (event.shiftKey) navigateHistory(redo, undo)
      else navigateHistory(undo, redo)
    } else if (modifier && key === 'y') {
      event.preventDefault()
      navigateHistory(redo, undo)
    } else if (key === 'delete' && selected) {
      detach(project.pieces.find(piece => piece.id === selected))
    }
  })
  window.addEventListener('hashchange', async () => {
    if (!location.hash.startsWith('#model=')) return
    try { await openProject(B.readBlueprint(location.hash)) }
    catch (error) { toast(error.message) }
  })

  const partsLibrary = window.BrickPartsLibrary({ icon, escape, addPart: (part, color) => addPart(part, null, color) })
  $('open-parts').onclick = partsLibrary.open
  $('canvas-add-part').onclick = partsLibrary.open
  renderLibrary()
  render(true)
  save()
  if (initialError) toast(initialError)
})()

