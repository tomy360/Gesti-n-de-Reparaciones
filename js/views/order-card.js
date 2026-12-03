import { STATUS } from '../constants.js'
import { equipmentIcon, icon } from '../icons.js'
import {
  esc,
  fmtDateShort,
  isOverdue,
  money,
  num,
  relativeDay,
  sum,
} from '../utils.js'
import { paymentInfo, paymentPill, priorityBadge, statusPill, toast } from '../ui.js'
import { orderWhatsAppUrl } from '../messages.js'

export function orderTotal(order) {
  return order.final_cost !== null && order.final_cost !== undefined
    ? num(order.final_cost)
    : num(order.estimated_cost)
}

export function orderCard(order, ctx) {
  const currency = ctx.currency()
  const total = orderTotal(order)
  const info = paymentInfo(order)
  const dueDate = order.status === 'scheduled' ? order.visit_at : order.promised_at
  const overdue = isOverdue(dueDate) && !['delivered', 'cancelled'].includes(order.status)
  const promised = dueDate ? `${relativeDay(dueDate)}` : 'Sin fecha'
  const wa = orderWhatsAppUrl(ctx.session.profile, order)

  return `
    <article class="order-card" data-priority="${esc(order.priority)}" data-overdue="${
      overdue ? 'true' : 'false'
    }">
      <span class="order-stripe" aria-hidden="true"></span>

      <div class="order-main">
        <div class="order-top">
          <span class="ticket">${esc(order.ticket)}</span>
          ${statusPill(order.status)}
          ${priorityBadge(order.priority)}
          ${total > 0 || info.paid > 0 ? paymentPill(order) : ''}
        </div>
        <a class="order-client" href="#/ordenes/${esc(order.id)}">${esc(
          order.clients?.name || 'Sin cliente',
        )}</a>
        <p class="order-equipment">
          ${equipmentIcon(order.equipment?.type || 'other', 14)}
          ${esc(order.equipment?.label || 'Equipo')} · ${esc(
            order.equipment?.brand || '',
          )}${order.equipment?.model ? ` ${esc(order.equipment.model)}` : ''}
        </p>
        <p class="order-symptoms">${esc(order.symptoms || 'Sin detalle de falla')}</p>
      </div>

      <div class="order-meta">
        <div class="meta-item">
          <span>${order.status === 'scheduled' ? 'Visita' : 'Entrega'}</span>
          <strong class="${overdue ? 'is-danger' : ''}">${esc(promised)}</strong>
        </div>
        <div class="meta-item">
          <span>Total</span>
          <strong>${esc(total > 0 ? money(total, currency) : 'A presupuestar')}</strong>
        </div>
        <div class="meta-item">
          <span>Saldo</span>
          <strong class="${info.balance > 0 ? 'is-warning' : ''}">${esc(
            info.balance > 0 ? money(info.balance, currency) : 'Sin saldo',
          )}</strong>
        </div>
        <div class="meta-item">
          <span>Ingreso</span>
          <strong>${esc(fmtDateShort(order.received_at, 'Sin ingreso'))}</strong>
        </div>
      </div>

      <div class="order-actions">
        <select
          class="status-select"
          data-action="change-status"
          data-id="${esc(order.id)}"
          aria-label="Cambiar estado de ${esc(order.ticket)}"
        >
          ${Object.entries(STATUS)
            .map(
              ([key, meta]) =>
                `<option value="${key}" ${order.status === key ? 'selected' : ''}>${esc(
                  meta.label,
                )}</option>`,
            )
            .join('')}
        </select>
        ${
          order.clients?.phone
            ? `<a class="btn btn-white btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">${icon(
                'whatsapp',
                16,
              )}<span>WhatsApp</span></a>`
            : ''
        }
        <a class="btn btn-dark btn-sm" href="#/ordenes/${esc(order.id)}">${icon(
          'chevron-right',
          16,
        )}<span>Ver</span></a>
      </div>
    </article>`
}

export function orderList(items, ctx, emptyAction = '') {
  if (!items.length) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon('wrench', 26)}</span>
        <h3>No hay órdenes para mostrar</h3>
        <p>Cuando ingreses un equipo al taller vas a verlo acá con su estado y sus fechas.</p>
        ${emptyAction ? `<div class="empty-action">${emptyAction}</div>` : ''}
      </div>`
  }
  return `<div class="order-list">${items.map((order) => orderCard(order, ctx)).join('')}</div>`
}

export function bindOrderCardEvents(root, ctx) {
  root.addEventListener('change', async (event) => {
    const select = event.target.closest('[data-action="change-status"]')
    if (!select) return
    const id = select.dataset.id
    const status = select.value
    select.disabled = true
    try {
      await ctx.api.orders.update(id, { status })
      toast(`Estado actualizado: ${STATUS[status]?.label || status}.`)
      await ctx.reload()
    } catch (error) {
      toast(error.message || 'No se pudo cambiar el estado.', 'error')
      select.disabled = false
    }
  })
}

export function summarizeOrders(orders) {
  const active = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status))
  const ready = orders.filter((order) => order.status === 'ready')
  const delivered = orders.filter((order) => order.status === 'delivered')
  const overdue = active.filter((order) =>
    isOverdue(order.status === 'scheduled' ? order.visit_at : order.promised_at),
  )
  const paid = sum(orders.flatMap((order) => order.payments || []), (payment) => payment.amount)
  return { active, ready, delivered, overdue, paid }
}
