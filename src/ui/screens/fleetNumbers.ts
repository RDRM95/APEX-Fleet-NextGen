import type { ShipClassDef } from '@/data/types';
import { isUniqueHull } from '@/simulation/uniqueHulls';
import { el } from '../dom';
import { portrait } from '../portraits';
import './fleetNumbers.css';

type Counts = Record<string, number>;
const total = (counts: Counts) => Object.values(counts).reduce((sum, n) => sum + n, 0);
const format = (n: number) => n.toLocaleString('en-US');

/** Allocate an exact headcount across the classes already deployed. Reserve
 * unique hulls first. Keep one of each active class when the total permits it,
 * then assign fractional seats by largest remainder with stable ties. */
export function resizeFleet(counts: Counts, target: number): Counts | undefined {
  if (!Number.isSafeInteger(target) || target < 1) return;
  const next = { ...counts };
  let remaining = target;
  const rows = [];
  for (const [id, n] of Object.entries(counts)) {
    if (!Number.isSafeInteger(n) || n < 0) return;
    if (!n) continue;
    if (isUniqueHull(id)) {
      next[id] = 1;
      remaining--;
    } else rows.push({ id, n, remainder: 0 });
  }
  if (remaining < 0 || (!rows.length && remaining > 0)) return;
  let weight = rows.reduce((sum, row) => sum + row.n, 0);
  if (!Number.isSafeInteger(weight)) return;
  if (remaining < rows.length) {
    // At tiny sizes retain as many classes as possible, largest groups first.
    rows.sort((a, b) => b.n - a.n);
    rows.forEach((row, i) => { next[row.id] = i < remaining ? 1 : 0; });
    return next;
  }
  rows.sort((a, b) => a.n - b.n);
  while (rows.length && rows[0].n * remaining < weight) {
    const row = rows.shift()!;
    next[row.id] = 1;
    remaining--;
    weight -= row.n;
  }
  let assigned = 0;
  for (const row of rows) {
    const quota = row.n * remaining / weight;
    next[row.id] = Math.floor(quota);
    assigned += next[row.id];
    row.remainder = quota - next[row.id];
  }
  rows.sort((a, b) => b.remainder - a.remainder);
  for (const row of rows) if (assigned < remaining) { next[row.id]++; assigned++; }
  return assigned === remaining ? next : undefined;
}

/** Accept a grouped count pasted from a battle report without changing the
 * semantics of the number inputs or allowing exponential notation. */
export function parseFleetCount(raw: string) {
  const text = raw.trim();
  if (!/^(?:\d+|\d{1,3}(?:[, \u00a0\u202f]\d{3})+)$/.test(text)) return;
  const value = Number(text.replace(/\D/g, ''));
  return Number.isSafeInteger(value) ? value : undefined;
}

interface Options {
  key: string;
  classes: ShipClassDef[];
  read: () => Counts;
  write: (counts: Counts) => void;
  reserved: (id: string) => string | undefined;
  description: (cls: ShipClassDef) => string;
}

/** Each roster owns its history, filters and keyboard focus. The parent
 * refreshes prices and unique reservations without remounting these inputs. */
export function fleetNumbers({ key, classes, read, write, reserved, description }: Options) {
  const undoStack: Counts[] = [];
  const message = el('small', { role: 'status', class: 'number-notice' });
  let shown: number | undefined;
  const target = el('input', {
    type: 'text', inputMode: 'numeric', 'data-size-target': key, 'aria-label': 'Target fleet size',
    title: 'Enter the total number of ships for this fleet. Unique ships stay assigned.',
    onfocus: () => target.select(),
    oninput: () => {
      message.textContent = '';
      target.classList.toggle('pending', parseFleetCount(target.value) !== shown);
    },
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === 'Enter') { e.preventDefault(); resize(); }
      if (e.key === 'Escape') { showTotal(); message.textContent = ''; }
    },
  });
  function showTotal() {
    shown = total(read());
    target.value = format(shown);
    target.classList.remove('pending');
  }
  function commit(next: Counts, remember = true) {
    const previous = read();
    if (!Object.keys(next).some(id => (previous[id] ?? 0) !== next[id])) { refresh(); return; }
    if (remember) {
      undoStack.push({ ...previous });
      if (undoStack.length > 24) undoStack.shift();
    }
    message.textContent = '';
    write(next);
  }
  function resize() {
    const desired = parseFleetCount(target.value);
    const next = desired && resizeFleet(read(), desired);
    if (!next) {
      message.textContent = !desired ? 'Enter a positive whole number. Use Clear to remove every ship.'
        : 'Keep assigned unique ships and add a regular class to scale the fleet.';
      target.select();
      return;
    }
    const dropped = Object.entries(read()).filter(([id, n]) => n && !next[id]).length;
    commit(next);
    showTotal();
    if (dropped) message.textContent = `${dropped} ${dropped === 1 ? 'class' : 'classes'} reduced to zero. Undo to restore.`;
  }
  const apply = el('button', {
    class: 'btn', 'data-size-apply': key, onclick: resize,
    title: 'Resize the current mix in proportion. Each unique ship keeps one slot.',
  }, 'Resize');
  const clear = el('button', {
    class: 'btn', 'data-size-clear': key, title: 'Clear this fleet only',
    onclick: () => { onlyActive = false; search.value = ''; commit(Object.fromEntries(Object.keys(read()).map(id => [id, 0]))); },
  }, 'Clear');
  const undo = el('button', {
    class: 'btn', 'data-size-undo': key, title: 'Undo the last count edit in this fleet',
    onclick: () => {
      const previous = undoStack.at(-1);
      if (!previous) return;
      const blocked = Object.keys(previous).find(id => previous[id] && reserved(id));
      if (blocked) { message.textContent = 'Release the unique ship in ' + reserved(blocked) + ' first.'; return; }
      undoStack.pop();
      // Retain keys that were absent before the first edit, including fighter slots.
      commit(Object.fromEntries(Object.keys(read()).map(id => [id, previous[id] ?? 0])), false);
    },
  }, 'Undo');
  let onlyActive = false;
  const search = el('input', {
    type: 'search', 'aria-label': 'Filter ship classes', placeholder: 'Class or role',
    oninput: () => filter(),
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === 'Enter') rows.find(item => !item.row.hidden && !item.field.disabled)?.field.focus();
    },
  });
  const active = el('button', {
    class: 'btn', 'data-size-active': key, 'aria-pressed': 'false',
    title: 'Show only classes in this fleet', onclick: () => { onlyActive = !onlyActive; filter(); },
  }, 'In fleet');
  const step = el('select', {
    'aria-label': 'Ships per step', 'data-size-step': key,
    title: 'Ships per click. Shift multiplies by ten. Use Page Up or Page Down in a count field.',
    onchange: () => refresh(),
  }, [1, 10, 100, 1000].map(n => el('option', { value: n }, '±' + format(n))));
  const empty = el('small', { class: 'number-empty' }, 'No matching classes. Clear the search or switch off In fleet.');
  const rows = classes.map(c => {
    const unique = isUniqueHull(c.id);
    const note = el('small', { class: 'unique-note' });
    const label = el('div', { class: 'number-id' }, [
      portrait(c.id), el('div', {}, [el('strong', {}, c.name), unique ? note : null, el('small', {}, description(c))]),
    ]);
    const amount = () => read()[c.id] ?? 0;
    const max = unique ? 1 : Number.MAX_SAFE_INTEGER;
    const change = (value: number, remember = true) => {
      if (reserved(c.id)) return;
      const n = Math.min(max, Math.max(0, Math.floor(value)));
      if (n !== amount()) commit({ ...read(), [c.id]: n }, remember);
    };
    const increment = (direction: number, shift: boolean) => {
      const quantity = unique ? 1 : Number(step.value) * (shift ? 10 : 1);
      change(amount() + direction * quantity);
      field.value = String(amount());
    };
    let typing = false;
    const field = el('input', {
      type: 'number', inputMode: 'numeric', min: 0, max: unique ? 1 : undefined,
      'data-count': key + ':' + c.id, 'aria-label': c.name + ' count',
      title: unique ? 'One per battle' : 'Page Up or Page Down adjusts by the selected step. Hold Shift for ten steps.',
      onfocus: () => { field.select(); typing = false; },
      oninput: () => {
        if (field.validity.badInput) return;
        const next = field.value === '' ? 0 : parseFleetCount(field.value);
        if (next === undefined) {
          field.value = String(amount());
          message.textContent = 'Enter a whole number of ships.';
          return;
        }
        const previous = amount();
        change(next, !typing);
        if (amount() !== previous) typing = true;
      },
      onblur: () => { typing = false; field.value = String(amount()); filter(); },
      onkeydown: (e: KeyboardEvent) => {
        if (['e', 'E', '-', '+', '.', ','].includes(e.key) && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
        } else if (e.key === 'PageUp' || e.key === 'PageDown') {
          e.preventDefault();
          increment(e.key === 'PageUp' ? 1 : -1, e.shiftKey);
        } else if (e.key === 'Enter') { e.preventDefault(); field.blur(); }
      },
      onpaste: (e: ClipboardEvent) => {
        const value = parseFleetCount(e.clipboardData?.getData('text') ?? '');
        e.preventDefault();
        if (value === undefined) {
          message.textContent = 'Paste a whole number such as 2,048.';
          return;
        }
        change(value);
        field.value = String(amount());
      },
    });
    const adjust = (sign: number) => el('button', {
      type: 'button', 'data-adjust': sign, onclick: (e: MouseEvent) => increment(sign, e.shiftKey),
    }, sign < 0 ? '−' : '+');
    const less = adjust(-1), more = adjust(1);
    const row = el('li', {}, [label, el('div', { class: 'number-step' }, [less, field, more])]);
    const update = () => {
      const owner = reserved(c.id);
      const n = amount();
      if (document.activeElement !== field) field.value = String(n);
      field.disabled = !!owner;
      less.disabled = !!owner || n === 0;
      more.disabled = !!owner || n === max;
      const by = unique ? 1 : Number(step.value);
      less.setAttribute('aria-label', 'Remove ' + format(Math.min(n, by)) + ' · ' + c.name);
      more.setAttribute('aria-label', 'Add ' + format(by) + ' · ' + c.name);
      row.classList.toggle('in-fleet', n > 0);
      if (unique) note.textContent = owner ? 'Clear in ' + owner + ' to transfer' : 'Unique · One per battle';
    };
    return { row, field, update, amount, text: (c.name + ' ' + c.role).toLowerCase() };
  });
  function filter() {
    const query = search.value.trim().toLowerCase();
    active.setAttribute('aria-pressed', String(onlyActive));
    let visible = 0;
    for (const item of rows) {
      item.row.hidden = !item.text.includes(query) || (onlyActive && !item.amount() && document.activeElement !== item.field);
      if (!item.row.hidden) visible++;
    }
    empty.hidden = !!visible;
  }
  function refresh() {
    const n = total(read());
    // A different fleet or a seed edit should not erase a pending target.
    if (n !== shown) showTotal();
    clear.disabled = !n;
    undo.disabled = !undoStack.length;
    for (const item of rows) item.update();
    filter();
  }
  refresh();
  return {
    node: el('div', {
      class: 'fleet-numbers', 'data-numbers': key, role: 'group',
      'aria-label': key === 'reinforcements' ? 'Reinforcement counts' : 'Ship counts for fleet ' + key.replace('side', ''),
    }, [
      el('div', { class: 'number-tools' }, [
        el('div', { class: 'number-resize' }, [el('label', {}, ['Ships', target]), apply, clear, undo]),
        el('div', { class: 'number-filter' }, [search, active, step]), message, empty,
      ]),
      el('ul', {}, rows.map(r => r.row)),
    ]),
    refresh,
  };
}
