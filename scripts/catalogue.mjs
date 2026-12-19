// Run from the repository root with node scripts/catalogue.mjs.
// Use the game's own hero batch and effects. Only framing and labels live here.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5272, strictPort: true, hmr: false },
})
let browser
try {
  await server.listen()
  const root = server.resolvedUrls.local[0]
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      process.env.CHROME_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
  })
  const page = await browser.newPage({ serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.route('**/*', (r) => {
    const url = r.request().url()
    if (url === root)
      return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Shipyard</title>' })
    return url.startsWith(root) ? r.continue() : r.abort()
  })
  await page.routeWebSocket('**/*', () => {}) // Keep Vite updates out of the capture.
  await page.goto(root)
  const sheet = await page.evaluate(async () => {
    const [{ Stage }, { specs, sideOf }, { kinds }] = await Promise.all([
      import('/src/stage.ts'),
      import('/src/catalog.ts'),
      import('/src/types.ts'),
      import('/src/style.css'),
    ])
    const title = '600 62px "Barlow Condensed"'
    const name = '600 40px "Barlow Condensed"'
    const label = '500 23px "IBM Plex Mono"'
    await Promise.all([title, name, label].map((font) => document.fonts.load(font)))
    const order = Object.keys(specs)
    if (order.length !== kinds.length || kinds.some((k) => !specs[k])) throw Error('Catalogue mismatch')
    const pad = 42,
      gap = 16,
      header = 144,
      w = 768,
      h = 352,
      caption = 118
    const board = document.createElement('canvas')
    board.width = 2 * pad + 4 * w + 3 * gap
    board.height = header + Math.ceil(order.length / 4) * (h + caption + gap) + pad - gap
    const ctx = board.getContext('2d')
    const text = (line, x, y, font, color, align = 'left') => {
      ctx.fillStyle = color
      ctx.textAlign = align
      ctx.font = font
      ctx.fillText(line, x, y, font === name ? w - 210 : board.width)
    }
    ctx.fillStyle = '#050c16'
    ctx.fillRect(0, 0, board.width, board.height)
    text('APEX FLEET', pad, 94, title, '#ffbf6d')
    text('/   SHIPYARD', pad + ctx.measureText('APEX FLEET   ').width, 94, title, '#eaf5ff')
    text(
      order.length + ' CLASSES   /   INDIVIDUALLY SCALED',
      board.width - pad,
      84,
      label,
      '#9ab4c9',
      'right',
    )
    const stage = new Stage(document.createElement('canvas'))
    const { fleet, fx, renderer, camera, scene } = stage
    renderer.setSize(w * 2, h * 2, false)
    renderer.setClearColor(0x0c1929)
    const rotation = camera.quaternion.clone()
    const origin = camera.position.clone()
    const p = origin.clone(),
      matrix = camera.matrixWorld.clone()
    camera.aspect = w / h
    camera.position.set(-0.74, 0.64, 1.27)
    camera.lookAt(origin)
    camera.updateMatrixWorld()
    for (const [i, kind] of order.entries()) {
      const spec = specs[kind],
        hostile = sideOf(kind)
      const x = pad + (w + gap) * (i % 4),
        y = header + (h + caption + gap) * Math.floor(i / 4)
      camera.clearViewOffset()
      camera.zoom = 1
      camera.updateProjectionMatrix()
      fx.begin(null, 0)
      fleet.begin(camera, 0, 1, 'sol')
      // Show coalition drives and the opposing ships' forward apertures.
      rotation.setFromAxisAngle({ x: 0, y: 1, z: 0 }, hostile ? 1.64 : 0.45)
      fleet.draw(kind, origin, rotation, 1, 0, 1, 0.11, true)
      fleet.end()
      fx.end()
      const mesh = scene.children.find((o) => o.isInstancedMesh && o.visible && o.count === 1)
      if (!mesh || fleet.visible !== 1) throw Error('Missing ' + kind)
      // Fit the projected ship including swept tips, without changing its aspect.
      const vertices = mesh.geometry.getAttribute('position')
      mesh.getMatrixAt(0, matrix)
      let left = Infinity,
        right = -Infinity,
        bottom = Infinity,
        top = -Infinity
      for (let j = 0; j < vertices.count; j++) {
        p.fromBufferAttribute(vertices, j).applyMatrix4(matrix).project(camera)
        left = Math.min(left, p.x)
        right = Math.max(right, p.x)
        bottom = Math.min(bottom, p.y)
        top = Math.max(top, p.y)
      }
      camera.zoom = Math.min(1.62 / (right - left), 1.69 / (top - bottom))
      camera.setViewOffset(
        w,
        h,
        (w * (left + right) * camera.zoom) / 4 + (hostile ? 0 : w * 0.023),
        (-h * (top + bottom) * camera.zoom) / 4,
        w,
        h,
      )
      renderer.clear()
      renderer.render(scene, camera)
      if (renderer.getContext().isContextLost()) throw Error('WebGL context lost on ' + kind)
      ctx.drawImage(renderer.domElement, x, y, w, h)
      const pixels = ctx.getImageData(x, y, w, h).data
      let lit = 0
      for (let j = 0; j < pixels.length; j += 4) {
        if (Math.max(pixels[j], pixels[j + 1], pixels[j + 2]) > 82) lit++
      }
      if (lit < w * h * 0.005) throw Error('Underexposed or blank frame for ' + kind)
      ctx.fillStyle = '#112136'
      ctx.fillRect(x, y + h, w, caption)
      text(spec.name.toUpperCase(), x + 26, y + h + 52, name, '#f0f6ff')
      text(spec.faction.toUpperCase(), x + 26, y + h + 91, label, hostile ? '#ff9884' : '#80cffe')
      text(
        Math.round(spec.length * 1000).toLocaleString('en-US') + ' m',
        x + w - 26,
        y + h + 52,
        label,
        '#bed4e9',
        'right',
      )
    }
    renderer.dispose()
    return board.toDataURL('image/png')
  })
  assert.deepEqual(errors, [])
  assert.match(sheet, /^data:image\/png;base64,/)
  await mkdir('artifacts', { recursive: true })
  await writeFile('artifacts/catalogue.png', Buffer.from(sheet.split(',')[1], 'base64'))
  console.log('Captured the fleet in artifacts/catalogue.png')
} finally {
  await browser?.close()
  await server.close()
}
