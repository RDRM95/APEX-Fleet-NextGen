import type { BattleController } from '../app';
import { el } from '../dom';
import { FTL_SPOOL_SECONDS } from '@/simulation/constants';
import type { Hud } from './hud';

// FTL is a movement order for all commanded fleets. Unlike spinal fire it
// never follows the battery scope or selection. Keep the abort action visible
// while any fleet is charging, even if the lead fleet has already jumped.
export function createApproachPanel(ctrl: BattleController) {
  const timer = el('span', { role: 'timer' });
  const status = el('div', { 'data-action': 'ftl-status', role: 'status' });
  const button = el('button', {
    class: 'btn', 'data-action': 'ftl-command',
    onclick: () => {
      const arm = panel.dataset.phase === 'ready';
      ctrl.order({ ftl: arm });
      if (!arm) ctrl.hud.toast('FTL ABORT ORDERED');
    },
  });
  const panel = el('div', { class: 'panel ftl-panel', hidden: true }, [
    el('div', {}, [el('div', { class: 'panel-title' }, ['FTL approach', timer]), status]), button,
  ]);
  const refresh = (notify: Hud['toast']) => {
    const drives = ctrl.playerFleetIds.flatMap(id => {
      const fleet = ctrl.sim.fleets.get(id);
      if (!fleet?.ftl) return [];
      const drive = { name: fleet.spec.name, ...fleet.ftl };
      // Orders are mirrored at once, but the drive updates on the next
      // simulation tick. Let a paused player queue and cancel before resume.
      if (drive.phase === 'ready' && fleet.guarding) {
        drive.phase = 'locked';
        drive.reason = 'Guarding defence line';
      } else if (drive.phase === 'ready' || drive.phase === 'charging') {
        drive.phase = fleet.orders.ftl ? 'charging' : 'ready';
      }
      return [drive];
    });
    panel.hidden = !drives.length;
    if (panel.hidden) return;
    const charging = drives.filter(d => d.phase === 'charging');
    const ready = drives.filter(d => d.phase === 'ready').length;
    const locked = drives.filter(d => d.phase === 'locked');
    const used = drives.length - ready - charging.length - locked.length;
    const phase = charging.length ? 'charging' : ready ? 'ready' : locked.length ? 'locked' : 'used';
    const remaining = charging.reduce<number>((t, d) =>
      d.until === undefined ? t : Math.min(t, Math.max(0, d.until - ctrl.sim.time)), FTL_SPOOL_SECONDS);
    const started = phase === 'charging' && panel.dataset.phase !== phase;
    panel.dataset.phase = phase;
    if (started) notify('FTL APPROACH · ARMED');
    panel.title = drives.map(d => d.name + ' · ' + (d.reason || d.phase) +
      (d.distanceKm !== undefined ? ` · ${d.distanceKm.toFixed(1)} km` : '')).join('\n');
    timer.textContent = charging.length ? `${remaining.toFixed(1)} s` : '';
    panel.style.setProperty('--charge', charging.length ? `${100 * (1 - remaining / FTL_SPOOL_SECONDS)}%` : '0%');
    button.hidden = !ready && !charging.length;
    button.disabled = button.hidden || ctrl.sim.finished;
    button.textContent = charging.length ? 'Abort FTL' : 'Engage FTL';
    button.title = charging.length ? 'Cancel all charging fleets' : 'Order all ready fleets to jump';
    const summary = drives.length === 1 ? {
      charging: drives[0].until === undefined ? 'Armed' : 'Charging',
      ready: `Ready · ${FTL_SPOOL_SECONDS} s charge`,
      used: `Used · ${drives[0].distanceKm?.toFixed(1) ?? '—'} km · Sublight`,
      locked: 'Locked',
    }[phase] : [
      charging.length && `${charging.length} charging`, ready && `${ready} ready`,
      locked.length && `${locked.length} locked`, used && `${used} used`,
    ].filter(Boolean).join(' · ');
    const reasons = phase === 'locked' ? new Set(locked.map(d => d.reason).filter(Boolean)) : [];
    const text = [summary, ...reasons].join(' · ');
    if (status.textContent !== text) status.textContent = text;
  };
  return { panel, refresh };
}
