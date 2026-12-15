(function (root) {
  'use strict'

  const { catalog, allParts, families, colors, findPartMatches } = root.BrickBlueprint
  const { thumbnail } = root.BrickScene
  const { load } = root.BrickGeometry
  const pageSize = 12
  const categoryIcons = {
    all: 'bricks', bricks: 'bricks', plates: 'layers', tiles: 'layers',
    slopes: 'cube', round: 'circle', windows: 'window', wheels: 'wheel',
    technic: 'sliders', hinges: 'link', structure: 'bricks', nature: 'leaf',
    figures: 'person', vehicles: 'wheel', other: 'cube',
  }
  const sampleParts = ['3001', '3020', '3068', '3039', '3062', '60593',
    '55976', '2780', '3937', '30056', '2417', '3626b'].filter(part => catalog[part])
  const samples = new Set(sampleParts)
  const defaultResults = sampleParts.concat(allParts.filter(part => !samples.has(part)))
  const colorPreferences = ['rb_71', 'rb_322', 'rb_15', 'rb_25', 'rb_19', 'rb_72']
  const plantColors = ['rb_2', 'rb_10', 'rb_288', 'rb_27']

  function sampleColor(part) {
    const spec = catalog[part]
    const first = Object.keys(spec.variants)[0]
    if (spec.shape !== 'ldraw' || /tyre|tire/i.test(spec.english)) return first
    const preferences = spec.family === 'nature' && /plant|leaf|stem|tree/i.test(spec.english) ? plantColors : colorPreferences
    return preferences.find(color => Object.hasOwn(spec.variants, color)) || first
  }

  function shapeFor(spec) {
    return spec.shape === 'ldraw' ? load([spec.family]) : Promise.resolve()
  }

  function setup({ icon, escape, addPart }) {
    const $ = id => document.getElementById(id)
    const dialog = $('parts-catalog')
    const nav = $('catalog-families')
    const mobile = $('catalog-families-mobile')
    const search = $('catalog-search')
    const grid = $('catalog-grid')
    const detail = $('catalog-detail')
    const pages = $('catalog-pages')
    const fmt = new Intl.NumberFormat('zh-CN')
    const entries = [['all', { label: '全部零件', parts: allParts }], ...Object.entries(families)]
    let category = 'all'
    let candidate = null
    let currentColor
    let resultColors = new Map()
    let currentView = 'orbit'
    let page = 0
    let searchTimer
    let pictures = 0
    let preview = 0

    nav.innerHTML = entries.map(([key, { label, parts }]) =>
      `<button type="button" data-family="${key}" aria-pressed="false">${icon(categoryIcons[key])}<span>${label}</span><small>${fmt.format(parts.length)}</small></button>`
    ).join('')
    mobile.innerHTML = entries.map(([key, entry]) => `<option value="${key}">${entry.label}</option>`).join('')

    function setPart(part) {
      candidate = part
      currentColor = part ? resultColors.get(part) || sampleColor(part) : ''
      currentView = 'orbit'
    }

    function open() {
      dialog.showModal()
      renderResults()
      $('close-parts').focus({ preventScroll: true })
    }

    function markSelection() {
      for (const card of grid.querySelectorAll('[data-candidate]')) {
        card.setAttribute('aria-pressed', String(card.dataset.candidate === candidate))
      }
    }

    function renderResults() {
      const request = ++pictures
      const query = search.value.trim()
      const available = category === 'all' ? (query ? allParts : defaultResults) : families[category].parts
      const found = findPartMatches(available, query)
      const totalPages = Math.max(1, Math.ceil(found.length / pageSize))
      page = Math.min(Math.max(0, page), totalPages - 1)
      const results = found.slice(page * pageSize, (page + 1) * pageSize)
      const previousColor = resultColors.get(candidate)
      resultColors = new Map(results.map(({ part, color }) => [part, color]))
      if (!resultColors.has(candidate)) setPart(results[0]?.part ?? null)
      else if (resultColors.get(candidate) !== previousColor) currentColor = resultColors.get(candidate) || sampleColor(candidate)
      mobile.value = category
      for (const tab of nav.querySelectorAll('[data-family]')) {
        tab.setAttribute('aria-pressed', String(tab.dataset.family === category))
      }
      $('catalog-category').textContent = entries.find(entry => entry[0] === category)[1].label
      $('catalog-count').textContent = fmt.format(found.length) + ' 种'
      pages.innerHTML = totalPages > 1 ? `<button class="icon-button outlined" type="button" data-page="-1" aria-label="上一页" ${page === 0 ? 'disabled' : ''}>${icon('left')}</button>
        <span>${fmt.format(page + 1)} / ${fmt.format(totalPages)}</span>
        <button class="icon-button outlined" type="button" data-page="1" aria-label="下一页" ${page + 1 === totalPages ? 'disabled' : ''}>${icon('right')}</button>` : ''
      grid.innerHTML = results.length ? results.map(({ part, color }) => {
        const spec = catalog[part]
        return `<button class="catalog-card" type="button" data-candidate="${part}" title="${escape(spec.name)} #${part}" aria-pressed="false">
          <span class="catalog-art"><canvas aria-hidden="true"></canvas></span>
          <span class="catalog-card-name">${escape(spec.name)}</span>
          <span class="catalog-card-id">#${part}${color ? ' · ' + escape(colors[color][0]) : ''}</span>
        </button>`
      }).join('') : '<div class="catalog-empty"><strong>没有匹配的零件</strong><p>试试清除搜索条件，或换一个分类看图找零件。</p><button type="button" class="button secondary" id="clear-catalog-search">清除搜索条件</button></div>'
      grid.scrollTop = 0
      markSelection()
      renderDetail()
      const cards = [...grid.querySelectorAll('[data-candidate]')]
      for (const card of cards) {
        const part = card.dataset.candidate
        shapeFor(catalog[part]).then(() => {
          if (request === pictures && dialog.open) thumbnail(card.querySelector('canvas'), part, resultColors.get(part) || sampleColor(part))
        }).catch(() => {
          if (request === pictures) card.querySelector('.catalog-art').textContent = '缩略图暂不可用'
        })
      }
    }

    function renderDetail() {
      const request = ++preview
      if (!candidate) {
        detail.innerHTML = '<div class="catalog-detail-empty">选择缩略图查看零件。</div>'
        return
      }
      const part = candidate
      const spec = catalog[part]
      const variants = Object.entries(spec.variants)
      const [, colorHex] = colors[currentColor]
      const design = spec.designIds.find(id => id === part) || spec.designIds[0]
      detail.innerHTML = `<div class="catalog-detail-main">
        <div class="catalog-detail-art"><canvas aria-hidden="true"></canvas></div>
        <div class="catalog-angles" aria-label="零件预览方向">${[['orbit', '立体'], ['front', '正面'], ['right', '侧面'], ['top', '俯视']].map(([view, label]) =>
          `<button type="button" data-angle="${view}" aria-pressed="${currentView === view}">${label}</button>`
        ).join('')}</div>
        <div class="catalog-detail-name"><h3>${escape(spec.name)}</h3>
          ${spec.english && spec.english !== spec.name ? `<p lang="en">${escape(spec.english)}</p>` : ''}
        </div>
        <dl class="catalog-ids"><div><dt>零件编号</dt><dd>#${part}</dd></div>
          ${design && design !== part ? `<div><dt>乐高设计编号</dt><dd>${design}</dd></div>` : ''}
          <div><dt>乐高实物编号</dt><dd>${spec.variants[currentColor]}</dd></div>
        </dl>
        <label class="catalog-color">选择颜色
          <span class="catalog-color-control"><span class="catalog-color-dot" style="--swatch:${colorHex}"></span>
          <select id="catalog-color" aria-label="选择零件颜色">${variants.map(([key]) =>
            `<option value="${key}" ${key === currentColor ? 'selected' : ''}>${escape(colors[key][0])}</option>`
          ).join('')}</select>${icon('chevron')}</span>
        </label>
        ${spec.author ? `<p class="catalog-author">LDraw 模型作者 <span>${escape(spec.author)}</span></p>` : ''}
        <div id="catalog-add-status" class="dialog-error" role="status"></div>
      </div>
      <button type="button" id="add-catalog-part" class="button primary" aria-label="添加到模型" disabled>${icon('plus')}添加到模型</button>`
      shapeFor(spec).then(() => {
        if (request !== preview || !dialog.open) return
        thumbnail(detail.querySelector('canvas'), part, currentColor, currentView)
        $('add-catalog-part').disabled = false
      }).catch(() => {
        if (request === preview) $('catalog-add-status').textContent = '3D 零件暂时无法加载。'
      })
    }

    function setCategory(value) {
      category = value
      page = 0
      renderResults()
    }

    $('close-parts').onclick = () => dialog.close()
    dialog.addEventListener('close', () => { pictures++; preview++; clearTimeout(searchTimer) })
    nav.onclick = event => {
      const key = event.target.closest('[data-family]')?.dataset.family
      if (key) setCategory(key)
    }
    mobile.onchange = () => setCategory(mobile.value)
    search.oninput = () => {
      clearTimeout(searchTimer)
      searchTimer = setTimeout(() => {
        page = 0
        renderResults()
      }, 100)
    }
    grid.onclick = event => {
      const part = event.target.closest('[data-candidate]')?.dataset.candidate
      if (part) {
        setPart(part)
        markSelection()
        renderDetail()
      } else if (event.target.id === 'clear-catalog-search') {
        search.value = ''
        setCategory('all')
        search.focus()
      }
    }
    pages.onclick = event => {
      const step = event.target.closest('[data-page]')?.dataset.page
      if (!step) return
      page += Number(step)
      renderResults()
      pages.querySelector(`[data-page="${step}"]:not(:disabled)`)?.focus({ preventScroll: true })
    }
    detail.onchange = event => {
      if (event.target.id !== 'catalog-color') return
      currentColor = event.target.value
      renderDetail()
      $('catalog-color')?.focus({ preventScroll: true })
    }
    detail.onclick = event => {
      const angle = event.target.closest('[data-angle]')?.dataset.angle
      if (angle) {
        currentView = angle
        renderDetail()
        detail.querySelector(`[data-angle="${angle}"]`)?.focus({ preventScroll: true })
      }
      if (event.target.closest('#add-catalog-part')) {
        if (addPart(candidate, currentColor)) dialog.close()
        else $('catalog-add-status').textContent = $('toast').textContent
      }
    }
    return { open }
  }

  root.BrickPartsLibrary = setup
})(globalThis)
