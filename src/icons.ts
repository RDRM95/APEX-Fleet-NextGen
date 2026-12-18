const paths = {
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9 9a3 3 0 1 1 4.8 2.4q-1.8 1-1.8 2.6M12 17v-.1',
  gear: 'M10 2h4l.7 2.5 2.1.9 2.3-1.1 2.4 3-1.4 2.1.6 2.1 2 1.3-1.2 3.8-2.6.1-1.5 1.6-.1 2.5-3.8 1.1-1.4-2h-2.2L8 21.3l-3.3-2.2.8-2.6-.9-1.8-2.6-.8v-4l2.6-.8.9-1.8-.8-2.6L8 3l1 .6ZM16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M16 15l6-6',
  full: 'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',
  next: 'M6 5l7 7-7 7M13 5l7 7-7 7',
  down: 'M6 9l6 6 6-6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  ship: 'M12 2l8 19-8-5-8 5zM12 9v7',
  line: 'M2 18l5-12 5 12-5-3zM12 18l5-12 5 12-5-3z',
  screen: 'M3 16l9-12 9 12-9-4zM6 20l6-3 6 3',
  carrier: 'M3 4h5v14l-5 3zM16 4h5v17l-5-3zM12 7v10',
  wing: 'M2 7l10 5 10-5-10 12zM10 8l2-4 2 4',
  move: 'M4 10L21 3l-7 18-2-9z',
  engage: 'M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M12 12h.1',
  hold: 'M4 5h16v14H4zM10 9v6m4-6v6',
  regroup: 'M3 9V3h6M3 3l6 6M21 9V3h-6M21 3l-6 6M3 15v6h6M3 21l6-6M21 15v6h-6M21 21l-6-6',
  more: 'M4 12h1m6 0h1m6 0h1',
  close: 'M5 5l14 14M5 19L19 5',
  play: 'M6 4l14 8-14 8z',
  pause: 'M7 5h2v14H7zM15 5h2v14h-2z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  target: 'M12 3l9 9-9 9-9-9zM12 9v6M9 12h6',
  history: 'M3 10a9 9 0 1 1 1 7M3 3v7h7M12 7v5l4 3',
  helm: 'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M3 10l9 4 9-4M12 14v7',
  config: 'M4 7h8m4 0h4M4 17h4m4 0h8M12 4h4v6h-4zM8 14h4v6H8z',
  video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  photo: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  diamond: 'M12 3l10 9-10 9L2 12zM12 9l3 3-3 3-3-3z',
}
export type Icon = keyof typeof paths
export const icon = (key: Icon) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
export const brand = `<span class="brand"><svg aria-label="Apex" viewBox="0 0 172 42" fill="currentColor"><path fill="#ffbe65" d="M20 1L40 39 20 27 0 39ZM20 31l7 9H13z"/><path fill-rule="evenodd" d="M49 32L63 10h7l14 22h-8l-9.5-16L60 27h9l3 5zm37 0V10h22l4 4v9l-4 4H93v5zm7-17v7h12v-7zm23-5h24l-3 5h-21zm0 9h21v4h-14v4h17v5h-24zm25-9h9l6 7 6-7h9l-11 11 11 11h-9l-6-7-6 7h-9l11-11z"/></svg><span>FLEET</span></span>`
export const tool = (action: string, name: Icon, label: string) =>
  `<button class="tool" data-action="${action}" title="${label}" aria-label="${label}">${icon(name)}</button>`
