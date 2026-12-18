import { facingTarget } from './sim/combat'
import { icon, tool, type Icon } from './icons'
import { fmt, operations, opts } from './menu'
import { speeds, type Session } from './session'
import { views, type Stage } from './stage'
import type { Ship } from './types'

export const wings = ['Capitals', 'Cruisers', 'Screen', 'Carriers', 'Strike craft']
const emblems: Icon[] = ['ship', 'line', 'screen', 'carrier', 'wing']
export const timecode = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((i) => String(i).padStart(2, '0')).join(':')
const el = (id: string) => document.getElementById(id)!
const text = (id: string, v: string) => {
  const e = el(id)
  if (e.textContent !== v) e.textContent = v
}
const orderButton = (id: Icon, label: string) => `<button data-action="${id}">${icon(id)}${label}</button>`
export function battleHud(s: Session) {
  return `<section class="status panel">
    ${tool('menu', 'menu', 'Battle menu • Esc')}<strong>${operations[s.sim.config.scenario].name}</strong>
    <div class="forces">${['Coalition', 'Reapers'].map((x, i) => `<div class="force"><div class="row"><small>${x}</small><b id="n${i}"></b></div><div class="meter"><i id="f${i}"></i></div></div>`).join('')}</div>
    <span id="clock"></span><button id="pause" class="tool" data-action="pause" title="Pause or resume • Space"></button>
    <select id="speed" aria-label="Simulation speed">${opts(
      speeds,
      1,
      speeds.map((x) => x + '×'),
    )}</select>
    ${tool('hud', 'photo', 'Hide HUD • H')}${tool('settings', 'config', 'Settings')}${tool('help', 'help', 'Controls • ?')}
  </section>
  <div class="views panel">${views.map((v, i) => `<button data-action="view-${i}" title="${v} • ${i + 1}">${v}</button>`).join('')}</div>
  <div class="panel groups">
    <div class="row"><small>Coalition</small><button data-action="all" title="Select fleet • Tab">All</button></div>
    ${wings.map((name, i) => `<button data-action="wing-${i}">${icon(emblems[i])}${name}<b id="g${i}"></b></button>`).join('')}
    <button data-action="manifest">Ship roster ${icon('right')}</button>
  </div>
  <section class="panel vessel">
    <div class="row"><small id="faction"></small><span>${tool('cycle-back', 'left', 'Previous vessel')}${tool('cycle', 'right', 'Next vessel')}</span></div>
    <h3 id="ship"></h3>
    ${['Barrier', 'Armour', 'Hull', 'Heat'].map((x, i) => `<div class="gauge"><span>${x}</span><div class="meter"><i id="m${i}"></i></div><b id="v${i}"></b></div>`).join('')}
    <div id="systems"></div><div class="row"><small id="speedread"></small><small id="kills"></small></div>
  </section>
  <div class="orders">
    <div id="message"></div>
    <div id="advanced" class="panel" hidden>
      <label>Formation <select id="formation">${opts(['', 'wedge', 'line', 'sphere', 'column'], '', ['Apply…', 'Wedge', 'Line', 'Sphere', 'Column'])}</select></label>
      <label>Power <select id="power">${opts(['balanced', 'drive', 'barrier', 'attack'], 'balanced', ['Balanced', 'Drive', 'Barrier', 'Attack'])}</select></label>
      <button data-action="cease" id="cease"></button>
      <button data-action="recall">Recall strike craft</button>
      <button data-action="launch">Release strike craft</button>
      <button data-action="withdraw">Withdraw</button>
    </div>
    <div class="panel command">
      ${orderButton('engage', 'Engage')}${orderButton('move', 'Move')}${orderButton('hold', 'Hold')}${orderButton('regroup', 'Regroup')}${orderButton('more', 'Orders')}
    </div>
  </div>
  <canvas id="scope" aria-label="Horizontal radar" title="Select a blip or right-click to order"></canvas>
  <div class="panel target"><small>Tracking</small><strong id="track"></strong><div id="trackdata"></div>
  <button id="look" data-action="look">Follow target ${icon('next')}</button></div>
  <div class="pilot panel"><button data-action="helm" id="helm">${icon('helm')}<span>Take helm</span> <kbd>C</kbd></button></div>
  <div id="telemetry"></div>`
}
export function refreshHud(
  s: Session,
  stage: Stage,
  subject: Ship,
  moving: boolean,
  fps: number,
  perf: boolean,
) {
  const { sim, ship } = s
  const mode = stage.mode
  const ui = el('ui')
  ui.className = 'battle ' + mode + (s.helm ? ' piloting' : '')
  text('clock', timecode(sim.time))
  const pause = el('pause')
  if (pause.dataset.state !== String(s.paused)) {
    pause.dataset.state = String(s.paused)
    pause.innerHTML = icon(s.paused ? 'play' : 'pause')
    pause.setAttribute('aria-label', s.paused ? 'Resume' : 'Pause')
  }
  ;(el('speed') as HTMLSelectElement).value = String(s.speed)
  for (const i of [0, 1]) {
    text('n' + i, fmt(sim.alive[i]))
    el('f' + i).style.width = (sim.alive[i] / s.initial[i]) * 100 + '%'
  }
  const counts = [0, 0, 0, 0, 0]
  for (const u of sim.ships) if (u.alive && !u.side) counts[u.wing]++
  counts.forEach((n, i) => {
    text('g' + i, fmt(n))
    const b = el('g' + i).parentElement as HTMLButtonElement
    b.disabled = !n
    b.classList.toggle('active', !!n && ship.side === 0 && ship.wing === i && s.selection.size === n)
  })
  document
    .querySelectorAll('.views button')
    .forEach((b) => b.classList.toggle('active', b.textContent === mode))
  const u = mode === 'Director' ? subject : ship
  text('faction', u.spec.faction)
  text('ship', u.name)
  ;[u.barrier / u.spec.barrier, u.armor / u.spec.armor, u.hull / u.spec.hull, u.heat].forEach((x, i) => {
    const pc = Math.round(Math.max(0, x) * 100) + '%'
    text('v' + i, pc)
    el('m' + i).style.width = pc
  })
  const velocity = Math.hypot(u.vx, u.vy, u.vz).toFixed(2) + ' km/s'
  text('speedread', velocity)
  text('kills', u.kills + ' kills')
  const status = []
  if (ship.jamUntil > sim.tick) status.push('Jammed')
  if (ship.engine < 1) status.push('Drive hit')
  if (ship.projector < 1) status.push('Barrier hit')
  if (ship.kind === 'fighter')
    status.push(
      ship.recalling
        ? 'Recalled'
        : ship.ammo === 0 && ship.parent >= 0
          ? 'Returning to bay'
          : ship.ammo + ' charges',
    )
  if (ship.kind === 'dreadnought' && sim.config.timeline === 'apex') status.push(ship.ammo + ' HADES')
  text('systems', status.join(' · '))
  const t = sim.ships[s.helm && s.lock >= 0 ? s.lock : u.target]
  text('track', t?.alive ? t.name : 'Scanning')
  const distance = t ? Math.hypot(t.x - u.x, t.y - u.y, t.z - u.z) : 0
  const ready =
    ship.jamUntil > sim.tick
      ? 'Jammed'
      : !s.helm && ship.holdFire
        ? 'Held'
        : u.cooldown > 0.05
          ? u.cooldown.toFixed(1) + ' s'
          : u.heat > 0.91
            ? 'Cooling'
            : distance > u.spec.range
              ? 'Out of range'
              : t && !facingTarget(u, t, distance)
                ? 'Off axis'
                : 'Ready'
  text('trackdata', t?.alive ? distance.toFixed(1) + ' km  /  ' + ready : 'No active contact')
  ;(el('look') as HTMLButtonElement).disabled = !t?.alive
  el('track').style.color = t?.side ? 'var(--red)' : 'var(--blue)'
  const pilot = el('helm') as HTMLButtonElement
  pilot.querySelector('span')!.textContent = s.helm ? 'Release helm' : 'Take helm'
  pilot.disabled = s.replay
  text('cease', ship.holdFire ? 'Resume fire' : 'Hold fire')
  ;(el('power') as HTMLSelectElement).value = ship.power
  document.querySelectorAll<HTMLButtonElement>('.command button').forEach((b) => {
    b.disabled = s.replay
    b.classList.toggle('active', b.dataset.action === ship.order)
  })
  const prefix = (s.paused ? 'PAUSED  /  ' : '') + (s.replay ? 'REPLAY  /  ' : '')
  const hint = moving
    ? 'Pick destination  ·  Scroll for altitude'
    : s.helm
      ? 'HELM  ' +
        Math.round(100 * s.throttle) +
        '%  /  ' +
        velocity +
        '  /  ' +
        (t?.alive ? t.name + '  ·  ' + ready : 'Searching')
      : mode === 'Bridge' || mode === 'Director'
        ? u.name + '  /  ' + velocity
        : fmt(s.selection.size) +
          ' selected  /  ' +
          ship.order +
          '  /  ' +
          ship.power +
          (ship.holdFire ? '  /  FIRE HELD' : '')
  text('message', prefix + hint)
  const r = stage.renderer
  text(
    'telemetry',
    perf && stage.mode === 'Plot'
      ? Math.round(fps) + ' FPS   •   Canvas 2D   •   ' + fmt(sim.alive[0] + sim.alive[1]) + ' contacts'
      : perf
        ? `${Math.round(fps)} FPS   ${r.domElement.width} × ${r.domElement.height}   ${r.info.render.calls} draws   ${fmt(r.info.render.triangles)} tris   ${fmt(stage.fleet.visible)} visible`
        : '',
  )
}
