import { specs, sideOf, profile, availableKind } from './catalog'
import { brand, icon, tool } from './icons'
import { rosterFor } from './sim'
import { yardViews } from './stage'
import { designs } from './codex/catalogue'
import type { Config, Kind, Timeline } from './types'

export const operations = {
  sol: {
    name: 'Sol Defence',
    where: 'Earth orbit',
    number: '01',
    body: 'The Reaper vanguard has reached Earth. Take command of the coalition fleet and break their capital line before it closes on Sol.',
  },
  palaven: {
    name: 'Palaven',
    where: 'Trebia system',
    number: '02',
    body: 'Turian cruisers are massing over Palaven. Close the gaps in their curved line and concentrate fire on the destroyers pressing the centre.',
  },
  veil: {
    name: 'Beyond the Veil',
    where: 'Perseus Veil',
    number: '03',
    body: 'A Collector flotilla has split into two attack groups. Protect the carriers and bring the Geth fleet to bear before the flanks collapse.',
  },
  custom: { name: 'Custom battle', where: 'Earth orbit', number: '04', body: '' },
}
export const roster = Object.keys(specs) as Kind[]
export const fmt = (x: number) => x.toLocaleString('en-US')
export const opts = (names: (string | number)[], selected: string | number, labels?: string[]) =>
  names
    .map((x, i) => `<option value="${x}" ${x === selected ? 'selected' : ''}>${labels?.[i] ?? x}</option>`)
    .join('')
export const timelines = (t: Timeline) =>
  `<select id="timeline" aria-label="Timeline">${opts(['apex', 'standard'], t, ['Prime / APEX', 'Baseline 2186'])}</select>`
export const controls = (muted: boolean) =>
  `${tool('mute', muted ? 'mute' : 'sound', 'Toggle sound')}${tool('full', 'full', 'Fullscreen')}${tool('settings', 'config', 'Settings')}${tool('help', 'help', 'Controls and lore')}`
export type Page = 'operations' | 'builder' | 'shipyard'
export const nav = (page: Page, muted: boolean) =>
  `<header>${brand}<nav>${(['operations', 'builder', 'shipyard'] as const).map((p, i) => `<button data-action="${p}" class="${page === p ? 'active' : ''}">${['Operations', 'Fleet builder', 'Shipyard'][i]}</button>`).join('')}</nav><aside>${controls(muted)}</aside></header>`
export const deployButton = `<button class="gold" data-action="deploy">Deploy fleet ${icon('next')}</button>`
export function operationsMenu(config: Config, replay: boolean) {
  const op = operations[config.scenario]
  const counts = [32, 128, 384, 1024, 2048, 4096, 8192]
  return `<section class="brief">
  <div class="eyebrow"><i></i> Operation ${op.number} &nbsp;/&nbsp; 2186 CE</div>
  <h1>${op.name}</h1>
  <p>${op.body}</p>
  <div class="options">
    <label>Fleet size<select id="count" aria-label="Fleet size">${opts(
      counts,
      config.count,
      counts.map((x) => fmt(x) + ' vessels'),
    )}</select></label>
    <label>Timeline${timelines(config.timeline)}</label>
  </div>
  <div class="actions">${deployButton}${replay ? tool('replay', 'history', 'Replay last engagement') : ''}</div>
 </section>
 <section class="scenarios">
  <div class="caption">Select theatre <span></span></div>
  <div class="tiles">${(['sol', 'palaven', 'veil'] as const)
    .map((k) => {
      const s = operations[k]
      return `<button class="tile ${k} ${k === config.scenario ? 'chosen' : ''}" data-action="theatre-${k}"><b class="planet"></b><div><small>${s.where}</small><strong>${s.name}</strong></div></button>`
    })
    .join('')}</div>
 </section>
 <div class="location"><div class="caption">${icon('diamond')}${op.where}</div><span> ${config.timeline === 'apex' ? 'Successful Refuse' : 'Reaper War'} &nbsp; // &nbsp; ${config.seed}</span></div>`
}
export function yardMenu(k: Kind, config: Config) {
  const spec = profile(k, config.timeline)
  return `<section class="brief yard"><div class="eyebrow"><i></i> ${spec.faction}</div>
 <h1>${spec.name}</h1>
 <small class="yard-design">Codex hull &nbsp; / &nbsp; ${fmt(designs[k].metres)} m</small>
 <p>${spec.description}</p>
 <div class="specs">${[
   ['Sim length', fmt(Math.round(spec.length * 1000)) + ' m'],
   ['Hull', fmt(spec.hull)],
   ['Barrier', fmt(spec.barrier)],
   ['Armour', spec.armor],
   ['Speed', spec.speed + ' km/s'],
   ['Cycle', spec.cooldown.toFixed(2) + ' s'],
 ]
   .map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`)
   .join('')}</div>
 <div class="caption">${availableKind(k, 'standard') !== k ? 'APEX exclusive' : config.timeline === 'standard' ? 'Baseline 2186' : 'Prime / APEX'} &nbsp; // &nbsp; Simulation estimates</div>
 </section>
 <div id="yard-frame"></div>
 <div class="yard-dock">
 <div class="yard-picker">${tool('prev', 'left', 'Previous ship')}<select id="model" aria-label="Ship model">${opts(
   roster,
   k,
   roster.map((r) => specs[r].name),
 )}</select>${tool('next', 'right', 'Next ship')}</div>
 <div class="yard-tools" role="group" aria-label="Inspect ship">
 <div class="yard-views">${yardViews.map((v, i) => `<button data-action="yard-${v}" title="${v} view · ${i + 1}" aria-pressed="false">${v}</button>`).join('')}</div>
 <div><button data-action="yard-spin" title="Toggle rotation · Space" aria-label="Spin" aria-pressed="true">${icon('pause')} Spin</button></div>
 <div><button data-action="yard-minus" aria-label="Zoom out">−</button><output id="yard-zoom">100%</output><button data-action="yard-plus" aria-label="Zoom in">+</button></div>
 <div><button data-action="yard-reset" title="Restore opening view">Reset</button></div>
 </div>
 </div>
 <div class="yard-hint"><small>Drag to rotate &nbsp; / &nbsp; Scroll to zoom</small>${tool('yard-photo', 'photo', 'Save a centred 2160p still · P')}<button data-action="yard-expand">${icon('full')} Expand</button></div>`
}
export type Roster = ReturnType<typeof rosterFor>
export function builderMenu(config: Config, list: Roster) {
  return `<div class="builder"><div class="row"><h2>Fleet builder</h2>
 <label>Simulation seed<input id="seed" type="number" min="1" max="2147483647" value="${config.seed}"></label>
 <label>Timeline${timelines(config.timeline)}</label></div>
 <div class="fleets">${[0, 1]
   .map(
     (side) =>
       `<div class="fleet-list"><div class="row"><h3>${side ? 'Reaper armada' : 'Coalition'}</h3><b id="total${side}"></b></div>${roster
         .filter((k) => sideOf(k) === side)
         .map((k) => {
           const spec = specs[k],
             locked = availableKind(k, config.timeline) !== k
           return `<label class="row ${locked ? 'locked' : ''}"><span>${spec.name}</span><small>${locked ? 'APEX only' : spec.faction}</small><input type="number" data-kind="${k}" min="0" max="8191" step="1" value="${locked ? 0 : (list[k] ?? 0)}" ${locked ? 'disabled' : ''}></label>`
         })
         .join(
           '',
         )}${side ? `<p>Choose up to 8,192 ships in total. Include strike craft for carrier launches. Eliminate the opposing fleet or force it to withdraw.</p><div class="row"><button data-action="reset">Use preset</button><button data-action="clear">Clear all</button></div>` : ''}</div>`,
   )
   .join('')}</div><div class="row"><div id="total"></div>${deployButton}</div></div>`
}
