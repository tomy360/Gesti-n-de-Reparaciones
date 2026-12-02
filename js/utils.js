/** Utilidades compartidas: formato, fechas, CSV y helpers de DOM. */

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => ESCAPES[character])

export const attr = esc

export const num = (value, fallback = 0) => {
  if (value === null || value === undefined || value === '') return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export const numOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

export const money = (value, currency = 'ARS') => {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  const hasDecimals = Math.abs(amount % 1) > 0.004
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency || 'ARS',
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `$ ${amount.toLocaleString('es-AR')}`
  }
}

export const number = (value) =>
  new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(num(value))

const dateFormatter = (options) => new Intl.DateTimeFormat('es-AR', options)

export const fmtDate = (value, fallback = '—') => {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  return dateFormatter({ day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

export const fmtDateShort = (value, fallback = '—') => {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  return dateFormatter({ day: '2-digit', month: 'short' }).format(date)
}

export const fmtDateTime = (value, fallback = '—') => {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  return dateFormatter({
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export const fmtTime = (value, fallback = '—') => {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  return dateFormatter({ hour: '2-digit', minute: '2-digit' }).format(date)
}

export const fmtLongDate = (value = new Date()) => {
  const date = new Date(value)
  return dateFormatter({ weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

export const fmtMonthKey = (key) => {
  const [year, month] = String(key).split('-').map(Number)
  if (!year || !month) return key
  return dateFormatter({ month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, 1),
  )
}

export const startOfDay = (value = new Date()) => {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date
}

export const endOfDay = (value = new Date()) => {
  const date = new Date(value)
  date.setHours(23, 59, 59, 999)
  return date
}

export const daysBetween = (from, to) => {
  const a = startOfDay(from)
  const b = startOfDay(to)
  return Math.round((b - a) / 86400000)
}

export const isOverdue = (value) => {
  if (!value) return false
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  return date < startOfDay(new Date())
}

export const isToday = (value) => {
  if (!value) return false
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  return daysBetween(new Date(), date) === 0
}

export const isTomorrow = (value) => {
  if (!value) return false
  return daysBetween(new Date(), value) === 1
}

export const isThisWeek = (value) => {
  if (!value) return false
  const days = daysBetween(new Date(), value)
  return days >= 0 && days <= 7
}

export const relativeDay = (value) => {
  if (!value) return 'Sin fecha'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Sin fecha'
  const diff = daysBetween(new Date(), date)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  if (diff > 1 && diff <= 7) return `En ${diff} días`
  if (diff < -1 && diff >= -7) return `Hace ${Math.abs(diff)} días`
  return fmtDate(date)
}

export const dueText = (value) => {
  if (!value) return 'Sin fecha'
  return `${relativeDay(value)}${fmtTime(value) !== '—' ? ` · ${fmtTime(value)}` : ''}`
}

export const toDateTimeInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export const toDateInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const fromInput = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export const startOfMonth = (value = new Date()) => {
  const date = new Date(value)
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export const monthKey = (value = new Date()) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export const lastMonths = (count = 6) => {
  const result = []
  const base = new Date()
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(base.getFullYear(), base.getMonth() - index, 1)
    result.push(monthKey(date))
  }
  return result
}

export const initials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export const plural = (count, singular, pluralWord) =>
  `${number(count)} ${Number(count) === 1 ? singular : pluralWord}`

export const sum = (items, selector = (item) => item) =>
  items.reduce((total, item) => total + num(selector(item)), 0)

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export const normalizeSearch = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

export const debounce = (callback, delay = 250) => {
  let timer = null
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => callback(...args), delay)
  }
}

export const waLink = (phone, message = '') => {
  let digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return '#'
  if (!digits.startsWith('54')) {
    if (digits.startsWith('0')) digits = `549${digits.slice(1)}`
    else if (digits.length === 10) digits = `549${digits}`
    else if (digits.length === 12 && digits.startsWith('11') && digits.slice(2, 4) === '15') {
      digits = `549${digits.slice(0, 2)}${digits.slice(4)}`
    }
  }
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${digits}${query}`
}

export const telLink = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`

export const mapsLink = (client) => {
  const parts = [client?.address, client?.neighborhood, client?.province, 'Argentina']
    .map((part) => String(part || '').trim())
    .filter(Boolean)
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`
}

export const downloadFile = (filename, content, type = 'text/plain;charset=utf-8') => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const csvCell = (value) => {
  if (value === null || value === undefined) return ''
  const text = String(value)
  if (/[";\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export const toCSV = (rows, columns) => {
  const header = columns.map((column) => csvCell(column.label)).join(';')
  const body = rows.map((row) =>
    columns.map((column) => csvCell(column.value(row))).join(';'),
  )
  return `\uFEFF${[header, ...body].join('\r\n')}`
}

export const uid = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const toBool = (value) => value === true || value === 'true' || value === 1

export const safeArray = (value) => (Array.isArray(value) ? value : [])

export const monthLabel = (key) => fmtMonthKey(key)
