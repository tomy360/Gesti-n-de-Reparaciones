/**
 * Íconos SVG inline (sin dependencias).
 * Cada entrada contiene el markup interno de un viewBox 24×24.
 */
const ICONS = {
  grid: {
    paths:
      '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  },
  wrench: {
    paths:
      '<path d="M14.6 6.4a4.2 4.2 0 0 0-5.5 5.5L3 18v3h3l6.1-6.1a4.2 4.2 0 0 0 5.5-5.5l-2.6 2.6-2.9-2.9 2.5-2.7Z"/>',
  },
  users: {
    paths:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  },
  washer: {
    paths:
      '<rect x="3" y="2" width="18" height="20" rx="3"/><circle cx="12" cy="13" r="5"/><path d="M7.5 6h.01M11 6h.01"/>',
  },
  fridge: {
    paths:
      '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M4 10h16"/><path d="M8 6v2M8 13v3"/>',
  },
  air: {
    paths:
      '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7"/><path d="M9 3.5 12 6l3-2.5M9 20.5 12 18l3 2.5"/>',
  },
  box: {
    paths:
      '<path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  },
  package: {
    paths:
      '<path d="m7.5 4.3 9 5.1"/><path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  },
  calendar: {
    paths:
      '<rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  },
  'calendar-plus': {
    paths:
      '<rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/>',
  },
  chart: {
    paths: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V7M17 16v-7"/>',
  },
  settings: {
    paths:
      '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  },
  plus: { paths: '<path d="M12 5v14M5 12h14"/>' },
  search: {
    paths: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-3.7-3.7"/>',
  },
  close: { paths: '<path d="M18 6 6 18M6 6l12 12"/>' },
  logout: {
    paths:
      '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  },
  phone: {
    paths:
      '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  },
  print: {
    paths:
      '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  },
  edit: {
    paths:
      '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  },
  trash: {
    paths:
      '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  },
  'chevron-right': { paths: '<path d="m9 18 6-6-6-6"/>' },
  'chevron-down': { paths: '<path d="m6 9 6 6 6-6"/>' },
  'chevron-left': { paths: '<path d="m15 18-6-6 6-6"/>' },
  'arrow-left': { paths: '<path d="M19 12H5M12 19l-7-7 7-7"/>' },
  check: { paths: '<path d="m20 6-11 11-5-5"/>' },
  'check-circle': {
    paths: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  },
  clock: { paths: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  alert: {
    paths:
      '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  },
  info: {
    paths: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  },
  user: {
    paths: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>',
  },
  lock: {
    paths:
      '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  },
  money: {
    paths:
      '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10h.01M18 14h.01"/>',
  },
  download: {
    paths: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  },
  refresh: {
    paths: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
  },
  menu: { paths: '<path d="M4 7h16M4 12h16M4 17h16"/>' },
  more: {
    paths:
      '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  },
  eye: {
    paths:
      '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  },
  'eye-off': {
    paths:
      '<path d="m3 3 18 18"/><path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a17.6 17.6 0 0 1-3.2 3.9"/><path d="M6.3 6.4A17 17 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4.2-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  },
  copy: {
    paths:
      '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  },
  mail: {
    paths:
      '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/>',
  },
  'map-pin': {
    paths:
      '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  },
  briefcase: {
    paths:
      '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  },
  shield: {
    paths: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  },
  database: {
    paths:
      '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  },
  clipboard: {
    paths:
      '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M9 11h6M9 15h4"/>',
  },
  filter: { paths: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>' },
  external: { paths: '<path d="M7 17 17 7M8 7h9v9"/>' },
  sparkles: {
    paths:
      '<path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8Z"/><path d="m5 16 .8 1.9L7.7 18.7 5.8 19.5 5 21.4l-.8-1.9-1.9-.8 1.9-.8Z"/>',
  },
  'wifi-off': {
    paths:
      '<path d="m3 3 18 18"/><path d="M8.5 8.5A6 6 0 0 1 12 8c2 0 4 .8 5.5 2M5 10.5A10 10 0 0 1 7 9M2 7a15 15 0 0 1 4-2.5M12 18h.01"/>',
  },
  whatsapp: {
    fill: true,
    paths:
      '<path d="M17.5 14.4c-.3-.2-1.8-.9-2-.9-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.9 9.9 0 0 1-1.5-5.2c0-5.4 4.4-9.8 9.9-9.8 2.6 0 5.1 1 7 2.9a9.8 9.8 0 0 1 2.9 7c0 5.4-4.4 9.8-9.9 9.8M12 0C5.4 0 .2 5.3.2 11.9c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.5c6.6 0 11.9-5.3 11.9-11.9S18.6 0 12 0"/>',
  },
}

export function icon(name, size = 20, className = '') {
  const definition = ICONS[name] || ICONS.box
  const fill = definition.fill ? 'currentColor' : 'none'
  const stroke = definition.fill ? 'none' : 'currentColor'
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${definition.paths}</svg>`
}

export function equipmentIcon(type, size = 20) {
  const map = {
    washing_machine: 'washer',
    refrigerator: 'fridge',
    air_conditioner: 'air',
    other: 'box',
  }
  return icon(map[type] || 'box', size)
}
