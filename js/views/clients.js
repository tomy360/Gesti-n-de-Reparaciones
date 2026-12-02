import { icon, equipmentIcon } from '../icons.js'
import {
  confirmAction,
  emptyState,
  loadingState,
  pageHead,
  searchInput,
  sectionCard,
  toast,
} from '../ui.js'
import { esc, fmtDate, mapsLink, normalizeSearch, telLink, waLink } from '../utils.js'
import { clientModal, equipmentModal, orderModal } from '../forms.js'
import { bindOrderCardEvents, orderCard } from './order-card.js'

const emailLink = (email) =>
  email
    ? `<a href="mailto:${esc(email)}">${esc(email)}</a>`
    : '<span class="muted">Sin email</span>'

const countOrders = (orders, clientId) => {
  const list = orders.filter((order) => order.client_id === clientId)
  const active = list.filter((order) => !['delivered', 'cancelled'].includes(order.status))
  return { total: list.length, active: active.length }
}

const clientCard = (client, equipment, orders, ctx) => {
  const items = equipment.filter((item) => item.client_id === client.id)
  const counts = countOrders(orders, client.id)
  const wa = waLink(client.phone, `Hola ${client.name}, te escribo de Fijo Taller.`)

  return `
    <article class="client-card">
      <div class="entity-top">
        <div class="row grow" style="align-items:flex-start">
          <span class="avatar avatar-lg avatar-orange">${esc(
            client.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join('')
              .toUpperCase(),
          )}</span>
          <div class="grow">
            <a class="entity-name" href="#/clientes/${esc(client.id)}">${esc(client.name)}</a>
            <p class="entity-meta">${esc(client.phone)}${
              client.neighborhood ? ` · ${esc(client.neighborhood)}` : ''
            }${client.province ? ` · ${esc(client.province)}` : ''}</p>
          </div>
        </div>
        <div class="entity-actions">
          <button type="button" class="icon-btn icon-btn-sm" data-edit="${esc(
            client.id,
          )}" aria-label="Editar ${esc(client.name)}" title="Editar">${icon('edit', 15)}</button>
          <a class="icon-btn icon-btn-sm" href="#/clientes/${esc(
            client.id,
          )}" aria-label="Ver ficha de ${esc(client.name)}" title="Ver ficha">${icon(
            'chevron-right',
            15,
          )}</a>
        </div>
      </div>

      ${
        client.address
          ? `<p class="entity-address">${icon('map-pin', 14)}<span>${esc(
              client.address,
            )}</span></p>`
          : ''
      }

      <div class="contact-actions">
        <a class="btn btn-soft btn-sm grow" href="${esc(wa)}" target="_blank" rel="noopener">${icon(
          'whatsapp',
          15,
        )}<span>WhatsApp</span></a>
        <a class="btn btn-white btn-sm grow" href="${telLink(client.phone)}">${icon(
          'phone',
          15,
        )}<span>Llamar</span></a>
      </div>

      <div class="entity-footer">
        <div class="entity-stats">
          <span><strong>${esc(items.length)}</strong>Equipos</span>
          <span><strong>${esc(counts.total)}</strong>Órdenes</span>
          <span><strong>${esc(counts.active)}</strong>Activas</span>
        </div>
        <a class="link" href="#/clientes/${esc(client.id)}">Ver ficha</a>
      </div>
    </article>`
}

/* -------------------------------------------------------------------------- */
/* Listado                                                                    */
/* -------------------------------------------------------------------------- */

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Cargando clientes…')
  document.title = 'Clientes · Fijo Taller'

  const [clients, equipment, orders] = await Promise.all([
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
    ctx.api.orders.list(),
  ])

  let query = ''

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Directorio del taller',
      title: 'Clientes',
      subtitle:
        'Cada cliente reúne sus equipos, órdenes, tareas y datos de contacto en una sola ficha.',
      actions: `<button type="button" class="btn btn-orange" data-action="new-client">${icon(
        'plus',
        18,
      )}<span>Nuevo cliente</span></button>`,
    })}

    <div class="toolbar">
      <div class="toolbar-row">
        ${searchInput({
          placeholder: 'Buscar por nombre, teléfono, barrio, provincia o dirección…',
          value: query,
        })}
      </div>
      <span class="stat-inline"><strong>${esc(clients.length)}</strong> clientes</span>
    </div>

    <div id="clients-list" style="margin-top:14px"></div>`

  const listRoot = root.querySelector('#clients-list')
  const search = root.querySelector('.search-input')
  const clear = root.querySelector('[data-clear-search]')

  const filtered = () => {
    if (!query) return clients
    return clients.filter((client) =>
      normalizeSearch(
        [
          client.name,
          client.phone,
          client.email,
          client.address,
          client.neighborhood,
          client.province,
          client.notes,
        ]
          .filter(Boolean)
          .join(' '),
      ).includes(query),
    )
  }

  const paint = () => {
    const items = filtered()
    listRoot.innerHTML = items.length
      ? `<div class="grid-auto">${items
          .map((client) => clientCard(client, equipment, orders, ctx))
          .join('')}</div>`
      : emptyState({
          iconName: 'users',
          title: query ? 'No encontramos clientes' : 'Todavía no hay clientes',
          text: query
            ? 'Probá con otro nombre, teléfono, barrio o provincia.'
            : 'Cargá el primer cliente para empezar a registrar equipos y reparaciones.',
          action: `<button type="button" class="btn btn-orange btn-sm" data-action="${
            query ? 'clear' : 'new-client'
          }">${icon(query ? 'close' : 'plus', 16)}<span>${
            query ? 'Limpiar búsqueda' : 'Nuevo cliente'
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

  root.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit]')
    if (edit) {
      const client = clients.find((item) => item.id === edit.dataset.edit)
      if (client) clientModal(ctx, { client, onSaved: () => ctx.reload() })
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'new-client') {
      clientModal(ctx, { onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'clear') {
      if (search) search.value = ''
      query = ''
      if (clear) clear.hidden = true
      paint()
    }
  })

  paint()
}

/* -------------------------------------------------------------------------- */
/* Ficha                                                                      */
/* -------------------------------------------------------------------------- */

export async function mountDetail(root, ctx, params) {
  root.innerHTML = loadingState('Cargando la ficha…')

  const [clients, equipment, orders, tasks] = await Promise.all([
    ctx.api.clients.list(),
    ctx.api.equipment.list(),
    ctx.api.orders.list(),
    ctx.api.tasks.list(),
  ])

  const client = clients.find((item) => item.id === params.id)
  if (!client) {
    document.title = 'Cliente no encontrado · Fijo Taller'
    root.innerHTML = emptyState({
      iconName: 'users',
      title: 'No encontramos este cliente',
      text: 'Puede que se haya eliminado o que el enlace esté mal escrito.',
      action: `<a class="btn btn-dark btn-sm" href="#/clientes">${icon(
        'arrow-left',
        16,
      )}<span>Volver a clientes</span></a>`,
    })
    return
  }

  document.title = `${client.name} · Fijo Taller`
  const clientEquipment = equipment.filter((item) => item.client_id === client.id)
  const clientOrders = orders
    .filter((order) => order.client_id === client.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const activeOrders = clientOrders.filter(
    (order) => !['delivered', 'cancelled'].includes(order.status),
  )
  const clientTasks = tasks
    .filter((task) => task.client_id === client.id && !task.done)
    .slice(0, 5)
  const wa = waLink(
    client.phone,
    `Hola ${client.name}, te escribo de ${ctx.session.profile?.workshop_name || 'Fijo Taller'}.`,
  )
  const maps = mapsLink(client)
  const showMaps = Boolean(client.address || client.neighborhood)

  const equipmentCards = clientEquipment.length
    ? `<div class="grid-auto">${clientEquipment
        .map(
          (item) => `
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
                <button type="button" class="icon-btn icon-btn-sm" data-edit-equipment="${esc(
                  item.id,
                )}" aria-label="Editar equipo" title="Editar">${icon('edit', 15)}</button>
              </div>
            </div>
            ${
              item.serial_number
                ? `<p class="entity-address">${icon(
                    'clipboard',
                    14,
                  )}<span>Serie ${esc(item.serial_number)}</span></p>`
                : ''
            }
            <div class="entity-footer">
              <div class="entity-stats">
                <span><strong>${esc(
                  clientOrders.filter((order) => order.equipment_id === item.id).length,
                )}</strong>Órdenes</span>
              </div>
              <button type="button" class="btn btn-white btn-sm" data-new-order="${esc(
                item.id,
              )}">${icon('plus', 15)}<span>Nueva orden</span></button>
            </div>
          </article>`,
        )
        .join('')}</div>`
    : emptyState({
        iconName: 'washer',
        title: 'Sin equipos cargados',
        text: 'Cargá el lavarropas, la heladera o el aire acondicionado de este cliente.',
        action: `<button type="button" class="btn btn-orange btn-sm" data-action="new-equipment">${icon(
          'plus',
          16,
        )}<span>Cargar equipo</span></button>`,
      })

  root.innerHTML = `
    <a class="back-link" href="#/clientes">${icon('arrow-left', 15)} Volver a clientes</a>

    <header class="detail-head">
      <div class="row" style="align-items:flex-start">
        <span class="avatar avatar-lg avatar-orange">${esc(
          client.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase(),
        )}</span>
        <div>
          <p class="eyebrow">Ficha del cliente</p>
          <h1 class="detail-title">${esc(client.name)}</h1>
          <p class="detail-sub">
            ${esc(client.phone)}
            ${client.neighborhood ? ` · ${esc(client.neighborhood)}` : ''}
            ${client.province ? ` · ${esc(client.province)}` : ''}
            ${client.address ? ` · ${esc(client.address)}` : ''}
          </p>
        </div>
      </div>
      <div class="detail-actions">
        <a class="btn btn-soft btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">${icon(
          'whatsapp',
          16,
        )}<span>WhatsApp</span></a>
        <a class="btn btn-white btn-sm" href="${telLink(client.phone)}">${icon(
          'phone',
          16,
        )}<span>Llamar</span></a>
        ${
          showMaps
            ? `<a class="btn btn-white btn-sm" href="${esc(
                maps,
              )}" target="_blank" rel="noopener" aria-label="Abrir la dirección en Google Maps">${icon(
                'map-pin',
                16,
              )}<span>Maps</span></a>`
            : ''
        }
        <button type="button" class="btn btn-white btn-sm" data-action="new-order">${icon(
          'wrench',
          16,
        )}<span>Nueva orden</span></button>
        <button type="button" class="btn btn-dark btn-sm" data-action="edit">${icon(
          'edit',
          16,
        )}<span>Editar</span></button>
      </div>
    </header>

    <div class="detail-layout">
      <div class="stack">
        ${sectionCard({
          title: 'Órdenes del cliente',
          subtitle: `${activeOrders.length} ${
            activeOrders.length === 1 ? 'orden activa' : 'órdenes activas'
          } de ${clientOrders.length} en total.`,
          body: clientOrders.length
            ? `<div class="order-list">${clientOrders
                .map((order) => orderCard(order, ctx))
                .join('')}</div>`
            : emptyState({
                iconName: 'wrench',
                title: 'Sin órdenes registradas',
                text: 'Cuando ingreses un equipo de este cliente vas a poder seguirlo desde acá.',
                action: `<button type="button" class="btn btn-orange btn-sm" data-action="new-order">${icon(
                  'plus',
                  16,
                )}<span>Crear orden</span></button>`,
              }),
        })}

        ${sectionCard({
          title: 'Equipos del cliente',
          subtitle: 'Lavarropas, heladeras y aires acondicionados registrados.',
          actions: `<button type="button" class="btn btn-white btn-sm" data-action="new-equipment">${icon(
            'plus',
            15,
          )}<span>Agregar</span></button>`,
          body: equipmentCards,
        })}

        ${
          client.notes
            ? sectionCard({
                title: 'Notas del cliente',
                body: `<p class="prose-block">${esc(client.notes)}</p>`,
              })
            : ''
        }
      </div>

      <div class="stack">
        ${sectionCard({
          title: 'Contacto',
          body: `
            <div class="stack-sm">
              <div class="info-item"><span>Teléfono</span><a href="${telLink(
                client.phone,
              )}">${esc(client.phone)}</a></div>
              <div class="info-item"><span>Email</span>${emailLink(client.email)}</div>
              <div class="info-item"><span>Dirección</span><strong>${esc(
                client.address || 'No informada',
              )}</strong></div>
              <div class="info-item"><span>Barrio</span><strong>${esc(
                client.neighborhood || 'No informado',
              )}</strong></div>
              <div class="info-item"><span>Provincia</span><strong>${esc(
                client.province || 'No informada',
              )}</strong></div>
              <div class="info-item"><span>Contacto preferido</span><strong>${esc(
                client.preferred_contact === 'call'
                  ? 'Llamada'
                  : client.preferred_contact === 'email'
                    ? 'Correo'
                    : 'WhatsApp',
              )}</strong></div>
            </div>`,
        })}

        ${sectionCard({
          title: 'Resumen',
          body: `
            <div class="info-grid">
              <div class="info-item"><span>Equipos</span><strong>${esc(
                clientEquipment.length,
              )}</strong></div>
              <div class="info-item"><span>Órdenes</span><strong>${esc(
                clientOrders.length,
              )}</strong></div>
              <div class="info-item"><span>Activas</span><strong>${esc(
                activeOrders.length,
              )}</strong></div>
              <div class="info-item"><span>Cliente desde</span><strong>${esc(
                fmtDate(client.created_at),
              )}</strong></div>
            </div>`,
        })}

        ${sectionCard({
          title: 'Pendientes',
          subtitle: 'Tareas vinculadas a este cliente.',
          actions: `<a class="btn btn-ghost btn-sm" href="#/agenda">Agenda ${icon(
            'chevron-right',
            15,
          )}</a>`,
          body: clientTasks.length
            ? `<div class="mini-list">${clientTasks
                .map(
                  (task) => `
                  <div class="mini-row">
                    <div class="mini-row-main">
                      <strong>${esc(task.title)}</strong>
                      <span>${esc(task.due_at ? fmtDate(task.due_at) : 'Sin fecha')}</span>
                    </div>
                  </div>`,
                )
                .join('')}</div>`
            : '<p class="form-note">No hay tareas pendientes para este cliente.</p>',
        })}

        ${sectionCard({
          title: 'Zona sensible',
          body: `<button type="button" class="btn btn-danger-soft btn-sm btn-block" data-action="delete">${icon(
            'trash',
            15,
          )}<span>Eliminar cliente</span></button>
          <p class="form-note" style="margin-top:10px">Solo se puede eliminar si no tiene equipos ni órdenes asociadas.</p>`,
        })}
      </div>
    </div>`

  bindOrderCardEvents(root, ctx)

  const openOrder = (equipmentId = '') => {
    if (!clientEquipment.length) {
      toast('Primero cargá un equipo de este cliente.', 'info')
      equipmentModal(ctx, {
        clients,
        defaultClientId: client.id,
        onSaved: () => ctx.reload(),
      })
      return
    }
    orderModal(ctx, {
      clients,
      equipment: clientEquipment,
      defaultClientId: client.id,
      defaultEquipmentId: equipmentId || clientEquipment[0].id,
      onSaved: () => ctx.reload(),
    })
  }

  root.addEventListener('click', async (event) => {
    const editEquipment = event.target.closest('[data-edit-equipment]')
    if (editEquipment) {
      const item = clientEquipment.find((entry) => entry.id === editEquipment.dataset.editEquipment)
      if (item) equipmentModal(ctx, { equipment: item, clients, onSaved: () => ctx.reload() })
      return
    }

    const newOrderFor = event.target.closest('[data-new-order]')
    if (newOrderFor) {
      openOrder(newOrderFor.dataset.newOrder)
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'edit') {
      clientModal(ctx, { client, onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'new-equipment') {
      equipmentModal(ctx, {
        clients,
        defaultClientId: client.id,
        onSaved: () => ctx.reload(),
      })
    }

    if (button.dataset.action === 'new-order') openOrder()

    if (button.dataset.action === 'delete') {
      const confirmed = await confirmAction({
        title: `Eliminar a ${client.name}`,
        message: `Se intentará eliminar la ficha de <strong>${esc(
          client.name,
        )}</strong>. Si tiene equipos u órdenes asociadas, primero vas a tener que eliminarlos o reasignarlos.`,
        confirmLabel: 'Eliminar cliente',
      })
      if (!confirmed) return
      try {
        await ctx.api.clients.remove(client.id)
        toast('Cliente eliminado.')
        ctx.navigate('clientes')
      } catch (error) {
        toast(error.message || 'No se pudo eliminar el cliente.', 'error')
      }
    }
  })
}
