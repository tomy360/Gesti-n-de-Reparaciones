import { STATUS, PRIORITY, PAYMENT_LABEL } from './constants.js'
import { icon } from './icons.js'
import {
  attr,
  esc,
  initials,
  money,
  num,
  sum,
  uid,
} from './utils.js'

/* -------------------------------------------------------------------------- */
/* Toasts                                                                      */
/* -------------------------------------------------------------------------- */

export function toast(message, tone = 'success') {
  const root = document.getElementById('toast-root')
  if (!root) return

  while (root.children.length >= 3) root.firstElementChild?.remove()

  const element = document.createElement('div')
  element.className = `toast toast-${tone}`
  element.setAttribute('role', 'status')
  const iconName = tone === 'error' ? 'alert' : tone === 'info' ? 'info' : 'check-circle'
  element.innerHTML = `<span class="toast-icon">${icon(iconName, 18)}</span><span>${esc(message)}</span>`
  root.appendChild(element)
  requestAnimationFrame(() => element.classList.add('is-visible'))

  setTimeout(() => {
    element.classList.remove('is-visible')
    setTimeout(() => element.remove(), 220)
  }, 4200)
}

/* -------------------------------------------------------------------------- */
/* Modales                                                                     */
/* -------------------------------------------------------------------------- */

const modalStack = []
let bodyScrollLocked = false

const lockBody = () => {
  if (bodyScrollLocked) return
  document.body.classList.add('has-modal')
  bodyScrollLocked = true
}

const unlockBody = () => {
  if (!bodyScrollLocked || modalStack.length) return
  document.body.classList.remove('has-modal')
  bodyScrollLocked = false
}

export function openModal({
  title,
  subtitle = '',
  eyebrow = '',
  body = '',
  submitLabel = 'Guardar',
  cancelLabel = 'Cancelar',
  onSubmit = null,
  onClose = null,
  size = 'md',
  danger = false,
  hideFooter = false,
  hideSubmit = false,
  onMount = null,
} = {}) {
  const root = document.getElementById('modal-root')
  if (!root) throw new Error('No se encontró el contenedor de modales.')

  const id = uid()
  const previousFocus = document.activeElement
  const overlay = document.createElement('div')
  overlay.className = 'modal-layer'
  overlay.dataset.modalId = id

  const tag = onSubmit ? 'form' : 'div'
  const footer = hideFooter
    ? ''
    : `<footer class="modal-foot">
        <button type="button" class="btn btn-ghost" data-close>${esc(cancelLabel)}</button>
        ${
          hideSubmit
            ? ''
            : `<button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-dark'}">${esc(submitLabel)}</button>`
        }
      </footer>`

  overlay.innerHTML = `
    <${tag} class="modal-card modal-${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title-${id}">
      <header class="modal-head">
        <div class="modal-heading">
          ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
          <h2 id="modal-title-${id}">${esc(title)}</h2>
          ${subtitle ? `<p class="modal-subtitle">${esc(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn modal-close" data-close aria-label="Cerrar">
          ${icon('close', 20)}
        </button>
      </header>
      <div class="modal-body">
        ${body}
        <div class="form-error" data-form-error hidden></div>
      </div>
      ${footer}
    </${tag}>`

  root.appendChild(overlay)
  lockBody()
  requestAnimationFrame(() => overlay.classList.add('is-open'))

  const card = overlay.querySelector('.modal-card')
  const form = onSubmit ? overlay.querySelector('form') : null
  const errorBox = overlay.querySelector('[data-form-error]')
  const submitButton = overlay.querySelector('.modal-foot button[type="submit"]')
  let closed = false

  const close = () => {
    if (closed) return
    closed = true
    overlay.classList.remove('is-open')
    document.removeEventListener('keydown', onKey, true)
    const index = modalStack.findIndex((entry) => entry.overlay === overlay)
    if (index >= 0) modalStack.splice(index, 1)
    setTimeout(() => overlay.remove(), 180)
    unlockBody()
    if (previousFocus && typeof previousFocus.focus === 'function') {
      setTimeout(() => previousFocus.focus(), 60)
    }
    if (typeof onClose === 'function') onClose()
  }

  const onKey = (event) => {
    if (modalStack[modalStack.length - 1]?.overlay !== overlay) return

    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    if (event.key !== 'Tab' || !card) return
    const focusable = card.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  modalStack.push({ overlay, close })
  document.addEventListener('keydown', onKey, true)

  overlay.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]') || event.target === overlay) close()
  })

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!form.reportValidity()) return

      if (submitButton) {
        submitButton.disabled = true
        submitButton.classList.add('is-loading')
      }
      if (errorBox) {
        errorBox.hidden = true
        errorBox.textContent = ''
      }

      try {
        const result = await onSubmit(form, close)
        if (result !== false) close()
      } catch (error) {
        if (errorBox) {
          errorBox.textContent =
            error instanceof Error ? error.message : 'No se pudo guardar. Intentá de nuevo.'
          errorBox.hidden = false
          errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      } finally {
        if (submitButton) {
          submitButton.disabled = false
          submitButton.classList.remove('is-loading')
        }
      }
    })
  }

  setTimeout(() => {
    const target = card?.querySelector(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
    )
    if (target) target.focus()
    else card?.querySelector('.modal-close')?.focus()
  }, 90)

  if (typeof onMount === 'function') onMount(card, close)

  return { close, card, overlay }
}

export function confirmAction({
  title,
  message,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  eyebrow = 'Confirmar',
  danger = true,
}) {
  return new Promise((resolve) => {
    let answered = false
    openModal({
      eyebrow,
      title,
      body: `<p class="confirm-text">${message}</p>`,
      submitLabel: confirmLabel,
      cancelLabel,
      danger,
      size: 'sm',
      onSubmit: () => {
        answered = true
        resolve(true)
      },
      onClose: () => {
        if (!answered) resolve(false)
      },
    })
  })
}

/* -------------------------------------------------------------------------- */
/* Estructura de página                                                        */
/* -------------------------------------------------------------------------- */

export function pageHead({ eyebrow = '', title, subtitle = '', actions = '' }) {
  return `
    <header class="page-head">
      <div class="page-head-copy">
        ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
        <h1>${esc(title)}</h1>
        ${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </header>`
}

export function sectionCard({ title = '', subtitle = '', actions = '', body, className = '' }) {
  return `
    <section class="card ${className}">
      ${
        title || actions
          ? `<header class="card-head">
              <div>
                ${title ? `<h2>${esc(title)}</h2>` : ''}
                ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
              </div>
              ${actions ? `<div class="card-actions">${actions}</div>` : ''}
            </header>`
          : ''
      }
      <div class="card-body">${body}</div>
    </section>`
}

export function metric({ label, value, detail = '', tone = 'light', iconName = '' }) {
  return `
    <article class="metric metric-${tone}">
      <div class="metric-top">
        <span>${esc(label)}</span>
        ${iconName ? `<span class="metric-icon">${icon(iconName, 18)}</span>` : ''}
      </div>
      <strong>${esc(value)}</strong>
      ${detail ? `<p>${esc(detail)}</p>` : ''}
    </article>`
}

export function emptyState({ iconName = 'box', title, text = '', action = '' }) {
  return `
    <div class="empty-state">
      <span class="empty-icon">${icon(iconName, 26)}</span>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${action ? `<div class="empty-action">${action}</div>` : ''}
    </div>`
}

export function loadingState(text = 'Cargando…') {
  return `
    <div class="loading-state">
      <span class="spinner" aria-hidden="true"></span>
      <p>${esc(text)}</p>
    </div>`
}

export function alertBlock({ tone = 'info', title = '', text = '', iconName = '' }) {
  const defaultIcon = {
    info: 'info',
    warn: 'alert',
    danger: 'alert',
    success: 'check-circle',
  }[tone]
  return `
    <div class="alert alert-${tone}">
      <span class="alert-icon">${icon(iconName || defaultIcon, 20)}</span>
      <div>
        ${title ? `<strong>${esc(title)}</strong>` : ''}
        ${text ? `<p>${esc(text)}</p>` : ''}
      </div>
    </div>`
}

export function chip({ label, active = false, attrs = '', count = null }) {
  return `<button type="button" class="chip ${active ? 'is-active' : ''}" ${attrs}>${esc(label)}${
    count !== null ? `<span class="chip-count">${esc(count)}</span>` : ''
  }</button>`
}

/* -------------------------------------------------------------------------- */
/* Estados y etiquetas                                                         */
/* -------------------------------------------------------------------------- */

export function statusPill(status, withDot = true) {
  const meta = STATUS[status] || { label: status || 'Sin estado', tone: 'pending' }
  return `<span class="pill status-${meta.tone}">${
    withDot ? '<span class="status-dot"></span>' : ''
  }${esc(meta.label)}</span>`
}

export function priorityBadge(priority) {
  const meta = PRIORITY[priority] || PRIORITY.normal
  return `<span class="priority-badge priority-${meta.tone}">${esc(meta.label)}</span>`
}

export function paymentInfo(order) {
  const payments = Array.isArray(order.payments) ? order.payments : []
  const paid = sum(payments, (payment) => payment.amount)
  const total =
    order.final_cost !== null && order.final_cost !== undefined
      ? num(order.final_cost)
      : num(order.estimated_cost)
  const balance = Math.max(total - paid, 0)
  let key = 'unpaid'
  if (paid > 0) key = total > 0 && paid + 0.009 >= total ? 'paid' : 'partial'
  if (order.status === 'cancelled') key = 'unpaid'
  return { paid, total, balance, key, hasFinal: order.final_cost != null }
}

export function paymentPill(order) {
  const info = paymentInfo(order)
  const label = PAYMENT_LABEL[info.key] || 'Sin pago'
  return `<span class="pill payment-${info.key}">${esc(label)}</span>`
}

export function stockBadge(item) {
  const stock = num(item.stock)
  const min = num(item.min_stock)
  if (stock <= 0) return '<span class="pill stock-out">Sin stock</span>'
  if (stock <= min) return '<span class="pill stock-low">Stock bajo</span>'
  return '<span class="pill stock-ok">Disponible</span>'
}

export function avatar(name, size = 'md') {
  return `<span class="avatar avatar-${size}">${esc(initials(name))}</span>`
}

/* -------------------------------------------------------------------------- */
/* Formularios                                                                 */
/* -------------------------------------------------------------------------- */

const labelHtml = (label, required) =>
  `<span class="field-label">${esc(label)}${required ? ' <em aria-hidden="true">*</em>' : ''}</span>`

export function field({
  label,
  name,
  type = 'text',
  value = '',
  placeholder = '',
  required = false,
  min,
  max,
  step,
  hint = '',
  autocomplete = '',
  inputmode = '',
  span = 1,
  disabled = false,
  readonly = false,
  pattern = '',
  attrs = '',
}) {
  return `
    <label class="field ${span === 2 ? 'field-wide' : ''}" ${attrs}>
      ${labelHtml(label, required)}
      <input
        class="input"
        type="${attr(type)}"
        name="${attr(name)}"
        value="${attr(value ?? '')}"
        ${placeholder ? `placeholder="${attr(placeholder)}"` : ''}
        ${required ? 'required' : ''}
        ${min !== undefined ? `min="${attr(min)}"` : ''}
        ${max !== undefined ? `max="${attr(max)}"` : ''}
        ${step !== undefined ? `step="${attr(step)}"` : ''}
        ${autocomplete ? `autocomplete="${attr(autocomplete)}"` : ''}
        ${inputmode ? `inputmode="${attr(inputmode)}"` : ''}
        ${pattern ? `pattern="${attr(pattern)}"` : ''}
        ${disabled ? 'disabled' : ''}
        ${readonly ? 'readonly' : ''}
      />
      ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
    </label>`
}

export function selectField({
  label,
  name,
  options = [],
  value = '',
  required = false,
  placeholder = '',
  span = 1,
  hint = '',
  disabled = false,
  attrs = '',
}) {
  const normalized = Array.isArray(options)
    ? options
    : Object.entries(options).map(([optionValue, meta]) => ({
        value: optionValue,
        label: typeof meta === 'string' ? meta : meta.label,
      }))

  return `
    <label class="field ${span === 2 ? 'field-wide' : ''}">
      ${labelHtml(label, required)}
      <select class="input select" name="${attr(name)}" ${required ? 'required' : ''} ${
        disabled ? 'disabled' : ''
      } ${attrs}>
        ${placeholder ? `<option value="">${esc(placeholder)}</option>` : ''}
        ${normalized
          .map(
            (option) =>
              `<option value="${attr(option.value)}" ${
                String(option.value) === String(value ?? '') ? 'selected' : ''
              }>${esc(option.label)}</option>`,
          )
          .join('')}
      </select>
      ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
    </label>`
}

export function textareaField({
  label,
  name,
  value = '',
  placeholder = '',
  required = false,
  rows = 3,
  span = 2,
  hint = '',
  attrs = '',
}) {
  return `
    <label class="field ${span === 2 ? 'field-wide' : ''}" ${attrs}>
      ${labelHtml(label, required)}
      <textarea class="input textarea" name="${attr(name)}" rows="${attr(rows)}" ${
        placeholder ? `placeholder="${attr(placeholder)}"` : ''
      } ${required ? 'required' : ''}>${esc(value ?? '')}</textarea>
      ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
    </label>`
}

export function checkField({ label, name, checked = false, hint = '' }) {
  return `
    <label class="check-field">
      <input type="checkbox" name="${attr(name)}" ${checked ? 'checked' : ''} />
      <span>
        <strong>${esc(label)}</strong>
        ${hint ? `<small>${esc(hint)}</small>` : ''}
      </span>
    </label>`
}

export function formGrid(inner, columns = 2) {
  return `<div class="form-grid form-grid-${columns}">${inner}</div>`
}

export function searchInput({ name = 'q', value = '', placeholder = 'Buscar…' }) {
  return `
    <label class="search-box">
      ${icon('search', 18)}
      <input
        class="search-input"
        type="search"
        name="${attr(name)}"
        value="${attr(value)}"
        placeholder="${attr(placeholder)}"
        autocomplete="off"
      />
      <button type="button" class="search-clear" data-clear-search aria-label="Limpiar búsqueda" hidden>
        ${icon('close', 16)}
      </button>
    </label>`
}

/* -------------------------------------------------------------------------- */
/* Gráficos livianos                                                          */
/* -------------------------------------------------------------------------- */

export function barsChart({ items = [], format = 'money', currency = 'ARS' }) {
  const max = Math.max(...items.map((item) => num(item.value)), 1)
  return `
    <div class="chart-bars" role="img" aria-label="Gráfico de barras">
      ${items
        .map((item) => {
          const value = num(item.value)
          const height = Math.max((value / max) * 100, value > 0 ? 4 : 1.5)
          const label = format === 'money' ? money(value, currency) : String(value)
          return `
            <div class="chart-bar-item">
              <span class="chart-bar-value">${esc(label)}</span>
              <div class="chart-bar-track">
                <span class="chart-bar-fill ${value === 0 ? 'is-empty' : ''}" style="height:${height}%"></span>
              </div>
              <span class="chart-bar-label">${esc(item.label)}</span>
            </div>`
        })
        .join('')}
    </div>`
}

const DONUT_COLORS = [
  '#ff6738',
  '#17211e',
  '#267246',
  '#e0a03a',
  '#7d8b84',
  '#c7432b',
  '#4c7fb0',
  '#9b7bc4',
]

export function donutChart({ items = [], centerLabel = '', centerValue = '' }) {
  const total = sum(items, (item) => item.value)
  let cursor = 0
  const stops = []
  const prepared = items.map((item, index) => {
    const value = num(item.value)
    const start = total ? (cursor / total) * 100 : 0
    cursor += value
    const end = total ? (cursor / total) * 100 : 0
    const color = item.color || DONUT_COLORS[index % DONUT_COLORS.length]
    if (value > 0) stops.push(`${color} ${start}% ${end}%`)
    return { ...item, color, value }
  })

  return `
    <div class="donut-wrap">
      <div class="donut" style="background: conic-gradient(${
        stops.length ? stops.join(', ') : '#e5e5df 0% 100%'
      })">
        <div class="donut-hole">
          ${centerValue !== '' ? `<strong>${esc(centerValue)}</strong>` : ''}
          ${centerLabel ? `<span>${esc(centerLabel)}</span>` : ''}
        </div>
      </div>
      <ul class="donut-legend">
        ${prepared
          .map(
            (item) => `
              <li>
                <span class="legend-dot" style="background:${item.color}"></span>
                <span class="legend-label">${esc(item.label)}</span>
                <strong>${esc(item.value)}</strong>
              </li>`,
          )
          .join('')}
      </ul>
    </div>`
}

/* -------------------------------------------------------------------------- */
/* Varios                                                                      */
/* -------------------------------------------------------------------------- */

export function btn({
  label,
  iconName = '',
  variant = 'dark',
  attrs = '',
  size = '',
  type = 'button',
}) {
  return `<button type="${type}" class="btn btn-${variant} ${size ? `btn-${size}` : ''}" ${attrs}>${
    iconName ? icon(iconName, 18) : ''
  }<span>${esc(label)}</span></button>`
}

export function iconBtn({ iconName, label, variant = 'ghost', attrs = '' }) {
  return `<button type="button" class="icon-btn icon-btn-${variant}" aria-label="${attr(
    label,
  )}" title="${attr(label)}" ${attrs}>${icon(iconName, 18)}</button>`
}

export function countBadge(count) {
  return `<span class="count-badge">${esc(count)}</span>`
}
