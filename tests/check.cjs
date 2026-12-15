require('node:fs').mkdirSync('artifacts', { recursive: true })
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  process.env.PORT = '3192'
  await import('../server/index.mjs')
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 1320, height: 864 },
      deviceScaleFactor: 1,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const requests = []
    await page.route('**/status', (r) => r.fulfill({ json: true }))
    await page.route('**/generate/*', (r) => {
      const id = r.request().url().split('/').pop()
      requests.push(id)
      if (requests.length === 2) return r.fulfill({ status: 502, body: '模拟失败' })
      return r.fulfill({ path: 'public/img/dog.png', contentType: 'image/png' })
    })
    await page.goto('http://127.0.0.1:3192/')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'artifacts/home.png', fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'artifacts/phone.png', fullPage: true })
    await page.setViewportSize({ width: 1320, height: 864 })
    await page.click('#explore')
    await page.locator('.card').nth(1).click()
    await page.setInputFiles('input[type=file]', 'public/img/cat.png')
    await page.waitForSelector('#upload img:not([hidden])')
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('单独计费'),
    )
    await page.click('[data-key=what]')
    await page.click('#go')
    await page.getByText('重试').click({ timeout: 15000 })
    await page.waitForFunction(() => document.querySelectorAll('canvas').length === 2)
    await page.fill('input[type=text]', '你好')
    await page.waitForTimeout(300)
    for (const b of await page.getByText('保存 PNG').all()) {
      const d = page.waitForEvent('download', { timeout: 15000 })
      await b.click()
      console.log((await d).suggestedFilename())
    }
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'artifacts/mobile.png', fullPage: true })
    await page.click('nav a[href="#portrait"]')
    await page.waitForSelector('#results .mini img')
    await page.waitForFunction(() => document.querySelector('#results img').naturalWidth > 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'artifacts/portrait-view.png', fullPage: true })
    for (const id of ['doodle', 'felt', 'retro', 'portrait']) {
      await page.click('[data-look=' + id + ']')
      assert.equal(
        await page.locator('#results .mini img').getAttribute('src'),
        '/img/style-' + id + '.png',
      )
    }
    await page.setViewportSize({ width: 1320, height: 900 })
    await page.screenshot({ path: 'artifacts/styles-view.png', fullPage: true })
    for (const id of ['portrait', 'doodle', 'felt', 'retro']) {
      await page.click('[data-look=' + id + ']')
      await page.click('#go')
      await page.waitForFunction(() => !document.querySelector('#go').disabled)
      const name = await page.locator('[data-look=' + id + '] span').textContent()
      const download = page.waitForEvent('download', { timeout: 15000 })
      await page.locator('#results .tile').first().getByText('保存 PNG').click()
      assert.equal((await download).suggestedFilename(), '它趣-' + name + '头像.png')
    }
    assert.deepEqual(requests, ['love', 'what', 'what', 'portrait', 'doodle', 'felt', 'retro'])
    await page.setViewportSize({ width: 1320, height: 864 })
    await page.click('nav a[href="/bricks/"]')
    const title = async (text) =>
      page.waitForFunction(
        (expected) => document.querySelector('#header-title')?.textContent === expected,
        text,
        { timeout: 20000 },
      )
    await title('多多 · 圆滚滚 Q 版')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'artifacts/brick.png' })
    await page.getByText('多多手册').click()
    await page.locator('select').waitFor({ timeout: 5000 })
    for (let i = 1; i <= 18; i++) await page.locator('select').selectOption(String(i))
    await page.getByText('在工坊查看 3D 图纸').click()
    await title('多多 · 红尾小鹦鹉')
    require('node:child_process').execFileSync(process.execPath, [
      'tools/portable.cjs',
      'public/bricks/山间小屋.json',
      'artifacts/test-house.html',
    ])
    await page.goto(
      require('node:url').pathToFileURL(require('node:path').resolve('artifacts/test-house.html'))
        .href,
    )
    await page.waitForFunction(
      () =>
        document.querySelector('#header-title')?.textContent === '山间小屋' &&
        document.querySelector('canvas'),
      null,
      { timeout: 20000 },
    )
    assert.deepEqual(errors, [])
    console.log('头像、表情、积木、手册与离线图纸通过')
  } finally {
    await browser.close()
  }
})().then(() => process.exit(0))
