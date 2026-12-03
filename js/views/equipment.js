import { EQUIPMENT_TYPES } from '../constants.js'
import { equipmentIcon, icon } from '../icons.js'
import {
  confirmAction,
  emptyState,
  loadingState,
  pageHead,
  searchInput,
  toast,
} from '../ui.js'
import { esc, fmtDate, normalizeSearch } from '../utils.js'
import { equipmentModal, orderModal } from '../forms.js'

const TYPE_FILTERS = [
  { key: 'all', label: 'Todos' },
  ...Object.entries(EQUIPMENT_TYPES).map(([key, meta]) => ({ key, label: meta.plural })),
]

const lastService = (orders, equipmentId) => {
  const list = orders
    .filter((order) => order.equipment_id === equipmentId)
    .sort((a, b) => new Date(b.received_at || b.created_at) - new Date(a.received_at || a.created_at))
  return list[0] || null
}

const equipmentCard = (item, orders, ctx) => {
  const itemOrders = orders.filter((order) => order.equipment_id === item.id)
  const active = itemOrders.filter(
    (order) => !['delivered', 'cancelled'].includes(order.status),
  )
  const last = lastService(orders, item.id)
  const typeLabel = EQUIPMENT_TYPES[item.type]?.label || 'Equipo'

  return `
    <article class="equipment-card">
      <div class="entity-top">
        <div class="row grow" style="align-items:flex-start">
          <span class="avatar avatar-orange">${equipmentIcon(item.type, 20)}</span>
          <div class="grow">
            <p class="entity-name">${esc(item.label)}</p>
            <p class="entity-meta">${esc(item.brand)}${
              item.model ? ` · ${esc(item.model)}` : ''
            }</p>
          </div>
        </div>
        <div class="entity-actions">
          <button type="button" class="icon-btn icon-btn-sm" data-edit="${esc(
            item.id,
          )}" aria-label="Editar ${esc(item.label)}" title="Editar">${icon('edit', 15)}</button>
          <button type="button" class="icon-btn icon-btn-danger icon-btn-sm" data-delete="${esc(
            item.id,
          )}" aria-label="Eliminar ${esc(item.label)}" title="Eliminar">${icon(
            'trash',
            15,
          )}</button>
        </div>
      </div>

      <div class="row" style="gap:6px">
        <span class="tag">${esc(typeLabel)}</span>
        ${
          item.location
            ? `<span class="pill stock-ok">${esc(item.location)}</span>`
            : ''
        }
      </div>

      <div class="stack-sm">
        ${
          item.clients?.name
            ? `<a class="entity-address" href="#/clientes/${esc(
                item.client_id,
              )}">${icon('users', 14)}<span>${esc(item.clients.name)}</span></a>`
            : ''
        }
        ${
          item.serial_number
            ? `<p class="entity-address">${icon('clipboard', 14)}<span>Serie ${esc(
                item.serial_number,
              )}</span></p>`
            : ''
        }
      </div>

      <div class="entity-footer">
        <div class="entity-stats">
          <span><strong>${esc(itemOrders.length)}</strong>Órdenes</span>
          <span><strong>${esc(active.length)}</strong>Activas</span>
          <span><strong>${esc(last ? fmtDate(last.received_at, 'Sin ingreso') : '—')}</strong>Último ingreso</span>
        </div>
        <button type="button" class="btn btn-white btn-sm" data-new-order="${esc(
          item.id,
        )}">${icon('plus', 15)}<span>Orden</span></button>
      </div>
    </article>`
}

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Cargando equipos…')
  document.title = 'Equipos · Fijo Taller'

  const [equipment, clients, orders] = await Promise.all([
    ctx.api.equipment.list(),
    ctx.api.clients.list(),
    ctx.api.orders.list(),
  ])

  let query = ''
  let filter = 'all'

  const counts = Object.fromEntries(
    TYPE_FILTERS.map((item) => [
      item.key,
      item.key === 'all'
        ? equipment.length
        : equipment.filter((entry) => entry.type === item.key).length,
    ]),
  )

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Parque de equipos',
      title: 'Equipos',
      subtitle:
        'Todos los lavarropas, heladeras y aires acondicionados que pasaron por el taller, con su historial.',
      actions: `<button type="button" class="btn btn-orange" data-action="new-equipment">${icon(
        'plus',
        18,
      )}<span>Nuevo equipo</span></button>`,
    })}

    <div class="toolbar">
      <div class="toolbar-row">
        ${searchInput({
          placeholder: 'Buscar por equipo, marca, modelo, serie o cliente…',
          value: query,
        })}
      </div>
      <span class="stat-inline"><strong>${esc(equipment.length)}</strong> equipos</span>
    </div>

    <div class="chips-scroll" role="group" aria-label="Filtrar por tipo de equipo">
      ${TYPE_FILTERS.map(
        (item) => `
        <button type="button" class="chip ${filter === item.key ? 'is-active' : ''}" data-filter="${
          item.key
        }">
          ${esc(item.label)}
          <span class="chip-count">${counts[item.key]}</span>
        </button>`,
      ).join('')}
    </div>

    <div id="equipment-list" style="margin-top:14px"></div>`

  const listRoot = root.querySelector('#equipment-list')
  const search = root.querySelector('.search-input')
  const clear = root.querySelector('[data-clear-search]')

  const filtered = () =>
    equipment.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false
      if (!query) return true
      return normalizeSearch(
        [
          item.label,
          item.brand,
          item.model,
          item.serial_number,
          item.location,
          item.clients?.name,
          item.notes,
        ]
          .filter(Boolean)
          .join(' '),
      ).includes(query)
    })

  const paint = () => {
    const items = filtered()
    listRoot.innerHTML = items.length
      ? `<div class="grid-auto">${items
          .map((item) => equipmentCard(item, orders, ctx))
          .join('')}</div>`
      : emptyState({
          iconName: 'washer',
          title: query || filter !== 'all' ? 'No encontramos equipos' : 'Todavía no hay equipos',
          text:
            query || filter !== 'all'
              ? 'Probá con otro tipo de equipo o limpiá la búsqueda.'
              : 'Cargá el primer equipo y asignalo a un cliente para poder crear órdenes.',
          action: `<button type="button" class="btn ${
            query || filter !== 'all' ? 'btn-white' : 'btn-orange'
          } btn-sm" data-action="${query || filter !== 'all' ? 'clear' : 'new-equipment'}">${icon(
            query || filter !== 'all' ? 'close' : 'plus',
            16,
          )}<span>${
            query || filter !== 'all' ? 'Limpiar filtros' : 'Nuevo equipo'
          }</span></button>`,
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
    if (clear) clear.hidden = true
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

    const edit = event.target.closest('[data-edit]')
    if (edit) {
      const item = equipment.find((entry) => entry.id === edit.dataset.edit)
      if (item) equipmentModal(ctx, { equipment: item, clients, onSaved: () => ctx.reload() })
      return
    }

    const remove = event.target.closest('[data-delete]')
    if (remove) {
      const item = equipment.find((entry) => entry.id === remove.dataset.delete)
      if (!item) return
      const confirmed = await confirmAction({
        title: `Eliminar ${item.label}`,
        message: `Se intentará eliminar <strong>${esc(
          item.label,
        )}</strong> de ${esc(item.brand)}. Si tiene órdenes asociadas, primero vas a tener que eliminarlas.`,
        confirmLabel: 'Eliminar equipo',
      })
      if (!confirmed) return
      try {
        await ctx.api.equipment.remove(item.id)
        toast('Equipo eliminado.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo eliminar el equipo.', 'error')
      }
      return
    }

    const newOrder = event.target.closest('[data-new-order]')
    if (newOrder) {
      const item = equipment.find((entry) => entry.id === newOrder.dataset.newOrder)
      if (!item) return
      orderModal(ctx, {
        clients,
        equipment: equipment.filter((entry) => entry.client_id === item.client_id),
        defaultClientId: item.client_id,
        defaultEquipmentId: item.id,
        onSaved: () => ctx.reload(),
      })
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'new-equipment') {
      if (!clients.length) {
        toast('Primero cargá un cliente para poder agregar equipos.', 'info')
        ctx.navigate('clientes')
        return
      }
      equipmentModal(ctx, { clients, onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'clear') {
      filter = 'all'
      query = ''
      if (search) search.value = ''
      if (clear) clear.hidden = true
      root.querySelectorAll('[data-filter]').forEach((element) => {
        element.classList.toggle('is-active', element.dataset.filter === 'all')
      })
      paint()
    }
  })

  paint()
}
