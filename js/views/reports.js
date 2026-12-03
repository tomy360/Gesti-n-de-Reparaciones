import { EQUIPMENT_TYPES, PAYMENT_METHODS, STATUS } from '../constants.js'
import { icon } from '../icons.js'
import {
  barsChart,
  donutChart,
  emptyState,
  loadingState,
  metric,
  pageHead,
  sectionCard,
  toast,
} from '../ui.js'
import {
  downloadFile,
  esc,
  fmtDate,
  fmtDateTime,
  fmtMonthKey,
  lastMonths,
  money,
  monthKey,
  num,
  sum,
  toCSV,
} from '../utils.js'

const RANGES = [
  { key: 'month', label: 'Este mes' },
  { key: '90', label: 'Últimos 90 días' },
  { key: 'year', label: 'Este año' },
  { key: 'all', label: 'Todo' },
]

const orderTotal = (order) =>
  order.final_cost !== null && order.final_cost !== undefined
    ? num(order.final_cost)
    : num(order.estimated_cost)

const orderPaid = (order) => sum(order.payments || [], (payment) => payment.amount)

const rangeStart = (key) => {
  const now = new Date()
  if (key === 'month') return new Date(now.getFullYear(), now.getMonth(), 1)
  if (key === 'year') return new Date(now.getFullYear(), 0, 1)
  if (key === '90') {
    const date = new Date()
    date.setDate(date.getDate() - 89)
    date.setHours(0, 0, 0, 0)
    return date
  }
  return new Date(0)
}

const inRange = (value, start) => {
  if (!value) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date >= start
}

const rangeLabel = (key) => RANGES.find((item) => item.key === key)?.label || 'Período'

const safeName = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Preparando los reportes…')
  document.title = 'Reportes · Fijo Taller'

  const [orders, clients, equipment, inventory] = await Promise.all([
    ctx.api.orders.list(),
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
    ctx.api.inventory.list(),
  ])

  const currency = ctx.currency()
  let range = 'month'
  let actions = {}

  const render = () => {
    const start = rangeStart(range)
    const periodOrders = orders.filter((order) =>
      inRange(order.received_at || order.created_at, start),
    )
    const deliveredOrders = orders
      .filter((order) => inRange(order.delivered_at, start))
      .sort((a, b) => new Date(b.delivered_at) - new Date(a.delivered_at))
    const activeOrders = orders.filter(
      (order) => !['delivered', 'cancelled'].includes(order.status),
    )

    const payments = orders.flatMap((order) =>
      (order.payments || []).map((payment) => ({ ...payment, order })),
    )
    const periodPayments = payments.filter((payment) => inRange(payment.paid_at, start))
    const income = sum(periodPayments, (payment) => payment.amount)
    const billed = sum(deliveredOrders, orderTotal)
    const avgTicket = deliveredOrders.length ? billed / deliveredOrders.length : 0
    const pendingBalance = sum(activeOrders, (order) => Math.max(orderTotal(order) - orderPaid(order), 0))
    const partsCost = sum(
      periodOrders.flatMap((order) => order.order_parts || []),
      (part) => num(part.quantity) * num(part.unit_cost),
    )

    const months = lastMonths(6)
    const monthly = months.map((key) => ({
      label: fmtMonthKey(key).replace(' de ', ' '),
      value: sum(
        payments.filter((payment) => monthKey(payment.paid_at) === key),
        (payment) => payment.amount,
      ),
    }))

    const statusItems = Object.entries(STATUS)
      .map(([key, meta]) => ({
        label: meta.label,
        value: periodOrders.filter((order) => order.status === key).length,
      }))
      .filter((item) => item.value > 0)

    const clientsById = new Map(clients.map((client) => [client.id, client]))
    const revenueByClient = new Map()
    for (const order of deliveredOrders) {
      const entry = revenueByClient.get(order.client_id) || {
        name: clientsById.get(order.client_id)?.name || 'Sin cliente',
        count: 0,
        total: 0,
      }
      entry.count += 1
      entry.total += orderTotal(order)
      revenueByClient.set(order.client_id, entry)
    }
    const topClients = [...revenueByClient.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)

    const typeItems = Object.entries(EQUIPMENT_TYPES)
      .map(([key, meta]) => ({
        label: meta.label,
        value: periodOrders.filter((order) => order.equipment?.type === key).length,
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)

    const exportOrders = () => {
      const csv = toCSV(periodOrders, [
        { label: 'Ticket', value: (order) => order.ticket },
        { label: 'Cliente', value: (order) => order.clients?.name || '' },
        { label: 'Teléfono', value: (order) => order.clients?.phone || '' },
        { label: 'Equipo', value: (order) => order.equipment?.label || '' },
        { label: 'Tipo', value: (order) => order.equipment?.type || '' },
        { label: 'Estado', value: (order) => STATUS[order.status]?.label || order.status },
        { label: 'Ingreso', value: (order) => fmtDate(order.received_at) },
        { label: 'Visita', value: (order) => fmtDate(order.visit_at) },
        { label: 'Entrega prometida', value: (order) => fmtDate(order.promised_at) },
        { label: 'Entregado', value: (order) => fmtDate(order.delivered_at) },
        { label: 'Total', value: (order) => orderTotal(order) },
        { label: 'Pagado', value: (order) => orderPaid(order) },
        {
          label: 'Saldo',
          value: (order) => Math.max(orderTotal(order) - orderPaid(order), 0),
        },
      ])
      downloadFile(`ordenes-${safeName(rangeLabel(range))}.csv`, csv, 'text/csv;charset=utf-8')
      toast('Órdenes exportadas.')
    }

    const exportPayments = () => {
      const csv = toCSV(periodPayments, [
        { label: 'Fecha', value: (payment) => fmtDateTime(payment.paid_at) },
        { label: 'Ticket', value: (payment) => payment.order?.ticket || '' },
        { label: 'Cliente', value: (payment) => payment.order?.clients?.name || '' },
        { label: 'Monto', value: (payment) => payment.amount },
        { label: 'Medio', value: (payment) => PAYMENT_METHODS[payment.method] || payment.method },
        { label: 'Nota', value: (payment) => payment.note || '' },
      ])
      downloadFile(`pagos-${safeName(rangeLabel(range))}.csv`, csv, 'text/csv;charset=utf-8')
      toast('Pagos exportados.')
    }

    const exportClients = () => {
      const csv = toCSV(clients, [
        { label: 'Nombre', value: (client) => client.name },
        { label: 'Teléfono', value: (client) => client.phone },
        { label: 'Email', value: (client) => client.email || '' },
        { label: 'Dirección', value: (client) => client.address || '' },
        { label: 'Barrio', value: (client) => client.neighborhood || '' },
        { label: 'Provincia', value: (client) => client.province || '' },
        { label: 'Contacto preferido', value: (client) => client.preferred_contact || '' },
        { label: 'Equipos', value: (client) => equipment.filter((item) => item.client_id === client.id).length },
        { label: 'Notas', value: (client) => client.notes || '' },
      ])
      downloadFile('clientes.csv', csv, 'text/csv;charset=utf-8')
      toast('Clientes exportados.')
    }

    const exportInventory = () => {
      const csv = toCSV(inventory, [
        { label: 'Repuesto', value: (item) => item.name },
        { label: 'Código', value: (item) => item.sku || '' },
        { label: 'Stock', value: (item) => item.stock },
        { label: 'Stock mínimo', value: (item) => item.min_stock },
        { label: 'Costo', value: (item) => item.cost },
        { label: 'Precio', value: (item) => item.price },
        { label: 'Proveedor', value: (item) => item.supplier || '' },
        { label: 'Notas', value: (item) => item.notes || '' },
      ])
      downloadFile('inventario.csv', csv, 'text/csv;charset=utf-8')
      toast('Inventario exportado.')
    }

    const exportBackup = async () => {
      try {
        const data = await ctx.api.exportAll()
        downloadFile(
          `fijo-taller-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
          JSON.stringify(data, null, 2),
          'application/json;charset=utf-8',
        )
        toast('Respaldo descargado.')
      } catch (error) {
        toast(error.message || 'No se pudo generar el respaldo.', 'error')
      }
    }

    root.innerHTML = `
      ${pageHead({
        eyebrow: 'Números del taller',
        title: 'Reportes',
        subtitle:
          'Ingresos, servicios entregados y rendimiento por cliente y tipo de equipo. Exportá todo cuando lo necesites.',
      })}

      <div class="chips-scroll" role="group" aria-label="Período del reporte">
        ${RANGES.map(
          (item) => `
          <button type="button" class="chip ${range === item.key ? 'is-active' : ''}" data-range="${
            item.key
          }">${esc(item.label)}</button>`,
        ).join('')}
      </div>

      <div class="metrics-grid" style="margin-top:14px">
        ${metric({
          label: 'Cobrado en el período',
          value: money(income, currency),
          detail: `${periodPayments.length} pagos registrados`,
          tone: 'orange',
          iconName: 'money',
        })}
        ${metric({
          label: 'Servicios entregados',
          value: String(deliveredOrders.length),
          detail: `Facturado ${money(billed, currency)}`,
          tone: 'dark',
          iconName: 'check-circle',
        })}
        ${metric({
          label: 'Ticket promedio',
          value: money(avgTicket, currency),
          detail: 'Por servicio entregado',
          tone: 'green',
          iconName: 'chart',
        })}
        ${metric({
          label: 'Saldo por cobrar',
          value: money(pendingBalance, currency),
          detail: `${activeOrders.length} órdenes activas`,
          tone: pendingBalance > 0 ? 'red' : 'light',
          iconName: 'clock',
        })}
      </div>

      <div class="report-grid" style="margin-top:14px">
        <div class="stack">
          ${sectionCard({
            title: 'Ingresos de los últimos 6 meses',
            subtitle: 'Pagos registrados por mes, sin importar el período elegido.',
            body: barsChart({ items: monthly, format: 'money', currency }),
          })}

          ${sectionCard({
            title: 'Servicios entregados',
            subtitle: `${deliveredOrders.length} servicios en ${rangeLabel(range).toLowerCase()}. Costo de repuestos: ${money(
              partsCost,
              currency,
            )}.`,
            body: deliveredOrders.length
              ? `<div class="mini-list">${deliveredOrders
                  .slice(0, 10)
                  .map(
                    (order) => `
                    <a class="mini-row" href="#/ordenes/${esc(order.id)}">
                      <div class="mini-row-main">
                        <strong>${esc(order.clients?.name || 'Sin cliente')} · ${esc(
                          order.ticket,
                        )}</strong>
                        <span>${esc(order.equipment?.label || 'Equipo')} · ${esc(
                          fmtDate(order.delivered_at),
                        )}</span>
                      </div>
                      <div class="mini-row-side">
                        <strong>${esc(money(orderTotal(order), currency))}</strong>
                        ${icon('chevron-right', 15)}
                      </div>
                    </a>`,
                  )
                  .join('')}</div>`
              : emptyState({
                  iconName: 'check-circle',
                  title: 'Sin entregas en el período',
                  text: 'Cambiá el período o marcá órdenes como entregadas para verlas acá.',
                }),
          })}
        </div>

        <div class="stack">
          ${sectionCard({
            title: 'Órdenes por estado',
            subtitle: 'Cómo está distribuido el taller en el período.',
            body: statusItems.length
              ? donutChart({
                  items: statusItems,
                  centerValue: String(periodOrders.length),
                  centerLabel: 'órdenes',
                })
              : emptyState({
                  iconName: 'wrench',
                  title: 'Sin órdenes en el período',
                  text: 'Probá con un rango de fechas más amplio.',
                }),
          })}

          ${sectionCard({
            title: 'Mejores clientes',
            subtitle: 'Por facturación de servicios entregados.',
            body: topClients.length
              ? `<div class="rank-list">${topClients
                  .map(
                    (client, index) => `
                    <div class="rank-row">
                      <span class="rank-index">${index + 1}</span>
                      <span class="rank-name">${esc(client.name)} · ${client.count} ${
                        client.count === 1 ? 'servicio' : 'servicios'
                      }</span>
                      <span class="rank-value">${esc(money(client.total, currency))}</span>
                    </div>`,
                  )
                  .join('')}</div>`
              : '<p class="form-note">Todavía no hay servicios entregados en el período.</p>',
          })}

          ${sectionCard({
            title: 'Tipos de equipo',
            subtitle: 'Órdenes ingresadas según el equipo.',
            body: typeItems.length
              ? `<div class="rank-list">${typeItems
                  .map(
                    (item, index) => `
                    <div class="rank-row">
                      <span class="rank-index">${index + 1}</span>
                      <span class="rank-name">${esc(item.label)}</span>
                      <span class="rank-value">${esc(item.value)}</span>
                    </div>`,
                  )
                  .join('')}</div>`
              : '<p class="form-note">Sin datos de equipos para el período.</p>',
          })}

          ${sectionCard({
            title: 'Exportar',
            subtitle: 'Descargá la información para tu contador o para guardar un respaldo.',
            body: `
              <div class="stack-sm">
                <div class="grid-2">
                  <button type="button" class="btn btn-white btn-sm" data-export="orders">${icon(
                    'download',
                    15,
                  )}<span>Órdenes CSV</span></button>
                  <button type="button" class="btn btn-white btn-sm" data-export="payments">${icon(
                    'download',
                    15,
                  )}<span>Pagos CSV</span></button>
                  <button type="button" class="btn btn-white btn-sm" data-export="clients">${icon(
                    'download',
                    15,
                  )}<span>Clientes CSV</span></button>
                  <button type="button" class="btn btn-white btn-sm" data-export="inventory">${icon(
                    'download',
                    15,
                  )}<span>Inventario CSV</span></button>
                </div>
                <button type="button" class="btn btn-dark btn-sm btn-block" data-export="backup">${icon(
                  'database',
                  15,
                )}<span>Descargar respaldo completo</span></button>
                <p class="form-note">Los CSV usan punto y coma como separador y se abren con Excel o Google Sheets.</p>
              </div>`,
          })}
        </div>
      </div>`

    actions = {
      orders: exportOrders,
      payments: exportPayments,
      clients: exportClients,
      inventory: exportInventory,
      backup: exportBackup,
    }
  }

  root.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-range]')
    if (chip) {
      range = chip.dataset.range
      render()
      return
    }

    const exportButton = event.target.closest('[data-export]')
    if (!exportButton) return
    const action = actions[exportButton.dataset.export]
    if (typeof action === 'function') action()
  })

  render()
}
