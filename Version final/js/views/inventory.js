import { icon } from '../icons.js'
import {
  confirmAction,
  emptyState,
  loadingState,
  metric,
  pageHead,
  searchInput,
  stockBadge,
  toast,
} from '../ui.js'
import { esc, money, normalizeSearch, num, sum } from '../utils.js'
import { inventoryModal } from '../forms.js'

const FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'low', label: 'Stock bajo' },
  { key: 'out', label: 'Sin stock' },
]

const stockRow = (item, currency) => `
  <div class="stock-row ${num(item.stock) <= num(item.min_stock) ? 'is-low' : ''}">
    <div class="stock-info">
      <p class="stock-name">${esc(item.name)}</p>
      <p class="stock-sku">${esc(item.sku || 'Sin código')}${
        item.supplier ? ` · ${esc(item.supplier)}` : ''
      }</p>
    </div>

    <div class="stock-numbers">
      <span>Costo <strong>${esc(money(item.cost, currency))}</strong></span>
      <span>Venta <strong>${esc(money(item.price, currency))}</strong></span>
      <span>Mínimo <strong>${esc(num(item.min_stock))}</strong></span>
    </div>

    <div class="stock-side">
      <span class="stock-qty">${esc(num(item.stock))}</span>
      ${stockBadge(item)}
      <div class="stock-actions">
        <button type="button" class="icon-btn icon-btn-sm" data-stock="${esc(
          item.id,
        )}" data-delta="-1" aria-label="Restar una unidad" title="Restar una unidad">−</button>
        <button type="button" class="icon-btn icon-btn-sm" data-stock="${esc(
          item.id,
        )}" data-delta="1" aria-label="Sumar una unidad" title="Sumar una unidad">+</button>
        <button type="button" class="icon-btn icon-btn-sm" data-edit="${esc(
          item.id,
        )}" aria-label="Editar ${esc(item.name)}" title="Editar">${icon('edit', 15)}</button>
        <button type="button" class="icon-btn icon-btn-danger icon-btn-sm" data-delete="${esc(
          item.id,
        )}" aria-label="Eliminar ${esc(item.name)}" title="Eliminar">${icon('trash', 15)}</button>
      </div>
    </div>
  </div>`

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Cargando inventario…')
  document.title = 'Inventario · Fijo Taller'

  const inventory = await ctx.api.inventory.list()
  const currency = ctx.currency()
  let query = ''
  let filter = 'all'

  const low = inventory.filter((item) => num(item.stock) <= num(item.min_stock))
  const out = inventory.filter((item) => num(item.stock) <= 0)
  const costValue = sum(inventory, (item) => num(item.stock) * num(item.cost))
  const saleValue = sum(inventory, (item) => num(item.stock) * num(item.price))

  const counts = {
    all: inventory.length,
    low: low.length,
    out: out.length,
  }

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Depósito del taller',
      title: 'Inventario de repuestos',
      subtitle:
        'Controlá stock, costos y precios. Al agregar un repuesto a una orden el stock se descuenta solo.',
      actions: `<button type="button" class="btn btn-orange" data-action="new-part">${icon(
        'plus',
        18,
      )}<span>Nuevo repuesto</span></button>`,
    })}

    <div class="metrics-grid">
      ${metric({
        label: 'Repuestos cargados',
        value: String(inventory.length),
        detail: `${out.length} sin stock`,
        tone: 'dark',
        iconName: 'package',
      })}
      ${metric({
        label: 'Stock bajo',
        value: String(low.length),
        detail: low.length ? 'Reponer antes del próximo trabajo' : 'Todo por encima del mínimo',
        tone: low.length ? 'red' : 'green',
        iconName: 'alert',
      })}
      ${metric({
        label: 'Valor a costo',
        value: money(costValue, currency),
        detail: 'Inversión en depósito',
        tone: 'light',
        iconName: 'database',
      })}
      ${metric({
        label: 'Valor de venta',
        value: money(saleValue, currency),
        detail: `Margen potencial ${money(saleValue - costValue, currency)}`,
        tone: 'orange',
        iconName: 'money',
      })}
    </div>

    <div class="toolbar">
      <div class="toolbar-row">
        ${searchInput({
          placeholder: 'Buscar por repuesto, código o proveedor…',
          value: query,
        })}
      </div>
    </div>

    <div class="chips-scroll" role="group" aria-label="Filtrar inventario">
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

    <div id="stock-list" class="stock-list" style="margin-top:14px"></div>`

  const listRoot = root.querySelector('#stock-list')
  const search = root.querySelector('.search-input')
  const clear = root.querySelector('[data-clear-search]')

  const filtered = () =>
    inventory.filter((item) => {
      if (filter === 'low' && num(item.stock) > num(item.min_stock)) return false
      if (filter === 'out' && num(item.stock) > 0) return false
      if (!query) return true
      return normalizeSearch([item.name, item.sku, item.supplier, item.notes].filter(Boolean).join(' ')).includes(
        query,
      )
    })

  const paint = () => {
    const items = filtered()
    listRoot.innerHTML = items.length
      ? items.map((item) => stockRow(item, currency)).join('')
      : emptyState({
          iconName: 'package',
          title:
            query || filter !== 'all' ? 'No encontramos repuestos' : 'El inventario está vacío',
          text:
            query || filter !== 'all'
              ? 'Probá con otro nombre, código o limpiá los filtros.'
              : 'Cargá los repuestos que más usás para descontarlos automáticamente de cada orden.',
          action: `<button type="button" class="btn ${
            query || filter !== 'all' ? 'btn-white' : 'btn-orange'
          } btn-sm" data-action="${query || filter !== 'all' ? 'clear' : 'new-part'}">${icon(
            query || filter !== 'all' ? 'close' : 'plus',
            16,
          )}<span>${
            query || filter !== 'all' ? 'Limpiar filtros' : 'Nuevo repuesto'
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

    const stockButton = event.target.closest('[data-stock]')
    if (stockButton) {
      const item = inventory.find((entry) => entry.id === stockButton.dataset.stock)
      if (!item) return
      const next = Math.max(0, num(item.stock) + Number(stockButton.dataset.delta))
      stockButton.disabled = true
      try {
        const updated = await ctx.api.inventory.update(item.id, { stock: next })
        item.stock = updated.stock
        toast(`${item.name}: stock ${num(updated.stock)}.`)
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo actualizar el stock.', 'error')
        stockButton.disabled = false
      }
      return
    }

    const edit = event.target.closest('[data-edit]')
    if (edit) {
      const item = inventory.find((entry) => entry.id === edit.dataset.edit)
      if (item) inventoryModal(ctx, { item, onSaved: () => ctx.reload() })
      return
    }

    const remove = event.target.closest('[data-delete]')
    if (remove) {
      const item = inventory.find((entry) => entry.id === remove.dataset.delete)
      if (!item) return
      const confirmed = await confirmAction({
        title: `Eliminar ${item.name}`,
        message: `Se va a eliminar <strong>${esc(
          item.name,
        )}</strong> del inventario. Las órdenes que ya lo usaron conservan la descripción del repuesto.`,
        confirmLabel: 'Eliminar repuesto',
      })
      if (!confirmed) return
      try {
        await ctx.api.inventory.remove(item.id)
        toast('Repuesto eliminado.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo eliminar el repuesto.', 'error')
      }
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'new-part') {
      inventoryModal(ctx, { onSaved: () => ctx.reload() })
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
