import {
  STATUS,
  PRIORITY,
  EQUIPMENT_TYPES,
  CONTACT_METHODS,
  PAYMENT_METHODS,
  PROVINCES,
} from './constants.js'
import {
  openModal,
  toast,
  field,
  selectField,
  textareaField,
  formGrid,
  alertBlock,
} from './ui.js'
import { esc, fromInput, money, num, sum, toDateTimeInput } from './utils.js'

const value = (form, name) => {
  const element = form.elements.namedItem(name)
  if (!element) return ''
  return String(element.value ?? '').trim()
}

const balanceOf = (order) => {
  const paid = sum(order.payments || [], (payment) => payment.amount)
  const total =
    order.final_cost !== null && order.final_cost !== undefined
      ? num(order.final_cost)
      : num(order.estimated_cost)
  return { paid, total, balance: Math.max(total - paid, 0) }
}

const equipmentOptions = (equipment, selectedId) =>
  equipment
    .map((item) => {
      const label = `${item.label} · ${item.brand}${item.model ? ` ${item.model}` : ''}`
      return `<option value="${esc(item.id)}" data-client="${esc(item.client_id)}" ${
        String(item.id) === String(selectedId) ? 'selected' : ''
      }>${esc(label)}</option>`
    })
    .join('')

const filterEquipmentSelect = (form) => {
  const clientSelect = form.elements.namedItem('client_id')
  const equipmentSelect = form.elements.namedItem('equipment_id')
  if (!clientSelect || !equipmentSelect) return

  const clientId = clientSelect.value
  const options = Array.from(equipmentSelect.options)
  let firstEnabled = null
  let hasSelected = false

  for (const option of options) {
    if (!option.value) continue
    const matches = !clientId || option.dataset.client === clientId
    option.hidden = !matches
    option.disabled = !matches
    if (matches && !firstEnabled) firstEnabled = option
    if (matches && option.selected) hasSelected = true
  }

  if (!hasSelected && firstEnabled) {
    equipmentSelect.value = firstEnabled.value
  }
}

/* -------------------------------------------------------------------------- */
/* Cliente                                                                    */
/* -------------------------------------------------------------------------- */

export function clientModal(ctx, { client = null, onSaved } = {}) {
  const editing = Boolean(client)

  openModal({
    eyebrow: editing ? 'Editar cliente' : 'Nuevo cliente',
    title: editing ? client.name : 'Cargar un cliente',
    subtitle: editing
      ? 'Actualizá los datos de contacto del cliente.'
      : 'Nombre, teléfono y provincia son los únicos datos obligatorios.',
    submitLabel: editing ? 'Guardar cambios' : 'Crear cliente',
    body: formGrid(
      [
        field({
          label: 'Nombre y apellido',
          name: 'name',
          value: client?.name || '',
          placeholder: 'Ej. Marta Gómez',
          required: true,
          autocomplete: 'name',
        }),
        field({
          label: 'Teléfono',
          name: 'phone',
          value: client?.phone || '',
          placeholder: '11 5555-1234',
          required: true,
          type: 'tel',
          inputmode: 'tel',
          autocomplete: 'tel',
        }),
        field({
          label: 'Email',
          name: 'email',
          value: client?.email || '',
          placeholder: 'cliente@mail.com',
          type: 'email',
          autocomplete: 'email',
        }),
        selectField({
          label: 'Contacto preferido',
          name: 'preferred_contact',
          value: client?.preferred_contact || 'whatsapp',
          options: CONTACT_METHODS,
        }),
        field({
          label: 'Barrio',
          name: 'neighborhood',
          value: client?.neighborhood || '',
          placeholder: 'Caballito',
        }),
        field({
          label: 'Dirección',
          name: 'address',
          value: client?.address || '',
          placeholder: 'Calle 123, piso/depto',
          autocomplete: 'street-address',
        }),
        selectField({
          label: 'Provincia',
          name: 'province',
          value: client?.province || '',
          options: PROVINCES.map((province) => ({ value: province, label: province })),
          placeholder: 'Elegí la provincia',
          required: !editing,
        }),
        textareaField({
          label: 'Notas',
          name: 'notes',
          value: client?.notes || '',
          placeholder: 'Horarios, indicaciones de acceso, observaciones…',
          rows: 3,
        }),
      ].join(''),
      2,
    ),
    onSubmit: async (form) => {
      const payload = {
        name: value(form, 'name'),
        phone: value(form, 'phone'),
        email: value(form, 'email'),
        neighborhood: value(form, 'neighborhood'),
        address: value(form, 'address'),
        province: value(form, 'province'),
        preferred_contact: value(form, 'preferred_contact') || 'whatsapp',
        notes: value(form, 'notes'),
      }
      if (!payload.name || !payload.phone) {
        throw new Error('El nombre y el teléfono son obligatorios.')
      }
      if (!editing && !payload.province) {
        throw new Error('Elegí la provincia del cliente.')
      }
      const saved = editing
        ? await ctx.api.clients.update(client.id, payload)
        : await ctx.api.clients.create(payload)
      toast(editing ? 'Cliente actualizado.' : 'Cliente creado.')
      onSaved?.(saved)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Equipo                                                                     */
/* -------------------------------------------------------------------------- */

export function equipmentModal(
  ctx,
  { equipment = null, clients = [], defaultClientId = '', onSaved } = {},
) {
  const editing = Boolean(equipment)
  if (!clients.length) {
    toast('Primero cargá un cliente para poder agregar equipos.', 'info')
    return
  }

  openModal({
    eyebrow: editing ? 'Editar equipo' : 'Nuevo equipo',
    title: editing ? equipment.label : 'Cargar un equipo',
    subtitle: 'Registrá el equipo que vas a reparar y a qué cliente pertenece.',
    submitLabel: editing ? 'Guardar cambios' : 'Crear equipo',
    body: formGrid(
      [
        selectField({
          label: 'Cliente',
          name: 'client_id',
          value: equipment?.client_id || defaultClientId || clients[0]?.id || '',
          options: clients.map((client) => ({ value: client.id, label: client.name })),
          required: true,
          placeholder: 'Elegí un cliente',
        }),
        selectField({
          label: 'Tipo de equipo',
          name: 'type',
          value: equipment?.type || 'washing_machine',
          options: Object.fromEntries(
            Object.entries(EQUIPMENT_TYPES).map(([key, meta]) => [key, meta.label]),
          ),
          required: true,
        }),
        field({
          label: 'Identificación',
          name: 'label',
          value: equipment?.label || '',
          placeholder: 'Ej. Lavarropas del lavadero',
          required: true,
          hint: 'Un nombre corto para reconocerlo dentro de la casa o el local.',
        }),
        field({
          label: 'Marca',
          name: 'brand',
          value: equipment?.brand || '',
          placeholder: 'Samsung, Drean, Whirlpool…',
          required: true,
        }),
        field({
          label: 'Modelo',
          name: 'model',
          value: equipment?.model || '',
          placeholder: 'EcoBubble 8 kg',
        }),
        field({
          label: 'Número de serie',
          name: 'serial_number',
          value: equipment?.serial_number || '',
          placeholder: 'Opcional',
        }),
        field({
          label: 'Ubicación en el domicilio',
          name: 'location',
          value: equipment?.location || '',
          placeholder: 'Cocina, lavadero, living…',
        }),
        textareaField({
          label: 'Notas del equipo',
          name: 'notes',
          value: equipment?.notes || '',
          placeholder: 'Antigüedad, accesorios, observaciones…',
          rows: 2,
        }),
      ].join(''),
      2,
    ),
    onSubmit: async (form) => {
      const payload = {
        client_id: value(form, 'client_id'),
        type: value(form, 'type') || 'other',
        label: value(form, 'label'),
        brand: value(form, 'brand'),
        model: value(form, 'model'),
        serial_number: value(form, 'serial_number'),
        location: value(form, 'location'),
        notes: value(form, 'notes'),
      }
      if (!payload.client_id || !payload.label || !payload.brand) {
        throw new Error('Cliente, identificación y marca son obligatorios.')
      }
      const saved = editing
        ? await ctx.api.equipment.update(equipment.id, payload)
        : await ctx.api.equipment.create(payload)
      toast(editing ? 'Equipo actualizado.' : 'Equipo creado.')
      onSaved?.(saved)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Orden de trabajo                                                           */
/* -------------------------------------------------------------------------- */

export function orderModal(
  ctx,
  {
    order = null,
    clients = [],
    equipment = [],
    defaultClientId = '',
    defaultEquipmentId = '',
    onSaved,
  } = {},
) {
  const editing = Boolean(order)
  if (!clients.length) {
    toast('Primero cargá un cliente y un equipo para crear una orden.', 'info')
    return
  }

  const profile = ctx.session?.profile || {}
  const initialClient =
    order?.client_id || defaultClientId || clients[0]?.id || ''
  const initialEquipment =
    order?.equipment_id || defaultEquipmentId || equipment[0]?.id || ''
  const initialStatus = order?.status || 'pending'
  const initialVisit = initialStatus === 'scheduled'
  const clientById = new Map(clients.map((client) => [client.id, client]))

  const visitAddressBlock = (clientId) => {
    const client = clientById.get(clientId)
    const address = [client?.address, client?.neighborhood, client?.province]
      .filter((part) => String(part || '').trim())
      .join(', ')
    return `
      <div class="field field-wide" data-visit-only ${initialVisit ? '' : 'hidden'}>
        <span class="field-label">Dirección de la visita</span>
        <div class="input" data-visit-address style="min-height:auto;background:var(--surface-2);color:var(--ink-2)">
          ${esc(address || 'El cliente no tiene dirección cargada. Podés aclararla en las notas.')}
        </div>
        <span class="field-hint">Se toma de la ficha del cliente. Si la visita es en otro lugar, aclaralo en notas internas.</span>
      </div>`
  }

  openModal({
    eyebrow: editing ? `Editar ${order.ticket}` : 'Nueva orden de trabajo',
    title: editing ? 'Actualizar la orden' : 'Registrar una orden',
    subtitle: editing
      ? 'Modificá los datos del servicio. El ticket no cambia.'
      : 'El número de ticket se genera automáticamente al guardar. Si es una visita, elegí el estado “Visita agendada”.',
    submitLabel: editing ? 'Guardar cambios' : 'Crear orden',
    size: 'lg',
    body: formGrid(
      [
        selectField({
          label: 'Cliente',
          name: 'client_id',
          value: initialClient,
          options: clients.map((client) => ({ value: client.id, label: client.name })),
          required: true,
          placeholder: 'Elegí un cliente',
        }),
        selectField({
          label: 'Equipo',
          name: 'equipment_id',
          value: initialEquipment,
          required: true,
          placeholder: clients.length ? 'Elegí el equipo' : 'Sin equipos cargados',
          attrs: `data-equipment-select`,
          hint: 'Solo se muestran los equipos del cliente seleccionado.',
        }).replace(
          '</select>',
          `${equipmentOptions(equipment, initialEquipment)}</select>`,
        ),
        selectField({
          label: 'Estado',
          name: 'status',
          value: initialStatus,
          options: Object.fromEntries(
            Object.entries(STATUS).map(([key, meta]) => [key, meta.label]),
          ),
        }),
        selectField({
          label: 'Prioridad',
          name: 'priority',
          value: order?.priority || 'normal',
          options: Object.fromEntries(
            Object.entries(PRIORITY).map(([key, meta]) => [key, meta.label]),
          ),
        }),
        field({
          label: 'Fecha y hora de visita',
          name: 'visit_at',
          type: 'datetime-local',
          value: toDateTimeInput(order?.visit_at || ''),
          hint: 'Cuándo vas a ir a ver el equipo.',
          attrs: `data-visit-only ${initialVisit ? '' : 'hidden'}`,
        }),
        visitAddressBlock(initialClient),
        field({
          label: 'Ingreso del equipo',
          name: 'received_at',
          type: 'datetime-local',
          value: toDateTimeInput(order?.received_at || ''),
          hint: 'Dejalo vacío si el equipo todavía no ingresó al taller.',
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        field({
          label: 'Entrega prometida',
          name: 'promised_at',
          type: 'datetime-local',
          value: toDateTimeInput(order?.promised_at || ''),
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        textareaField({
          label: 'Falla informada por el cliente',
          name: 'symptoms',
          value: order?.symptoms || '',
          placeholder: 'Qué hace el equipo, cuándo empezó, ruidos, códigos de error…',
          required: true,
          rows: 3,
          span: 2,
          attrs: 'data-symptoms-field',
        }),
        textareaField({
          label: 'Diagnóstico técnico',
          name: 'diagnosis',
          value: order?.diagnosis || '',
          placeholder: 'Qué encontraste al revisar el equipo.',
          rows: 2,
          span: 2,
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        textareaField({
          label: 'Trabajo realizado',
          name: 'work_performed',
          value: order?.work_performed || '',
          placeholder: 'Repuestos cambiados, pruebas realizadas, resultado.',
          rows: 2,
          span: 2,
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        field({
          label: 'Presupuesto estimado',
          name: 'estimated_cost',
          type: 'number',
          value: order?.estimated_cost ?? '',
          placeholder: '0',
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
          hint: `Moneda: ${profile.currency || 'ARS'}`,
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        field({
          label: 'Costo final',
          name: 'final_cost',
          type: 'number',
          value: order?.final_cost ?? '',
          placeholder: 'Opcional',
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        field({
          label: 'Garantía (días)',
          name: 'warranty_days',
          type: 'number',
          value: order?.warranty_days ?? profile.default_warranty_days ?? 90,
          min: 0,
          max: 3650,
          step: 1,
          inputmode: 'numeric',
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        textareaField({
          label: 'Repuestos necesarios',
          name: 'parts_needed',
          value: order?.parts_needed || '',
          placeholder: 'Lista rápida de lo que hay que conseguir.',
          rows: 2,
          span: 2,
          attrs: `data-workshop-only ${initialVisit ? 'hidden' : ''}`,
        }),
        textareaField({
          label: 'Notas internas',
          name: 'internal_notes',
          value: order?.internal_notes || '',
          placeholder: 'Solo visible para vos.',
          rows: 2,
          span: 2,
        }),
      ].join(''),
      2,
    ),
    onMount: (card) => {
      const form = card.tagName === 'FORM' ? card : card.querySelector('form')
      if (!form) return

      const syncMode = () => {
        const visit = value(form, 'status') === 'scheduled'
        form.querySelectorAll('[data-visit-only]').forEach((el) => {
          el.hidden = !visit
        })
        form.querySelectorAll('[data-workshop-only]').forEach((el) => {
          el.hidden = visit
        })
        const visitAt = form.elements.namedItem('visit_at')
        if (visitAt) visitAt.required = visit
        const symptomsLabel = form
          .querySelector('[data-symptoms-field] .field-label')
        if (symptomsLabel) {
          symptomsLabel.innerHTML = visit
            ? 'Motivo de la visita / falla informada <em>*</em>'
            : 'Falla informada por el cliente <em>*</em>'
        }
        const symptoms = form.elements.namedItem('symptoms')
        if (symptoms) {
          symptoms.placeholder = visit
            ? 'Qué pasa, dónde está el equipo, qué necesitás revisar en la visita…'
            : 'Qué hace el equipo, cuándo empezó, ruidos, códigos de error…'
        }
        const subtitle = card.querySelector('.modal-subtitle')
        if (subtitle) {
          subtitle.textContent = visit
            ? 'Cargá los datos de la visita. Cuando el equipo ingrese al taller, cambiá el estado y completá la ficha normal.'
            : editing
              ? 'Modificá los datos del servicio. El ticket no cambia.'
              : 'El número de ticket se genera automáticamente al guardar. La fecha de ingreso es opcional.'
        }
      }

      const syncVisitAddress = () => {
        const client = clientById.get(value(form, 'client_id'))
        const address = [client?.address, client?.neighborhood, client?.province]
          .filter((part) => String(part || '').trim())
          .join(', ')
        const block = form.querySelector('[data-visit-address]')
        if (block) {
          block.textContent =
            address || 'El cliente no tiene dirección cargada. Podés aclararla en las notas.'
        }
      }

      form.elements.namedItem('status')?.addEventListener('change', syncMode)
      form.elements.namedItem('client_id')?.addEventListener('change', () => {
        filterEquipmentSelect(form)
        syncVisitAddress()
      })
      filterEquipmentSelect(form)
      syncVisitAddress()
      syncMode()
    },
    onSubmit: async (form) => {
      const status = value(form, 'status') || 'pending'
      const visit = status === 'scheduled'
      const payload = {
        client_id: value(form, 'client_id'),
        equipment_id: value(form, 'equipment_id'),
        status,
        priority: value(form, 'priority') || 'normal',
        received_at: fromInput(value(form, 'received_at')),
        promised_at: fromInput(value(form, 'promised_at')),
        visit_at: fromInput(value(form, 'visit_at')),
        symptoms: value(form, 'symptoms'),
        diagnosis: value(form, 'diagnosis'),
        work_performed: value(form, 'work_performed'),
        parts_needed: value(form, 'parts_needed'),
        estimated_cost: value(form, 'estimated_cost') === '' ? null : value(form, 'estimated_cost'),
        final_cost: value(form, 'final_cost') === '' ? null : value(form, 'final_cost'),
        warranty_days:
          value(form, 'warranty_days') === '' ? 0 : Number(value(form, 'warranty_days')),
        internal_notes: value(form, 'internal_notes'),
      }
      if (!payload.client_id || !payload.equipment_id || !payload.symptoms) {
        throw new Error('Cliente, equipo y falla informada son obligatorios.')
      }
      if (visit && !payload.visit_at) {
        throw new Error('Indicá la fecha y hora de la visita.')
      }
      const saved = editing
        ? await ctx.api.orders.update(order.id, payload)
        : await ctx.api.orders.create(payload)
      toast(editing ? 'Orden actualizada.' : `Orden ${saved?.ticket || ''} creada.`)
      onSaved?.(saved)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Repuesto usado en una orden                                                */
/* -------------------------------------------------------------------------- */

export function partModal(ctx, { order, inventory = [], onSaved } = {}) {
  const options = inventory.map(
    (item) =>
      `<option value="${esc(item.id)}" data-name="${esc(item.name)}" data-cost="${esc(
        num(item.cost),
      )}" data-stock="${esc(num(item.stock))}">${esc(item.name)}${
        item.sku ? ` · ${esc(item.sku)}` : ''
      } · stock ${esc(num(item.stock))}</option>`,
  )

  openModal({
    eyebrow: 'Repuesto',
    title: 'Agregar repuesto a la orden',
    subtitle: `Ticket ${order.ticket}. El stock se descuenta automáticamente.`,
    submitLabel: 'Agregar repuesto',
    body: formGrid(
      [
        `
        <label class="field field-wide">
          <span class="field-label">Repuesto del inventario</span>
          <select class="input select" name="item_id">
            <option value="">Usar descripción libre (sin descontar stock)</option>
            ${options.join('')}
          </select>
          <span class="field-hint">Si no está en el inventario, escribí la descripción abajo.</span>
        </label>`,
        field({
          label: 'Descripción',
          name: 'description',
          value: '',
          placeholder: 'Ej. Correa 4L',
          span: 2,
        }),
        field({
          label: 'Cantidad',
          name: 'quantity',
          type: 'number',
          value: 1,
          min: 0.01,
          step: '0.01',
          required: true,
          inputmode: 'decimal',
        }),
        field({
          label: 'Costo unitario',
          name: 'unit_cost',
          type: 'number',
          value: '',
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
          hint: `Moneda: ${ctx.session?.profile?.currency || 'ARS'}`,
        }),
      ].join(''),
      2,
    ),
    onMount: (card) => {
      const form = card.tagName === 'FORM' ? card : card.querySelector('form')
      if (!form) return
      const select = form.elements.namedItem('item_id')
      const description = form.elements.namedItem('description')
      const unitCost = form.elements.namedItem('unit_cost')

      const sync = () => {
        const option = select.selectedOptions[0]
        if (!select.value || !option) return
        if (!description.value.trim()) description.value = option.dataset.name || ''
        if (!unitCost.value) unitCost.value = option.dataset.cost || ''
      }

      select.addEventListener('change', sync)
    },
    onSubmit: async (form) => {
      const payload = {
        item_id: value(form, 'item_id') || null,
        description: value(form, 'description'),
        quantity: Number(value(form, 'quantity')) || 0,
        unit_cost: Number(value(form, 'unit_cost')) || 0,
      }
      if (!payload.item_id && !payload.description) {
        throw new Error('Elegí un repuesto del inventario o escribí una descripción.')
      }
      await ctx.api.orders.addPart(order.id, payload)
      toast('Repuesto agregado.')
      onSaved?.()
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Pago                                                                       */
/* -------------------------------------------------------------------------- */

export function paymentModal(ctx, { order, onSaved } = {}) {
  const balance = balanceOf(order)
  const currency = ctx.session?.profile?.currency || 'ARS'

  openModal({
    eyebrow: 'Pago',
    title: 'Registrar un pago',
    subtitle: `Ticket ${order.ticket}. Saldo actual: ${money(balance.balance, currency)}.`,
    submitLabel: 'Registrar pago',
    body: formGrid(
      [
        field({
          label: 'Monto',
          name: 'amount',
          type: 'number',
          value: balance.balance > 0 ? balance.balance : '',
          min: 0.01,
          step: '0.01',
          required: true,
          inputmode: 'decimal',
          hint: `Moneda: ${currency}`,
        }),
        selectField({
          label: 'Medio de pago',
          name: 'method',
          value: 'cash',
          options: PAYMENT_METHODS,
        }),
        field({
          label: 'Fecha y hora',
          name: 'paid_at',
          type: 'datetime-local',
          value: toDateTimeInput(new Date()),
        }),
        field({
          label: 'Nota',
          name: 'note',
          value: '',
          placeholder: 'Ej. Seña, saldo final…',
        }),
      ].join(''),
      2,
    ),
    onSubmit: async (form) => {
      const payload = {
        amount: Number(value(form, 'amount')) || 0,
        method: value(form, 'method') || 'cash',
        paid_at: fromInput(value(form, 'paid_at')) || new Date().toISOString(),
        note: value(form, 'note'),
      }
      if (payload.amount <= 0) throw new Error('El monto debe ser mayor a cero.')
      await ctx.api.orders.addPayment(order.id, payload)
      toast('Pago registrado.')
      onSaved?.()
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Tarea                                                                      */
/* -------------------------------------------------------------------------- */

export function taskModal(
  ctx,
  {
    task = null,
    clients = [],
    orders = [],
    defaultOrderId = '',
    defaultClientId = '',
    onSaved,
  } = {},
) {
  const editing = Boolean(task)

  openModal({
    eyebrow: editing ? 'Editar tarea' : 'Nueva tarea',
    title: editing ? 'Actualizar la tarea' : 'Agendar un pendiente',
    subtitle: 'Podés vincularla a una orden o a un cliente.',
    submitLabel: editing ? 'Guardar cambios' : 'Crear tarea',
    body: formGrid(
      [
        field({
          label: 'Título',
          name: 'title',
          value: task?.title || '',
          placeholder: 'Ej. Comprar termostato para la heladera de Roberto',
          required: true,
          span: 2,
        }),
        field({
          label: 'Fecha y hora',
          name: 'due_at',
          type: 'datetime-local',
          value: toDateTimeInput(task?.due_at || ''),
        }),
        selectField({
          label: 'Orden relacionada',
          name: 'order_id',
          value: task?.order_id || defaultOrderId || '',
          placeholder: 'Sin orden',
          options: orders.map((order) => ({
            value: order.id,
            label: `${order.ticket} · ${order.clients?.name || 'Sin cliente'}`,
          })),
        }),
        selectField({
          label: 'Cliente relacionado',
          name: 'client_id',
          value: task?.client_id || defaultClientId || '',
          placeholder: 'Sin cliente',
          options: clients.map((client) => ({ value: client.id, label: client.name })),
        }),
        textareaField({
          label: 'Detalles',
          name: 'details',
          value: task?.details || '',
          placeholder: 'Qué hay que hacer, a quién llamar, qué preguntar…',
          rows: 3,
        }),
      ].join(''),
      2,
    ),
    onSubmit: async (form) => {
      const payload = {
        title: value(form, 'title'),
        details: value(form, 'details'),
        due_at: fromInput(value(form, 'due_at')),
        order_id: value(form, 'order_id') || null,
        client_id: value(form, 'client_id') || null,
      }
      if (!payload.title) throw new Error('El título de la tarea es obligatorio.')
      const saved = editing
        ? await ctx.api.tasks.update(task.id, payload)
        : await ctx.api.tasks.create(payload)
      toast(editing ? 'Tarea actualizada.' : 'Tarea creada.')
      onSaved?.(saved)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Inventario                                                                 */
/* -------------------------------------------------------------------------- */

export function inventoryModal(ctx, { item = null, onSaved } = {}) {
  const editing = Boolean(item)
  const currency = ctx.session?.profile?.currency || 'ARS'

  openModal({
    eyebrow: editing ? 'Editar repuesto' : 'Nuevo repuesto',
    title: editing ? item.name : 'Cargar un repuesto',
    subtitle: 'Controlá stock, costo y precio de venta.',
    submitLabel: editing ? 'Guardar cambios' : 'Crear repuesto',
    body: formGrid(
      [
        field({
          label: 'Nombre',
          name: 'name',
          value: item?.name || '',
          placeholder: 'Ej. Capacitor 450 V 25 µF',
          required: true,
          span: 2,
        }),
        field({
          label: 'Código / SKU',
          name: 'sku',
          value: item?.sku || '',
          placeholder: 'CAP-25',
        }),
        field({
          label: 'Proveedor',
          name: 'supplier',
          value: item?.supplier || '',
          placeholder: 'Electro Repuestos',
        }),
        field({
          label: 'Stock actual',
          name: 'stock',
          type: 'number',
          value: item?.stock ?? 0,
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
        }),
        field({
          label: 'Stock mínimo',
          name: 'min_stock',
          type: 'number',
          value: item?.min_stock ?? 0,
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
          hint: 'Te avisamos cuando el stock llega a este número.',
        }),
        field({
          label: 'Costo',
          name: 'cost',
          type: 'number',
          value: item?.cost ?? 0,
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
          hint: `Moneda: ${currency}`,
        }),
        field({
          label: 'Precio de venta',
          name: 'price',
          type: 'number',
          value: item?.price ?? 0,
          min: 0,
          step: '0.01',
          inputmode: 'decimal',
        }),
        textareaField({
          label: 'Notas',
          name: 'notes',
          value: item?.notes || '',
          placeholder: 'Compatibilidades, ubicación en el taller…',
          rows: 2,
        }),
      ].join(''),
      2,
    ),
    onSubmit: async (form) => {
      const payload = {
        name: value(form, 'name'),
        sku: value(form, 'sku'),
        supplier: value(form, 'supplier'),
        stock: Number(value(form, 'stock')) || 0,
        min_stock: Number(value(form, 'min_stock')) || 0,
        cost: Number(value(form, 'cost')) || 0,
        price: Number(value(form, 'price')) || 0,
        notes: value(form, 'notes'),
      }
      if (!payload.name) throw new Error('El nombre del repuesto es obligatorio.')
      const saved = editing
        ? await ctx.api.inventory.update(item.id, payload)
        : await ctx.api.inventory.create(payload)
      toast(editing ? 'Repuesto actualizado.' : 'Repuesto creado.')
      onSaved?.(saved)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Aviso cuando faltan datos base                                             */
/* -------------------------------------------------------------------------- */

export function missingSetupModal() {
  const body = `
    ${alertBlock({
      tone: 'info',
      title: 'Antes de crear una orden',
      text: 'Necesitás tener al menos un cliente y un equipo cargado. Podés crearlos ahora mismo en dos pasos.',
    })}
    <ol class="setup-steps">
      <li><strong>1.</strong> Cargá el cliente con su teléfono.</li>
      <li><strong>2.</strong> Cargá el equipo y asignalo a ese cliente.</li>
      <li><strong>3.</strong> Volvé a crear la orden de trabajo.</li>
    </ol>
    <p class="form-note">Después de cargar los datos, la orden se abre con el equipo ya seleccionado.</p>`

  openModal({
    eyebrow: 'Primeros pasos',
    title: 'Falta cargar datos',
    body,
    submitLabel: 'Ir a clientes',
    onSubmit: () => {
      window.location.hash = '#/clientes'
    },
  })
}
