import { icon } from '../icons.js'
import {
  emptyState,
  loadingState,
  metric,
  pageHead,
  sectionCard,
  toast,
} from '../ui.js'
import {
  esc,
  fmtLongDate,
  isOverdue,
  isToday,
  money,
  num,
  relativeDay,
  sum,
} from '../utils.js'
import { orderList, bindOrderCardEvents, summarizeOrders } from './order-card.js'
import {
  clientModal,
  equipmentModal,
  inventoryModal,
  missingSetupModal,
  orderModal,
  taskModal,
} from '../forms.js'
import { PRIORITY_ORDER } from '../constants.js'

const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Buen día'
  if (hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

const firstName = (name) => String(name || 'Juan').trim().split(/\s+/)[0]

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Preparando tu panel…')
  document.title = 'Panel · Fijo Taller'

  const [orders, tasks, inventory, clients, equipment] = await Promise.all([
    ctx.api.orders.list(),
    ctx.api.tasks.list(),
    ctx.api.inventory.list(),
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
  ])

  const currency = ctx.currency()
  const profile = ctx.session.profile
  const { active, ready, delivered, overdue } = summarizeOrders(orders)

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const monthIncome = sum(
    orders
      .flatMap((order) => order.payments || [])
      .filter((payment) => new Date(payment.paid_at) >= monthStart),
    (payment) => payment.amount,
  )

  const lowStock = inventory
    .filter((item) => num(item.stock) <= num(item.min_stock))
    .sort((a, b) => num(a.stock) - num(b.stock))

  const todayTasks = tasks
    .filter((task) => !task.done)
    .filter((task) => task.due_at && (isToday(task.due_at) || isOverdue(task.due_at)))
    .slice(0, 6)

  const upcomingOrders = [...active]
    .sort((a, b) => {
      const priority = (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2)
      if (priority !== 0) return priority
      const aDue = a.status === 'scheduled' ? a.visit_at : a.promised_at
      const bDue = b.status === 'scheduled' ? b.visit_at : b.promised_at
      const aDate = aDue ? new Date(aDue).getTime() : Infinity
      const bDate = bDue ? new Date(bDue).getTime() : Infinity
      return aDate - bDate
    })
    .slice(0, 5)

  const recentDelivered = delivered
    .sort((a, b) => new Date(b.delivered_at || b.updated_at) - new Date(a.delivered_at || a.updated_at))
    .slice(0, 4)

  const readyOrders = ready.slice(0, 4)

  root.innerHTML = `
    ${
      ctx.demo
        ? `<div class="demo-banner">${icon('sparkles', 16)}<span>Estás en modo demostración con datos de ejemplo. Todo se guarda solo en este navegador.</span><a href="#/config">Configurar</a></div>`
        : ''
    }

    ${pageHead({
      eyebrow: fmtLongDate(),
      title: `${greeting()}, ${esc(firstName(profile.full_name))}.`,
      subtitle: `Tenés ${active.length} ${
        active.length === 1 ? 'orden activa' : 'órdenes activas'
      } y ${todayTasks.length} ${
        todayTasks.length === 1 ? 'pendiente para hoy' : 'pendientes para hoy'
      }.`,
      actions: `
        <button type="button" class="btn btn-orange" data-action="new-order">${icon(
          'plus',
          18,
        )}<span>Nueva orden</span></button>
        <button type="button" class="btn btn-white" data-action="new-client">${icon(
          'users',
          18,
        )}<span>Cliente</span></button>`,
    })}

    <div class="metrics-grid">
      ${metric({
        label: 'Órdenes activas',
        value: String(active.length),
        detail: overdue.length
          ? `${overdue.length} fuera de fecha`
          : 'Todas dentro del plazo',
        tone: 'dark',
        iconName: 'wrench',
      })}
      ${metric({
        label: 'Listas para entregar',
        value: String(ready.length),
        detail: ready.length ? 'Avisá al cliente' : 'Nada pendiente de entrega',
        tone: 'green',
        iconName: 'check-circle',
      })}
      ${metric({
        label: 'Cobrado este mes',
        value: money(monthIncome, currency),
        detail: `${currency} · ${new Date().toLocaleDateString('es-AR', {
          month: 'long',
        })}`,
        tone: 'orange',
        iconName: 'money',
      })}
      ${metric({
        label: 'Repuestos bajo stock',
        value: String(lowStock.length),
        detail: lowStock.length ? 'Revisá el inventario' : 'Stock en orden',
        tone: lowStock.length ? 'red' : 'light',
        iconName: 'package',
      })}
    </div>

    <div class="dashboard-grid">
      <div class="stack">
        ${sectionCard({
          title: 'En taller',
          subtitle: 'Órdenes activas ordenadas por prioridad y fecha de entrega o visita.',
          actions: `<a class="btn btn-ghost btn-sm" href="#/ordenes">Ver todas ${icon(
            'chevron-right',
            15,
          )}</a>`,
          body: orderList(
            upcomingOrders,
            ctx,
            `<button type="button" class="btn btn-orange btn-sm" data-action="new-order">${icon(
              'plus',
              16,
            )}<span>Crear la primera orden</span></button>`,
          ),
        })}

        ${
          readyOrders.length
            ? sectionCard({
                title: 'Listas para entregar',
                subtitle: 'Coordiná la entrega y cobrá el saldo si queda algo pendiente.',
                body: orderList(readyOrders, ctx),
              })
            : ''
        }

        ${sectionCard({
          title: 'Últimas entregas',
          subtitle: 'Servicios cerrados recientemente.',
          actions: `<a class="btn btn-ghost btn-sm" href="#/reportes">Reportes ${icon(
            'chevron-right',
            15,
          )}</a>`,
          body: recentDelivered.length
            ? `<div class="mini-list">${recentDelivered
                .map(
                  (order) => `
                  <a class="list-row-link" href="#/ordenes/${esc(order.id)}">
                    <div class="grow">
                      <p class="list-row-title">${esc(order.clients?.name || 'Sin cliente')}</p>
                      <p class="list-row-sub">${esc(order.ticket)} · ${esc(
                        order.equipment?.label || 'Equipo',
                      )}</p>
                    </div>
                    <span class="list-row-side">${esc(
                      relativeDay(order.delivered_at || order.updated_at),
                    )} ${icon('chevron-right', 15)}</span>
                  </a>`,
                )
                .join('')}</div>`
            : emptyState({
                iconName: 'check-circle',
                title: 'Todavía no entregaste órdenes',
                text: 'Cuando marques una orden como entregada va a aparecer acá.',
              }),
        })}
      </div>

      <div class="stack">
        ${sectionCard({
          title: 'Para hoy',
          subtitle: 'Agenda y vencimientos del día.',
          actions: `<a class="btn btn-ghost btn-sm" href="#/agenda">Agenda ${icon(
            'chevron-right',
            15,
          )}</a>`,
          body: todayTasks.length
            ? `<div class="task-list">${todayTasks
                .map(
                  (task) => `
                  <div class="task-row ${task.done ? 'is-done' : ''}">
                    <button type="button" class="task-check" data-action="toggle-task" data-id="${esc(
                      task.id,
                    )}" aria-label="Marcar ${esc(task.title)} como hecha">${icon('check', 14)}</button>
                    <div class="task-body">
                      <p class="task-title">${esc(task.title)}</p>
                      ${
                        task.details
                          ? `<p class="task-details">${esc(task.details)}</p>`
                          : ''
                      }
                      <div class="task-meta">
                        <span class="${isOverdue(task.due_at) ? 'is-overdue' : ''}">${esc(
                          relativeDay(task.due_at),
                        )}</span>
                        ${
                          task.work_orders?.ticket
                            ? `<span>· ${esc(task.work_orders.ticket)}</span>`
                            : ''
                        }
                        ${
                          task.clients?.name
                            ? `<span>· ${esc(task.clients.name)}</span>`
                            : ''
                        }
                      </div>
                    </div>
                  </div>`,
                )
                .join('')}</div>`
            : emptyState({
                iconName: 'calendar',
                title: 'Sin pendientes para hoy',
                text: 'Podés agendar un recordatorio para no olvidarte de llamar o comprar un repuesto.',
                action: `<button type="button" class="btn btn-orange btn-sm" data-action="new-task">${icon(
                  'plus',
                  16,
                )}<span>Agendar tarea</span></button>`,
              }),
        })}

        ${sectionCard({
          title: 'Stock bajo',
          subtitle: 'Repuestos en el mínimo o agotados.',
          actions: `<a class="btn btn-ghost btn-sm" href="#/inventario">Inventario ${icon(
            'chevron-right',
            15,
          )}</a>`,
          body:
            lowStock.length === 0
              ? emptyState({
                  iconName: 'package',
                  title: 'Todo el stock está en orden',
                  text: 'No hay repuestos por debajo del mínimo configurado.',
                })
              : `<div class="mini-list">${lowStock
                  .slice(0, 5)
                  .map(
                    (item) => `
                    <a class="list-row-link" href="#/inventario">
                      <div class="grow">
                        <p class="list-row-title">${esc(item.name)}</p>
                        <p class="list-row-sub">Mínimo ${esc(num(item.min_stock))} · ${
                          item.sku ? esc(item.sku) : 'Sin código'
                        }</p>
                      </div>
                      <span class="pill ${
                        num(item.stock) <= 0 ? 'stock-out' : 'stock-low'
                      }">${esc(num(item.stock))} u.</span>
                    </a>`,
                  )
                  .join('')}</div>`,
        })}

        ${sectionCard({
          title: 'Accesos rápidos',
          subtitle: 'Las acciones que más usás.',
          body: `
            <div class="quick-actions">
              <button type="button" class="quick-action" data-action="new-client">
                <span class="qa-icon">${icon('users', 18)}</span>
                Cliente nuevo
              </button>
              <button type="button" class="quick-action" data-action="new-equipment">
                <span class="qa-icon">${icon('washer', 18)}</span>
                Equipo nuevo
              </button>
              <button type="button" class="quick-action" data-action="new-task">
                <span class="qa-icon">${icon('calendar-plus', 18)}</span>
                Agendar tarea
              </button>
              <button type="button" class="quick-action" data-action="new-part">
                <span class="qa-icon">${icon('package', 18)}</span>
                Cargar repuesto
              </button>
            </div>`,
        })}
      </div>
    </div>`

  bindOrderCardEvents(root, ctx)

  const openOrder = () => {
    if (!clients.length || !equipment.length) {
      missingSetupModal()
      return
    }
    orderModal(ctx, { clients, equipment, onSaved: () => ctx.reload() })
  }

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'new-order') openOrder()

    if (button.dataset.action === 'new-client') {
      clientModal(ctx, { onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'new-equipment') {
      equipmentModal(ctx, { clients, onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'new-task') {
      taskModal(ctx, { clients, orders, onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'new-part') {
      inventoryModal(ctx, { onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'toggle-task') {
      button.disabled = true
      try {
        await ctx.api.tasks.update(button.dataset.id, { done: true })
        toast('Tarea completada.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo actualizar la tarea.', 'error')
        button.disabled = false
      }
    }
  })
}
