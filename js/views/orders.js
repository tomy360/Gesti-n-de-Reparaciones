import { icon } from '../icons.js'
import {
  confirmAction,
  emptyState,
  loadingState,
  pageHead,
  paymentInfo,
  paymentPill,
  priorityBadge,
  searchInput,
  sectionCard,
  statusPill,
  toast,
} from '../ui.js'
import {
  esc,
  fmtDate,
  fmtDateTime,
  isOverdue,
  money,
  normalizeSearch,
  num,
  relativeDay,
  sum,
} from '../utils.js'
import { PRIORITY_ORDER, STATUS, STATUS_FLOW } from '../constants.js'
import { bindOrderCardEvents, orderCard } from './order-card.js'
import { orderModal, partModal, paymentModal, missingSetupModal } from '../forms.js'
import { orderWhatsAppUrl } from '../messages.js'
import { printOrder } from '../print.js'

const FILTERS = [
  { key: 'active', label: 'Activas' },
  { key: 'pending', label: 'Pendientes' },
  { key: 'scheduled', label: 'Agendadas' },
  { key: 'diagnosing', label: 'Diagnóstico' },
  { key: 'waiting_parts', label: 'Repuesto' },
  { key: 'repairing', label: 'Reparando' },
  { key: 'ready', label: 'Listas' },
  { key: 'delivered', label: 'Entregadas' },
  { key: 'cancelled', label: 'Canceladas' },
  { key: 'all', label: 'Todas' },
]

const matchesFilter = (order, filter) => {
  if (filter === 'all') return true
  if (filter === 'active') return !['delivered', 'cancelled'].includes(order.status)
  return order.status === filter
}

const matchesSearch = (order, query) => {
  if (!query) return true
  const haystack = normalizeSearch(
    [
      order.ticket,
      order.clients?.name,
      order.clients?.phone,
      order.equipment?.label,
      order.equipment?.brand,
      order.equipment?.model,
      order.symptoms,
      order.diagnosis,
    ]
      .filter(Boolean)
      .join(' '),
  )
  return haystack.includes(query)
}

/* -------------------------------------------------------------------------- */
/* Listado                                                                    */
/* -------------------------------------------------------------------------- */

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Cargando órdenes…')
  document.title = 'Órdenes · Fijo Taller'

  const [orders, clients, equipment] = await Promise.all([
    ctx.api.orders.list(),
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
  ])

  let filter = 'active'
  let query = ''

  const counts = Object.fromEntries(
    FILTERS.map((item) => [item.key, orders.filter((order) => matchesFilter(order, item.key)).length]),
  )

  const filtered = () =>
    orders
      .filter((order) => matchesFilter(order, filter))
      .filter((order) => matchesSearch(order, query))
      .sort((a, b) => {
        const priority = (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2)
        if (priority !== 0) return priority
        return new Date(b.created_at) - new Date(a.created_at)
      })

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Control de reparaciones',
      title: 'Órdenes de trabajo',
      subtitle:
        'Seguí cada equipo desde el ingreso hasta la entrega, con repuestos, pagos y fechas en un solo lugar.',
      actions: `<button type="button" class="btn btn-orange" data-action="new-order">${icon(
        'plus',
        18,
      )}<span>Nueva orden</span></button>`,
    })}

    <div class="toolbar">
      <div class="toolbar-row">
        ${searchInput({
          placeholder: 'Buscar por ticket, cliente, equipo o falla…',
          value: query,
        })}
      </div>
    </div>

    <div class="chips-scroll" role="group" aria-label="Filtrar por estado">
      ${FILTERS.map(
        (item) => `
        <button type="button" class="chip ${filter === item.key ? 'is-active' : ''}" data-filter="${
          item.key
        }">
          ${esc(item.label)}
          <span class="chip-count">${counts[item.key]}</span>
        </button>`,
      ).join('')}
    </div>

    <div id="orders-list" style="margin-top:14px"></div>`

  const listRoot = root.querySelector('#orders-list')
  const search = root.querySelector('.search-input')
  const clear = root.querySelector('[data-clear-search]')

  const paint = () => {
    const items = filtered()
    listRoot.innerHTML = items.length
      ? `<div class="order-list">${items.map((order) => orderCard(order, ctx)).join('')}</div>`
      : emptyState({
          iconName: 'search',
          title: 'No encontramos órdenes',
          text:
            query || filter !== 'active'
              ? 'Probá con otro filtro o limpiá la búsqueda.'
              : 'Todavía no hay órdenes cargadas. Creá la primera para empezar a organizar el taller.',
          action:
            !query && filter === 'active'
              ? `<button type="button" class="btn btn-orange btn-sm" data-action="new-order">${icon(
                  'plus',
                  16,
                )}<span>Nueva orden</span></button>`
              : `<button type="button" class="btn btn-white btn-sm" data-action="clear-filters">Limpiar filtros</button>`,
        })
  }

  search?.addEventListener('input', () => {
    query = normalizeSearch(search.value)
    if (clear) clear.hidden = !search.value
    paint()
  })

  clear?.addEventListener('click', () => {
    search.value = ''
    query = ''
    clear.hidden = true
    paint()
    search.focus()
  })

  root.addEventListener('click', async (event) => {
    const chip = event.target.closest('[data-filter]')
    if (chip) {
      filter = chip.dataset.filter
      root.querySelectorAll('[data-filter]').forEach((element) => {
        element.classList.toggle('is-active', element === chip)
      })
      paint()
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'clear-filters') {
      filter = 'active'
      query = ''
      if (search) search.value = ''
      if (clear) clear.hidden = true
      root.querySelectorAll('[data-filter]').forEach((element) => {
        element.classList.toggle('is-active', element.dataset.filter === 'active')
      })
      paint()
    }

    if (button.dataset.action === 'new-order') {
      if (!clients.length || !equipment.length) {
        missingSetupModal()
        return
      }
      orderModal(ctx, { clients, equipment, onSaved: () => ctx.reload() })
    }
  })

  bindOrderCardEvents(root, ctx)
  paint()
}

/* -------------------------------------------------------------------------- */
/* Detalle                                                                    */
/* -------------------------------------------------------------------------- */

export async function mountDetail(root, ctx, params) {
  root.innerHTML = loadingState('Cargando la orden…')

  const [order, clients, equipment, inventory] = await Promise.all([
    ctx.api.orders.get(params.id),
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
    ctx.api.inventory.list(),
  ])

  if (!order) {
    document.title = 'Orden no encontrada · Fijo Taller'
    root.innerHTML = emptyState({
      iconName: 'alert',
      title: 'No encontramos esta orden',
      text: 'Puede que se haya eliminado o que el enlace esté mal escrito.',
      action: `<a class="btn btn-dark btn-sm" href="#/ordenes">${icon(
        'arrow-left',
        16,
      )}<span>Volver a órdenes</span></a>`,
    })
    return
  }

  document.title = `${order.ticket} · Fijo Taller`
  const currency = ctx.currency()
  const info = paymentInfo(order)
  const dueDate = order.status === 'scheduled' ? order.visit_at : order.promised_at
  const overdue = isOverdue(dueDate) && !['delivered', 'cancelled'].includes(order.status)
  const wa = orderWhatsAppUrl(ctx.session.profile, order)
  const parts = order.order_parts || []
  const payments = order.payments || []
  const partsCost = sum(parts, (part) => num(part.quantity) * num(part.unit_cost))

  const currentIndex = STATUS_FLOW.indexOf(order.status)
  const stepper = STATUS_FLOW.map((status, index) => {
    const state =
      order.status === 'cancelled'
        ? ''
        : index < currentIndex
          ? 'is-done'
          : index === currentIndex
            ? 'is-current'
            : ''
    return `<span class="step ${state}">${esc(STATUS[status]?.short || status)}</span>`
  }).join('')

  root.innerHTML = `
    <a class="back-link" href="#/ordenes">${icon('arrow-left', 15)} Volver a órdenes</a>

    <header class="detail-head">
      <div>
        <div class="row" style="gap:8px">
          <span class="eyebrow">${esc(order.ticket)}</span>
          ${statusPill(order.status)}
          ${priorityBadge(order.priority)}
          ${paymentPill(order)}
        </div>
        <h1 class="detail-title">${esc(order.clients?.name || 'Sin cliente')}</h1>
        <p class="detail-sub">
          ${esc(order.equipment?.label || 'Equipo')} · ${esc(
            order.equipment?.brand || '',
          )}${order.equipment?.model ? ` ${esc(order.equipment.model)}` : ''}
          ${overdue ? ` · <strong style="color:var(--red)">Entrega atrasada</strong>` : ''}
        </p>
      </div>
      <div class="detail-actions">
        ${
          order.clients?.phone
            ? `<a class="btn btn-white btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">${icon(
                'whatsapp',
                16,
              )}<span>WhatsApp</span></a>`
            : ''
        }
        <button type="button" class="btn btn-white btn-sm" data-action="print">${icon(
          'print',
          16,
        )}<span>Imprimir</span></button>
        <button type="button" class="btn btn-dark btn-sm" data-action="edit">${icon(
          'edit',
          16,
        )}<span>Editar</span></button>
      </div>
    </header>

    <div class="detail-layout">
      <div class="stack">
        ${sectionCard({
          title: 'Estado del servicio',
          subtitle: 'Cambiá el estado a medida que avanza la reparación.',
          body: `
            <div class="row-between" style="margin-bottom:14px">
              <select class="status-select" data-action="change-status" data-id="${esc(
                order.id,
              )}" aria-label="Cambiar estado">
                ${Object.entries(STATUS)
                  .map(
                    ([key, meta]) =>
                      `<option value="${key}" ${order.status === key ? 'selected' : ''}>${esc(
                        meta.label,
                      )}</option>`,
                  )
                  .join('')}
              </select>
              <a class="link" href="#/clientes/${esc(order.client_id)}">Ver ficha del cliente</a>
            </div>
            <div class="stepper">${stepper}</div>
            <div class="info-grid" style="margin-top:16px">
              <div class="info-item"><span>Ingreso</span><strong>${esc(
                fmtDateTime(order.received_at, 'Sin ingresar'),
              )}</strong></div>
              <div class="info-item"><span>${order.status === 'scheduled' ? 'Fecha de visita' : 'Entrega prometida'}</span><strong class="${
                overdue ? 'is-danger' : ''
              }">${esc(dueDate ? relativeDay(dueDate) : 'Sin fecha')}</strong></div>
              <div class="info-item"><span>Entregado</span><strong>${esc(
                order.delivered_at ? fmtDateTime(order.delivered_at) : 'Pendiente',
              )}</strong></div>
              <div class="info-item"><span>Garantía</span><strong>${esc(
                order.warranty_days || 0,
              )} días</strong></div>
              <div class="info-item"><span>Total del servicio</span><strong>${esc(
                money(info.total, currency),
              )}</strong></div>
              <div class="info-item"><span>Saldo</span><strong style="color:${
                info.balance > 0 ? 'var(--red)' : 'var(--green)'
              }">${esc(info.balance > 0 ? money(info.balance, currency) : 'Sin saldo')}</strong></div>
            </div>`,
        })}

        ${sectionCard({
          title: 'Diagnóstico y trabajo',
          subtitle: 'Todo lo que necesitás recordar de esta reparación.',
          body: `
            <div class="stack-sm">
              <div>
                <p class="field-label">Falla informada</p>
                <p class="prose-block">${esc(order.symptoms || 'Sin detalle')}</p>
              </div>
              <hr class="divider" />
              <div>
                <p class="field-label">Diagnóstico</p>
                <p class="prose-block ${order.diagnosis ? '' : 'is-muted'}">${esc(
                  order.diagnosis || 'Todavía sin diagnóstico.',
                )}</p>
              </div>
              <hr class="divider" />
              <div>
                <p class="field-label">Trabajo realizado</p>
                <p class="prose-block ${order.work_performed ? '' : 'is-muted'}">${esc(
                  order.work_performed || 'Todavía sin trabajo registrado.',
                )}</p>
              </div>
              ${
                order.parts_needed
                  ? `<hr class="divider" />
                    <div>
                      <p class="field-label">Repuestos necesarios</p>
                      <p class="prose-block">${esc(order.parts_needed)}</p>
                    </div>`
                  : ''
              }
              ${
                order.internal_notes
                  ? `<hr class="divider" />
                    <div>
                      <p class="field-label">Notas internas</p>
                      <p class="prose-block">${esc(order.internal_notes)}</p>
                    </div>`
                  : ''
              }
            </div>`,
        })}

        ${sectionCard({
          title: 'Repuestos utilizados',
          subtitle: `Costo de repuestos: ${money(partsCost, currency)}.`,
          actions: `<button type="button" class="btn btn-white btn-sm" data-action="add-part">${icon(
            'plus',
            15,
          )}<span>Agregar</span></button>`,
          body: parts.length
            ? `<div class="mini-list">${parts
                .map(
                  (part) => `
                  <div class="mini-row">
                    <div class="mini-row-main">
                      <strong>${esc(part.description)}</strong>
                      <span>${esc(num(part.quantity))} × ${esc(
                        money(part.unit_cost, currency),
                      )}${part.inventory_items?.name ? ' · del inventario' : ''}</span>
                    </div>
                    <div class="mini-row-side">
                      <strong>${esc(
                        money(num(part.quantity) * num(part.unit_cost), currency),
                      )}</strong>
                      <button type="button" class="icon-btn icon-btn-danger icon-btn-sm" data-action="remove-part" data-id="${esc(
                        part.id,
                      )}" aria-label="Quitar repuesto">${icon('trash', 15)}</button>
                    </div>
                  </div>`,
                )
                .join('')}</div>`
            : emptyState({
                iconName: 'package',
                title: 'Sin repuestos cargados',
                text: 'Agregá los repuestos usados para descontarlos del inventario y calcular el costo.',
                action: `<button type="button" class="btn btn-white btn-sm" data-action="add-part">${icon(
                  'plus',
                  15,
                )}<span>Agregar repuesto</span></button>`,
              }),
        })}

        ${sectionCard({
          title: 'Pagos',
          subtitle: 'Señas, pagos parciales y saldo final.',
          actions: `<button type="button" class="btn btn-white btn-sm" data-action="add-payment">${icon(
            'plus',
            15,
          )}<span>Registrar pago</span></button>`,
          body: `
            ${
              payments.length
                ? `<div class="mini-list" style="margin-bottom:14px">${payments
                    .map(
                      (payment) => `
                      <div class="mini-row">
                        <div class="mini-row-main">
                          <strong>${esc(money(payment.amount, currency))}</strong>
                          <span>${esc(fmtDateTime(payment.paid_at))} · ${esc(
                            payment.method,
                          )}${payment.note ? ` · ${esc(payment.note)}` : ''}</span>
                        </div>
                        <div class="mini-row-side">
                          <button type="button" class="icon-btn icon-btn-danger icon-btn-sm" data-action="remove-payment" data-id="${esc(
                            payment.id,
                          )}" aria-label="Eliminar pago">${icon('trash', 15)}</button>
                        </div>
                      </div>`,
                    )
                    .join('')}</div>`
                : '<p class="form-note" style="margin-bottom:14px">Todavía no hay pagos registrados.</p>'
            }
            <div class="totals">
              <div class="total-row"><span>Presupuesto</span><strong>${esc(
                money(order.estimated_cost, currency),
              )}</strong></div>
              <div class="total-row"><span>Total del servicio</span><strong>${esc(
                money(info.total, currency),
              )}</strong></div>
              <div class="total-row"><span>Pagado</span><strong class="is-success">${esc(
                money(info.paid, currency),
              )}</strong></div>
              <div class="total-row is-grand"><span>Saldo pendiente</span><strong class="${
                info.balance > 0 ? 'is-danger' : 'is-success'
              }">${esc(money(info.balance, currency))}</strong></div>
            </div>`,
        })}
      </div>

      <div class="stack">
        ${sectionCard({
          title: 'Cliente',
          body: `
            <div class="stack-sm">
              <div class="row">
                <span class="avatar avatar-orange">${esc(
                  (order.clients?.name || '?')
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase(),
                )}</span>
                <div class="grow">
                  <p class="entity-name">${esc(order.clients?.name || 'Sin cliente')}</p>
                  <p class="entity-meta">${esc(order.clients?.phone || 'Sin teléfono')}</p>
                </div>
              </div>
              ${
                order.clients?.address
                  ? `<p class="entity-address">${icon('map-pin', 14)} ${esc(
                      order.clients.address,
                    )}</p>`
                  : ''
              }
              <div class="contact-actions" style="margin-top:6px">
                ${
                  order.clients?.phone
                    ? `<a class="btn btn-soft btn-sm grow" href="${esc(wa)}" target="_blank" rel="noopener">${icon(
                        'whatsapp',
                        15,
                      )}<span>WhatsApp</span></a>
                      <a class="btn btn-white btn-sm grow" href="tel:${esc(
                        order.clients.phone.replace(/[^\d+]/g, ''),
                      )}">${icon('phone', 15)}<span>Llamar</span></a>`
                    : ''
                }
              </div>
            </div>`,
        })}

        ${sectionCard({
          title: 'Equipo',
          body: `
            <div class="stack-sm">
              <div class="info-item"><span>Tipo</span><strong>${esc(
                order.equipment?.label || 'Equipo',
              )}</strong></div>
              <div class="info-item"><span>Marca y modelo</span><strong>${esc(
                order.equipment?.brand || '',
              )}${order.equipment?.model ? ` · ${esc(order.equipment.model)}` : ''}</strong></div>
              <div class="info-item"><span>Número de serie</span><strong>${esc(
                order.equipment?.serial_number || 'No informado',
              )}</strong></div>
              <a class="link" href="#/equipos">Ver todos los equipos</a>
            </div>`,
        })}

        ${sectionCard({
          title: 'Seguimiento',
          body: `
            <div class="timeline">
              ${
                order.status === 'scheduled' || order.visit_at
                  ? `<div class="timeline-item">
                      <span class="timeline-dot"></span>
                      <strong>${order.status === 'scheduled' ? 'Visita agendada' : 'Visita realizada / agendada'}</strong>
                      <span>${esc(
                        order.visit_at ? fmtDateTime(order.visit_at) : 'Sin fecha de visita',
                      )}</span>
                    </div>`
                  : ''
              }
              <div class="timeline-item">
                <span class="timeline-dot"></span>
                <strong>${order.received_at ? 'Equipo recibido' : 'Ingreso pendiente'}</strong>
                <span>${esc(
                  order.received_at ? fmtDateTime(order.received_at) : 'El equipo todavía no ingresó al taller',
                )}</span>
              </div>
              ${
                order.promised_at
                  ? `<div class="timeline-item">
                      <span class="timeline-dot"></span>
                      <strong>Entrega prometida</strong>
                      <span>${esc(fmtDateTime(order.promised_at))}</span>
                    </div>`
                  : ''
              }
              ${
                order.delivered_at
                  ? `<div class="timeline-item">
                      <span class="timeline-dot"></span>
                      <strong>Entregado al cliente</strong>
                      <span>${esc(fmtDateTime(order.delivered_at))}</span>
                    </div>`
                  : ''
              }
              <div class="timeline-item">
                <span class="timeline-dot"></span>
                <strong>Última actualización</strong>
                <span>${esc(fmtDateTime(order.updated_at))}</span>
              </div>
            </div>
            <hr class="divider" />
            <button type="button" class="btn btn-danger-soft btn-sm btn-block" data-action="delete">${icon(
              'trash',
              15,
            )}<span>Eliminar orden</span></button>`,
        })}
      </div>
    </div>`

  const refresh = () => ctx.reload()

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'edit') {
      orderModal(ctx, { order, clients, equipment, onSaved: refresh })
    }

    if (button.dataset.action === 'print') {
      printOrder(order, ctx.session.profile)
    }

    if (button.dataset.action === 'add-part') {
      partModal(ctx, { order, inventory, onSaved: refresh })
    }

    if (button.dataset.action === 'add-payment') {
      paymentModal(ctx, { order, onSaved: refresh })
    }

    if (button.dataset.action === 'remove-part') {
      const part = parts.find((item) => item.id === button.dataset.id)
      const confirmed = await confirmAction({
        title: 'Quitar repuesto',
        message: `¿Querés quitar <strong>${esc(part?.description || 'este repuesto')}</strong>?${
          part?.item_id ? ' El stock va a volver al inventario.' : ''
        }`,
        confirmLabel: 'Quitar',
      })
      if (!confirmed) return
      try {
        await ctx.api.orders.removePart(button.dataset.id)
        toast('Repuesto quitado.')
        await refresh()
      } catch (error) {
        toast(error.message || 'No se pudo quitar el repuesto.', 'error')
      }
    }

    if (button.dataset.action === 'remove-payment') {
      const confirmed = await confirmAction({
        title: 'Eliminar pago',
        message: '¿Querés eliminar este pago? Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar',
      })
      if (!confirmed) return
      try {
        await ctx.api.orders.removePayment(button.dataset.id)
        toast('Pago eliminado.')
        await refresh()
      } catch (error) {
        toast(error.message || 'No se pudo eliminar el pago.', 'error')
      }
    }

    if (button.dataset.action === 'delete') {
      const confirmed = await confirmAction({
        title: `Eliminar ${order.ticket}`,
        message: `Se va a eliminar la orden de <strong>${esc(
          order.clients?.name || 'este cliente',
        )}</strong> junto con sus repuestos y pagos. Esta acción no se puede deshacer.`,
        confirmLabel: 'Eliminar orden',
      })
      if (!confirmed) return
      try {
        await ctx.api.orders.remove(order.id)
        toast('Orden eliminada.')
        ctx.navigate('ordenes')
      } catch (error) {
        toast(error.message || 'No se pudo eliminar la orden.', 'error')
      }
    }
  })

  root.addEventListener('change', async (event) => {
    const select = event.target.closest('[data-action="change-status"]')
    if (!select) return
    select.disabled = true
    try {
      await ctx.api.orders.update(order.id, { status: select.value })
      toast(`Estado actualizado: ${STATUS[select.value]?.label || select.value}.`)
      await refresh()
    } catch (error) {
      toast(error.message || 'No se pudo cambiar el estado.', 'error')
      select.disabled = false
    }
  })
}
