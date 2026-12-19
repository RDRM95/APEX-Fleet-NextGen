import './style.css'
import './battle.css'
import { Trial } from './trial'
import { Stage, views, yardViews, type Scale, type View } from './stage'
import { Scope } from './scope'
import { Overlay } from './overlay'
import { Sound } from './sound'
import { Session, speeds, type Recording } from './session'
import { type Config, type Kind, type Command, type SimEvent, type Vec } from './types'
import { sideOf, specs, availableKind } from './catalog'
import { DT, rosterFor } from './sim'
import { nav, builderMenu, operationsMenu, yardMenu, fmt, roster, opts, type Page, type Roster } from './menu'
import { battleHud, refreshHud, timecode } from './hud'
import { icon, tool } from './icons'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T
const ui = el('ui'),
  dialogs = el('dialogs'),
  orbit = el('orbit'),
  canvas = el<HTMLCanvasElement>('space')
function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem('apex-v1-' + key) ?? 'null') ?? initial
  } catch {
    return initial
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem('apex-v1-' + key, JSON.stringify(value))
  } catch {
    notify('Storage unavailable · session only')
  }
}

const prefs = read('settings', {
  quality: 'native' as Scale,
  volume: 0.65,
  muted: false,
  music: true,
  perf: false,
  grid: true,
})
const config: Config = { count: 128, timeline: 'apex', scenario: 'sol', seed: 2186 }
let custom = read<Roster>('roster', rosterFor(config))
let saved = read<Recording | null>('recording', null)
let game: Session | null = null,
  page: Page = 'operations',
  model: Kind = 'dreadnought',
  modal = '',
  hidden = false
let expandedYard = false
let moving = false,
  height = 0,
  marker: Vec | null = null,
  firing = false,
  stopped = false
let pointer: { x: number; y: number; button: number; moved: boolean } | undefined
let mouseX = 0,
  mouseY = 0,
  elapsed = 0,
  acc = 0,
  fps = 0,
  lastTime = 0,
  hudTime = 0,
  toastTimer = 0
const keys = new Set<string>()
let overlay: Overlay
const sound = new Sound()
let trial: Trial | null = null
let stage: Stage
let scope: Scope
let fireAfter = 0,
  photo = false,
  restore = false
const groups = new Map<string, number[]>()

function notify(message: string) {
  const t = el('toast')
  t.textContent = message
  t.className = 'show'
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (t.className = ''), 2700)
}
function audio() {
  sound.setVolume(prefs.muted ? 0 : prefs.volume)
  sound.setMusic(prefs.music)
}
function resize() {
  if (trial) stopTrial()
  stage.resize(prefs.quality)
  stage.showGrid = prefs.grid
  overlay.resize()
  if (page === 'shipyard' && !game) stage.yardFrame = el('yard-frame').getBoundingClientRect()
}
function refreshYard() {
  ui.classList.toggle('expanded-yard', expandedYard)
  stage.yardFrame = el('yard-frame').getBoundingClientRect()
  ui.querySelector<HTMLElement>('[data-action=yard-expand]')!.innerHTML = expandedYard
    ? icon('regroup') + ' Details'
    : icon('full') + ' Expand'
  const spin = ui.querySelector<HTMLButtonElement>('[data-action=yard-spin]')!
  spin.setAttribute('aria-pressed', String(stage.yardSpin))
  spin.innerHTML = icon(stage.yardSpin ? 'pause' : 'play') + ' Spin'
  for (const v of yardViews) {
    ui.querySelector(`[data-action=yard-${v}]`)!.setAttribute('aria-pressed', String(stage.yardView === v))
  }
  yardZoom(1)
}
function yardZoom(factor: number) {
  stage.yardScale = Math.max(0.33, Math.min(3, stage.yardScale * factor))
  el('yard-zoom').textContent = Math.round(100 * stage.yardScale) + '%'
  ui.querySelector<HTMLButtonElement>('[data-action=yard-minus]')!.disabled = stage.yardScale <= 0.33
  ui.querySelector<HTMLButtonElement>('[data-action=yard-plus]')!.disabled = stage.yardScale >= 3
}
function inspect(action: string) {
  const view = yardViews.find((v) => v === action)
  if (action === 'plus' || action === 'minus') {
    yardZoom(action === 'plus' ? 1.2 : 1 / 1.2)
    return
  }
  if (action === 'photo') {
    photo = true
    return
  }
  if (action === 'expand') expandedYard = !expandedYard
  else if (action === 'spin') {
    stage.yardSpin = !stage.yardSpin
    stage.yardView = null
  } else if (view || action === 'reset') stage.setYardView(view ?? null, model)
  refreshYard()
}
function menu(p: Page) {
  if (trial) stopTrial()
  if (game) record()
  if (p === 'shipyard' && (game || page !== p)) {
    expandedYard = false
    stage.setYardView(null, model)
  }
  game = null
  page = p
  orbit.dataset.scene = config.scenario
  orbit.hidden = page === 'shipyard' || (!stage.software && graphicsReady)
  hidden = false
  cancelMove()
  overlay.clear()
  stage.fx.clear()
  close()
  overlay.ctx.canvas.hidden = true
  ui.hidden = false
  ui.className = 'menu'
  ui.innerHTML =
    nav(page, prefs.muted) +
    (page === 'operations'
      ? operationsMenu(config, !!saved)
      : page === 'shipyard'
        ? yardMenu(model, config)
        : builderMenu(config, custom))
  if (page === 'builder') totals()
  if (page === 'shipyard') refreshYard()
}
function inspectModel(kind: Kind) {
  model = kind
  if (stage.yardSpin || stage.yardView) stage.setYardView(stage.yardView, kind)
  else stage.yardScale = 1
  menu('shipyard')
}
function totals() {
  const count = [0, 0]
  for (const k of roster) if (availableKind(k, config.timeline) === k) count[sideOf(k)] += custom[k] ?? 0
  count.forEach((n, i) => (el('total' + i).textContent = fmt(n)))
  const total = count[0] + count[1],
    valid = !!count[0] && !!count[1] && total <= 8192
  el('total').textContent = valid
    ? fmt(total) + ' vessels'
    : total > 8192
      ? 'Limit of 8,192 vessels'
      : 'Add ships to both fleets'
  ui.querySelector<HTMLButtonElement>('[data-action=deploy]')!.disabled = !valid
}
function launch(c: Config, rec?: Recording) {
  orbit.hidden = true
  game = new Session(c, rec)
  close()
  cancelMove()
  hidden = false
  ui.hidden = false
  stopped = false
  overlay.ctx.canvas.hidden = false
  keys.clear()
  stage.fx.clear()
  acc = 0
  lastTime = 0
  hudTime = 0
  overlay.hover = -1
  stage.setView(rec ? 'Director' : 'Follow', game.sim.ships.length)
  ui.innerHTML = battleHud(game)
  groups.clear()
  scope = new Scope(el('scope'), stage.software)
  scope.canvas.oncontextmenu = (e) => e.preventDefault()
  scope.canvas.onpointerdown = (e) => {
    const s = game
    if (!s) return
    const result = scope.locate(e.clientX, e.clientY, s)
    if (!result) return
    const { id, point } = result
    if (moving) command({ order: 'move', point: { ...point, y: height } })
    else if (e.button === 2) {
      if (id < 0) command({ order: 'move', point })
      else if (id !== s.focus)
        command({ order: s.ship.side === s.sim.ships[id].side ? 'escort' : 'focus', target: id })
    } else if (id >= 0) {
      s.select([id], e.shiftKey)
      sound.ui('select')
    } else {
      if (!stage.tactical) view('Tactical')
      stage.center.copy(point)
    }
    hudTime = 0
  }
  refreshHud(game, stage, game.ship, false, 0, prefs.perf)
  sound.ui('start')
  notify(rec ? 'Replay  /  Esc to take control' : '1 Tactical   ·   3 Bridge   ·   C Helm   ·   Space Pause')
}
function record() {
  if (game && !game.replay && game.sim.tick > 0) {
    saved = game.recording
    save('recording', saved)
  }
}
function cancelMove() {
  moving = false
  marker = null
  overlay.box = undefined
}
function view(which: View) {
  if (!game) return
  if (which !== 'Bridge' && which !== 'Follow') {
    game.helm = false
    game.lock = -1
  }
  stage.setView(which, game.sim.ships.length)
  overlay.ctx.canvas.hidden = hidden && which !== 'Plot'
  cancelMove()
  hudTime = 0
  el('advanced').hidden = true
}
function command(c: Command) {
  if (!game || game.replay) return
  game.command(c)
  cancelMove()
  hudTime = 0
  el('advanced').hidden = true
  sound.ui('order')
  const label =
    c.order ??
    c.formation ??
    c.power ??
    (c.holdFire !== undefined ? (c.holdFire ? 'Hold fire' : 'Resume fire') : c.recall ? 'Recall' : 'Launch')
  notify(label.toUpperCase() + '  /  ' + fmt(game.selection.size) + ' selected')
}
function close() {
  dialogs.replaceChildren()
  modal = ''
  keys.clear()
  pointer = undefined
  firing = false
}
function dialog(name: string, title: string, body: string) {
  close()
  modal = name
  dialogs.innerHTML = `<div class="backdrop"><section class="dialog" role="dialog" aria-label="${title}"><div class="row"><h2>${title}</h2>${tool('close', 'close', 'Close')}</div>${body}</section></div>`
}
const row = (label: string, value: string | number) => `<div class="key">${label}<span>${value}</span></div>`
const check = (key: 'perf' | 'grid' | 'music' | 'muted', text: string) =>
  `<label>${text}<input id="${key}" type="checkbox" ${prefs[key] ? 'checked' : ''}></label>`
function stopTrial() {
  trial?.stop()
  trial = null
  el('trial')?.remove()
}
function startTrial() {
  if (!game || stopped) return
  close()
  trial = new Trial(game, stage)
  const tag = document.createElement('div')
  tag.id = 'trial'
  tag.textContent = 'Sampling frames'
  document.body.appendChild(tag)
}
function measure(now: number) {
  if (!trial) return
  const result = trial.sample(now)
  el('trial').textContent = 'Benchmark   /   ' + trial.remaining() + ' s    ·    Esc cancels'
  if (!result) return
  stopTrial()
  if (stopped) return
  dialog(
    'report',
    'Frame report',
    `
  ${row('Resolution', result.resolution)}
  ${row('Profile · camera', result.profile + ' · ' + result.camera)}
  ${row('Deployed · remaining', fmt(result.count) + ' · ' + fmt(result.remaining))}
  ${row('Sample', result.frames + ' frames in ' + (result.milliseconds / 1000).toFixed(2) + ' s')}
  ${row('Average', result.fps.toFixed(2) + ' FPS')}
  ${row('Frame time · median', result.median.toFixed(2) + ' ms')}
  ${row('Frame time · 95th percentile', result.p95.toFixed(2) + ' ms')}
  ${row('Mean WebGL draw calls', result.calls.toFixed(1))}
  ${row('Battle time', result.simSeconds.toFixed(2) + ' s at ' + result.speed + '×')}
  <p id="rendererName"></p>
  <div class="row"><button data-action="measure">Run again</button><button class="gold" data-action="close">Done</button></div>`,
  )
  el('rendererName').textContent = result.device
}
function settings() {
  dialog(
    'settings',
    'Settings',
    `
   <label>Render resolution<select id="quality">${opts(['eco', 'balanced', 'native', 'ultra'], prefs.quality, ['Performance · 62%', 'Balanced · 85%', 'Native pixels', '4K · 2160p'])}</select></label>
   ${check('grid', 'Tactical grid')}${check('perf', 'Frame and draw statistics')}
   <label>Master volume<input id="volume" type="range" min="0" max="1" step=".01" value="${prefs.volume}"></label>
   ${check('music', 'Adaptive score')}${check('muted', 'Mute all sound')}
   <p>Native uses your display’s physical pixels. At 16∶9 the 4K setting renders 3840 × 2160. For slower hardware, lower the render resolution or fleet size.</p>
   <p>${game && !stopped ? 'Measuring runs this battle at the selected speed for 15 seconds. Press Esc to cancel.' : 'In a battle, press F8 to measure frame times on this device.'}</p>
   <div class="row"><button data-action="full">Fullscreen</button>${game && !stopped ? '<button data-action="measure">Measure FPS</button>' : ''}<button class="gold"  data-action="close">Done</button></div>`,
  )
}
function help() {
  dialog(
    'help',
    'Command guide',
    `
   <p>Hold the field by destroying the opposing fleet or forcing its withdrawal. Your ships fight on their own until you give orders. Pause to plan.</p>
   ${row('Pause · change speed', 'Space · [ ]')}${row('Cameras · hide HUD', '1 – 6 · H')}
   ${row('Save 2160p still without HUD', 'P')}
   ${row('Select · add · follow', 'Click · Shift · double-click')}
   ${row('Tactical or Plot box selection', 'Left drag')}
   ${row('Orbit · zoom', 'Right drag · wheel')}
   ${row('Tactical move · focus · escort', 'Right-click space · foe · ally')}
   ${row('Set altitude in Move mode', 'M then wheel')}
   ${row('Select coalition · roster', 'Tab · L')}
   ${row('Assign · recall group', 'Hold G · Shift + 1–9')}
   ${row('Radar selection · order', 'Click · right-click')}
   ${row('Hold · engage', 'X · V')}
   ${row('Pan or free flight', 'WASD · RF · Shift')}
   ${row('Take or release helm', 'C')}
   ${row('Throttle · yaw · stop', 'W/S · A/D · X')}
   ${row('Pitch · strafe · lift · roll', '↑↓ · ←→ · R/F · Q/E')}
   ${row('Lock · auto lock · fire', 'Click · T · J or hold mouse')}
   <p>Press 6 for a lighter command plot with range rings and altitude lines. Press 3 to look around the bridge. Drag to look and double-click empty space to centre. You can take command of either side. At the helm, centre a contact in your forward arc before firing.</p>
   <h3>Successful Refuse</h3><p>In Prime / APEX, Shepard survives, earlier mobilisation unites the coalition, and the Black Fleet joins the defence. No Crucible ends the battle for you. Baseline 2186 removes the refits for comparison. Combat values are simulation estimates.</p>
   <small>Unofficial fan simulation · original geometry and sound</small>`,
  )
}
function pauseMenu() {
  if (!game) return
  dialog(
    'menu',
    'Engagement',
    `
  ${row('Elapsed', timecode(game.sim.time))}${row('Seed', game.sim.config.seed)}${row('Timeline', game.sim.config.timeline === 'apex' ? 'Prime / APEX' : 'Baseline 2186')}
  <div class="row"><button data-action="help">Controls</button><button data-action="settings">Settings</button><button data-action="restart">Restart</button></div>
  <div class="row"><button data-action="operations">End sortie</button>${game.replay ? '<button data-action="takeover">Take control</button>' : ''}<button class="gold" data-action="close">Return</button></div>`,
  )
}
function debrief() {
  if (!game) return
  const b = game.sim
  dialog(
    'debrief',
    b.winner === 0 ? 'Coalition victory' : b.winner === 1 ? 'Reaper victory' : 'Mutual destruction',
    `
  ${row('Battle duration', timecode(b.time))}
  ${row('Coalition on station', fmt(b.alive[0]) + ' / ' + fmt(game.initial[0]))}
  ${row('Reapers on station', fmt(b.alive[1]) + ' / ' + fmt(game.initial[1]))}
  ${row('Withdrawn ships', b.escaped[0] + b.escaped[1])}
  ${row('Shots · hits', fmt(b.combat.shots) + ' · ' + fmt(b.combat.hits))}
  ${row('Top scorer', b.ships.reduce((a, b) => (a.kills >= b.kills ? a : b)).name)}
  <div class="row"><button data-action="replay">Replay</button><button data-action="restart">Restart</button><button class="gold" data-action="operations">Operations</button></div>`,
  )
}
function manifest() {
  if (!game) return
  dialog(
    'manifest',
    'Ship roster',
    '<input id="query" placeholder="Search names, classes or factions" aria-label="Search ships"><div class="scroll" id="results"></div><small id="found"></small>',
  )
  filterRoster()
  el('query').focus()
}
function filterRoster() {
  if (!game) return
  const search = el<HTMLInputElement>('query').value.toLowerCase()
  const list = game.sim.ships.filter(
    (u) => u.alive && [u.name, u.spec.name, u.spec.faction].join(' ').toLowerCase().includes(search),
  )
  el('results').innerHTML = list
    .slice(0, 120)
    .map(
      (u) =>
        `<button data-action="ship-${u.id}" style="color:var(--${u.side ? 'red' : 'blue'})">${u.name} <small>${Math.ceil((100 * u.hull) / u.spec.hull)}% hull</small></button>`,
    )
    .join('')
  el('found').textContent = fmt(list.length) + ' matches' + (list.length > 120 ? ' · first 120 shown' : '')
}
function action(id: string) {
  if (trial) return
  const s = game
  sound.ui('select')
  if (id.startsWith('yard-') && page === 'shipyard' && !s) {
    inspect(id.slice(5))
    return
  }
  if (id.startsWith('theatre-')) {
    config.scenario = id.slice(8) as Config['scenario']
    menu('operations')
    return
  }
  if (id.startsWith('view-')) {
    view(views[+id.slice(5)])
    return
  }
  if (id.startsWith('wing-') && s) {
    s.group(+id.slice(5))
    if (!stage.tactical) view('Tactical')
    return
  }
  if (id.startsWith('ship-') && s) {
    s.select([+id.slice(5)])
    close()
    if (stage.mode !== 'Plot') view('Follow')
    return
  }
  switch (id) {
    case 'operations':
    case 'builder':
    case 'shipyard':
      menu(id)
      break
    case 'prev':
    case 'next':
      inspectModel(roster[(roster.indexOf(model) + (id === 'next' ? 1 : -1) + roster.length) % roster.length])
      break
    case 'deploy':
      if (page === 'builder') {
        const list: Roster = {}
        for (const k of roster) if (availableKind(k, config.timeline) === k) list[k] = custom[k] ?? 0
        save('roster', custom)
        launch({ ...config, scenario: 'custom', roster: list })
      } else launch(config)
      break
    case 'close':
      close()
      if (!game) menu(page)
      break
    case 'menu':
      if (stopped) debrief()
      else pauseMenu()
      break
    case 'measure':
      startTrial()
      break
    case 'settings':
      settings()
      break
    case 'help':
      help()
      break
    case 'replay':
      if (saved) launch(saved.config, saved)
      break
    case 'takeover':
      s?.takeOver()
      close()
      break
    case 'restart':
      if (s) launch(s.sim.config)
      break
    case 'mute':
      prefs.muted = !prefs.muted
      audio()
      save('settings', prefs)
      if (!s) menu(page)
      break
    case 'full':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => notify('Fullscreen unavailable · try F11'))
      break
    case 'reset':
      custom = rosterFor(config)
      menu('builder')
      break
    case 'clear':
      custom = {}
      menu('builder')
      break
    case 'pause':
      if (s) {
        s.paused = !s.paused
        sound.ui('pause')
        if (s.paused) record()
      }
      break
    case 'hud':
      hidden = !hidden
      ui.hidden = hidden
      overlay.ctx.canvas.hidden = hidden && stage.mode !== 'Plot'
      if (hidden) el('toast').className = ''
      break
    case 'manifest':
      manifest()
      break
    case 'all':
      s?.group(-1)
      if (!stage.tactical) view('Tactical')
      break
    case 'move':
      if (s) {
        if (!stage.tactical) view('Tactical')
        moving = true
        height = s.ship.y
        updateMarker()
      }
      break
    case 'hold':
    case 'engage':
    case 'regroup':
    case 'withdraw':
      command({ order: id })
      break
    case 'more':
      el('advanced').hidden = !el('advanced').hidden
      break
    case 'cease':
      if (s) command({ holdFire: !s.ship.holdFire })
      break
    case 'recall':
    case 'launch':
      command({ recall: id === 'recall' })
      break
    case 'look':
      if (s && s.sim.ships[s.ship.target]?.alive) {
        s.select([s.ship.target])
        view('Follow')
      }
      break
    case 'cycle':
    case 'cycle-back':
      if (s) {
        const ships = s.sim.ships
        for (let i = 1; i <= ships.length; i++) {
          const j = (s.focus + ships.length + i * (id === 'cycle' ? 1 : -1)) % ships.length
          if (ships[j].alive) {
            s.select([j])
            break
          }
        }
      }
      break
    case 'helm':
      if (s && !s.replay) {
        if (!s.helm) {
          s.select([s.focus])
          if (stage.mode !== 'Bridge') view('Follow')
          else stage.yaw = stage.pitch = 0
          s.helm = true
          s.throttle = 0.4
          notify('W/S thrust  ·  A/D steer  ·  ↑↓ pitch  ·  J fire')
        } else {
          s.helm = false
          s.lock = -1
          notify('Autopilot restored')
        }
      }
      break
  }
  hudTime = 0
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button[data-action]')
  if (b && !b.disabled) {
    b.blur()
    action(b.dataset.action!)
  } else if ((e.target as Element).classList.contains('backdrop')) action('close')
})
document.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  const v = input.value
  const k = input.dataset.kind as Kind
  if (k) {
    custom[k] = Math.max(0, Math.min(8191, Math.floor(+v) || 0))
    if (v !== '') input.value = String(custom[k])
    totals()
    return
  }
  switch (input.id) {
    case 'seed':
      config.seed = Math.max(1, Math.min(2147483647, Math.floor(+v) || 1))
      return
    case 'query':
      filterRoster()
      return
    case 'volume':
      prefs.volume = +v
      audio()
      save('settings', prefs)
      return
  }
})
document.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement
  const v = input.value
  switch (input.id) {
    case 'seed':
      input.value = String(config.seed)
      break
    case 'timeline':
      config.timeline = v as Config['timeline']
      menu(page)
      break
    case 'count':
      config.count = +v
      break
    case 'model':
      inspectModel(v as Kind)
      break
    case 'speed':
      if (game) game.speed = +v
      break
    case 'formation':
      if (v) command({ formation: v as Command['formation'] })
      input.value = ''
      break
    case 'power':
      command({ power: v as Command['power'] })
      break
    case 'quality':
      prefs.quality = v as Scale
      resize()
      break
    case 'perf':
    case 'grid':
    case 'music':
    case 'muted':
      prefs[input.id] = input.checked
      audio()
      stage.showGrid = prefs.grid
      break
  }
  input.blur()
  save('settings', prefs)
})

function updateMarker() {
  if (moving) marker = stage.destination(mouseX, mouseY, height)
}
function activatePointer(x: number, y: number, button: number, add: boolean) {
  const s = game
  if (!s) return
  const id = overlay.pick(s, x, y, s.helm)
  if (s.helm) {
    if (id >= 0) {
      s.lock = id
      notify('Locked  /  ' + s.sim.ships[id].name)
    }
    return
  }
  if (moving) {
    if (marker) command({ order: 'move', point: { x: marker.x, y: marker.y, z: marker.z } })
    else notify('Choose a point nearer the formation')
  } else if (button === 2) {
    if (id >= 0) {
      if (id !== s.focus)
        command({ order: s.ship.side === s.sim.ships[id].side ? 'escort' : 'focus', target: id })
    } else if (stage.tactical) {
      const hit = stage.destination(x, y, s.ship.y)
      if (hit) command({ order: 'move', point: { x: hit.x, y: hit.y, z: hit.z } })
    }
  } else if (id >= 0) {
    s.select([id], add)
    sound.ui('select')
  }
  hudTime = 0
}
function pointerEvents() {
  document.addEventListener('pointerdown', () => sound.unlock(), true)
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    mouseX = e.clientX
    mouseY = e.clientY
    pointer = { x: mouseX, y: mouseY, button: e.button, moved: false }
    firing = !!game?.helm && e.button === 0
    if (firing) {
      fireAfter = performance.now() + 135
      activatePointer(mouseX, mouseY, e.button, false)
    }
    updateMarker()
  }
  canvas.onpointermove = (e) => {
    const x = e.clientX,
      y = e.clientY,
      dx = x - mouseX,
      dy = y - mouseY
    mouseX = x
    mouseY = y
    updateMarker()
    if (!pointer) {
      if (game) overlay.hover = overlay.pick(game, x, y)
      return
    }
    const w = x - pointer.x,
      h = y - pointer.y
    if (!pointer.moved && Math.hypot(w, h) < 4) return
    pointer.moved = true
    if (!game) {
      if (page === 'shipyard') {
        const changesView = stage.yardSpin || stage.yardView
        stage.yardSpin = false
        stage.turnYard(dx * 0.008, dy * 0.008)
        if (changesView) refreshYard()
      }
    } else if (stage.tactical && pointer.button === 0 && !moving) {
      overlay.box = { x: pointer.x, y: pointer.y, w, h }
    } else if (pointer.button === 1 && stage.tactical) {
      stage.pan(-dx, 0, -dy, 0.002)
    } else if (!game.helm || pointer.button !== 0) stage.rotate(dx, dy)
  }
  canvas.onpointerup = (e) => {
    firing = false
    if (!pointer) return
    if (overlay.box && game) {
      game.select(overlay.area(game, overlay.box), e.shiftKey)
      overlay.box = undefined
      hudTime = 0
    } else if (!pointer.moved && (!game?.helm || e.button !== 0))
      activatePointer(e.clientX, e.clientY, e.button, e.shiftKey)
    pointer = undefined
  }
  canvas.onpointercancel = () => {
    pointer = undefined
    overlay.box = undefined
    firing = false
  }
  canvas.ondblclick = (e) => {
    if (!game) return
    const id = overlay.pick(game, e.clientX, e.clientY)
    if (id >= 0 && !game.helm) {
      game.select([id])
      view('Follow')
    } else if (stage.mode === 'Bridge') {
      stage.pitch = stage.yaw = 0
      stage.zoom = 1
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (!game && page === 'shipyard') yardZoom(Math.exp(-e.deltaY * 0.001))
    if (!game) return
    if (moving) {
      height = Math.max(-24, Math.min(24, height - Math.sign(e.deltaY) * 0.5))
      updateMarker()
    } else stage.wheel(e.deltaY)
  }
}
function keyboard() {
  document.addEventListener('keydown', (e) => {
    sound.unlock()
    const s = game,
      code = e.code
    if (trial) {
      if (code === 'Escape') stopTrial()
      return
    }
    if (code === 'Escape') {
      if (modal) action('close')
      else if (hidden) action('hud')
      else if (moving) cancelMove()
      else if (s && !el('advanced').hidden) el('advanced').hidden = true
      else if (s) action('menu')
      else if (page === 'shipyard' && expandedYard) inspect('expand')
      else menu('operations')
      return
    }
    if (!modal && s && /^Digit[1-9]$/.test(code) && (e.ctrlKey || e.shiftKey || keys.has('KeyG'))) {
      e.preventDefault()
      if (e.repeat) return
      if (e.ctrlKey || keys.has('KeyG')) {
        groups.set(code, [...s.selection])
        notify('Assigned group ' + code[5])
      } else {
        const members = (groups.get(code) ?? []).filter((id) => s.sim.ships[id]?.alive)
        if (members.length) {
          s.select(members)
          notify('Group ' + code[5] + '  /  ' + members.length + ' selected')
        } else notify('Group ' + code[5] + ' empty')
      }
      return
    }
    if (modal || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test((e.target as HTMLElement).tagName))
      return
    if (s && !modal && code === 'F8') {
      e.preventDefault()
      startTrial()
      return
    }
    if (code === 'KeyP' && !e.repeat) {
      photo = true
      return
    }
    if (code === 'Slash' && !e.repeat) {
      action('help')
      return
    }
    if (!s) {
      if (code === 'Digit6' && page === 'operations' && !e.repeat) {
        action('deploy')
        view('Plot')
      }
      if (page === 'shipyard') {
        if (code.startsWith('Arrow')) action(code === 'ArrowLeft' ? 'prev' : 'next')
        if (code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault()
          if (!e.repeat) inspect('spin')
        }
        if (/^Digit[1-5]$/.test(code) && !e.repeat) inspect(yardViews[Number(code[5]) - 1])
        if (code === 'Equal' || code === 'Minus') inspect(code === 'Equal' ? 'plus' : 'minus')
      } else if (code === 'Enter' && !e.repeat)
        ui.querySelector<HTMLButtonElement>('[data-action=deploy]')?.click()
      return
    }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault()
    keys.add(code)
    if (e.repeat) return
    const shortcuts: Record<string, string> = {
      Space: 'pause',
      Tab: 'all',
      KeyH: 'hud',
      KeyC: 'helm',
      KeyL: 'manifest',
      KeyB: 'view-2',
    }
    if (shortcuts[code]) action(shortcuts[code])
    if (/^Digit[1-6]$/.test(code)) view(views[Number(code[5]) - 1])
    if (code === 'BracketLeft' || code === 'BracketRight') {
      s.speed =
        speeds[
          Math.max(
            0,
            Math.min(speeds.length - 1, speeds.indexOf(s.speed) + (code === 'BracketRight' ? 1 : -1)),
          )
        ]
    }
    if (code === 'KeyX') {
      if (s.helm) s.throttle = 0
      else action('hold')
    }
    if (code === 'KeyT' && s.helm) {
      s.lock = -1
      notify('Automatic tracking')
    }
    if (!s.helm && code === 'KeyV') action('engage')
    if (!s.helm && code === 'KeyM' && !s.replay) action('move')
  })
  document.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    firing = false
    pointer = undefined
    overlay.box = undefined
  })
  document.addEventListener('visibilitychange', () => {
    lastTime = 0
    if (document.hidden && trial) stopTrial()
    if (document.hidden && game) {
      game.paused = true
      record()
      sound.update(stage.camera, game.ship, [], false, true, 0)
    }
  })
  window.addEventListener('pagehide', record)
}
const events: SimEvent[] = []
let graphicsReady = false
let stoppedByError = false
function reportProblem(title: string, detail: string) {
  stoppedByError = true
  const screen = el('loading') ?? document.createElement('div')
  screen.id = 'loading'
  if (!screen.isConnected) {
    screen.style.cssText =
      'position:fixed;inset:0;display:grid;place-items:center;color:#ffc16a;background:#050c15;text-align:center'
    document.body.append(screen)
  }
  screen.setAttribute('role', 'alert')
  const box = document.createElement('section')
  const head = document.createElement('h2'),
    body = document.createElement('p')
  head.textContent = title
  body.textContent = detail
  box.append(head, body)
  screen.replaceChildren(box)
}
function frame(now: number) {
  if (stoppedByError) return
  try {
    paintFrame(now)
    requestAnimationFrame(frame)
  } catch (error) {
    console.error(error)
    reportProblem(
      'Fleet display interrupted',
      'The game could not draw a frame. Check the WebGL2 status in edge://gpu or chrome://gpu.',
    )
  }
}
function paintFrame(now: number) {
  const dt = lastTime ? Math.max(0, Math.min(0.25, (now - lastTime) / 1000)) : 0
  if (dt) fps = 0.925 * fps + (0.075 * 1000) / Math.max(1, now - lastTime)
  lastTime = now
  elapsed += dt
  const s = game
  if (restore) {
    resize()
    restore = false
  }
  if (photo) stage.resize('ultra')
  if (!s) {
    if (photo || page === 'shipyard' || !stage.software) {
      if (page === 'shipyard' && stage.yardSpin && !modal) stage.turnYard(0.065 * dt, 0)
      stage.showcase(elapsed, config.scenario, page === 'shipyard' ? model : null, photo)
      if (!stage.software) {
        graphicsReady = true
        orbit.hidden = true
      }
    }
    sound.update(stage.camera, undefined, [], false, !!modal, dt)
  } else {
    const sim = s.sim,
      paused = s.paused || !!modal || stopped
    const axis = (a: string, b: string) => +keys.has(a) - +keys.has(b)
    if (!modal && !s.helm)
      stage.pan(
        axis('KeyD', 'KeyA'),
        axis('KeyR', 'KeyF'),
        axis('KeyS', 'KeyW'),
        dt * (keys.has('ShiftLeft') ? 4 : 1),
      )
    events.length = 0
    if (!paused) {
      acc = Math.min(1, acc + dt * s.speed)
      const t = performance.now()
      const replay = s.replay
      while (acc >= DT && sim.winner === null && !s.paused) {
        stage.beforeStep(sim)
        s.step(keys, firing && performance.now() >= fireAfter)
        acc -= DT
        stage.fx.add(sim.events, sim.time, sim)
        for (const e of sim.events) events.push(e)
        if (performance.now() - t > 23) break
      }
      if (s.refresh() && sim.winner === null && stage.mode !== 'Director')
        notify('Command transferred  /  ' + s.ship.name)
      if (replay && !s.replay && sim.winner === null) notify('Recording complete  /  Space to continue')
      if (sim.winner !== null) {
        stopped = true
        record()
        debrief()
      }
    }
    const extra = Math.min(acc, DT)
    const subject = stage.battle(sim, s.ship, extra, s.helm, photo)
    sound.update(stage.camera, subject, events, stage.mode === 'Bridge', paused, dt)
    overlay.paint(s, stage, extra, hidden, marker, events)
    if (now >= hudTime && !hidden) {
      refreshHud(s, stage, subject, moving, fps, prefs.perf)
      if (!s.helm && stage.mode !== 'Director' && stage.mode !== 'Bridge') scope.draw(s, stage)
      hudTime = now + 100
    }
  }
  if (trial) measure(now)
  if (photo) {
    photo = false
    restore = true
    const dimensions = canvas.width + ' × ' + canvas.height
    canvas.toBlob((blob) => {
      if (!blob) {
        notify('Capture unavailable')
        return
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'APEX-' + Date.now() + '.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      notify('Capture  /  ' + dimensions)
    })
  }
}
canvas.addEventListener('webglcontextlost', () => {
  reportProblem(
    'Graphics connection lost',
    'The browser lost access to WebGL 2. Check your GPU status in edge://gpu or chrome://gpu. Reload after graphics access is restored.',
  )
})
try {
  stage = new Stage(canvas)
  overlay = new Overlay(el('overlay'), stage.software)
  resize()
  audio()
  menu('operations')
  keyboard()
  pointerEvents()
  window.addEventListener('resize', resize)
  el('loading').remove()
  // Let the browser paint the operational menu before compiling the 3D scene.
  requestAnimationFrame(() => requestAnimationFrame(frame))
} catch (error) {
  if (!stage!)
    reportProblem(
      'WebGL 2 unavailable',
      'APEX requires WebGL 2. In Edge or Chrome, check Settings → System → Graphics acceleration. Restart the browser and look for WebGL2 on edge://gpu or chrome://gpu.',
    )
  else
    reportProblem(
      'Menu could not start',
      'The interface failed to initialise. Check the developer console for the first error.',
    )
  console.error(error)
}
