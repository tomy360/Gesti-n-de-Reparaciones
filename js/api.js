/**
 * API de Supabase.
 * Expone la misma interfaz que api-demo.js para que las vistas no sepan
 * si están trabajando contra la nube o contra el modo demostración.
 */
import { CONFIG } from './config.js'
import { createDemoApi } from './api-demo.js'

const ORDER_SELECT = `
  *,
  clients:clients!work_orders_client_fk ( name, phone, address ),
  equipment:equipment!work_orders_equipment_fkey ( label, type, brand, model, serial_number ),
  payments ( * ),
  order_parts ( *, inventory_items:inventory_items!order_parts_item_id_fkey ( name ) )
`

const TASK_SELECT = `
  *,
  clients:clients!tasks_client_id_fkey ( name ),
  work_orders:work_orders!tasks_order_id_fkey ( ticket )
`

const EQUIPMENT_SELECT = `
  *,
  clients:clients!equipment_client_id_fkey ( name, phone )
`

const fail = (message) => {
  throw new Error(message)
}

const messageFor = (error, fallback = 'Ocurrió un error inesperado.') => {
  if (!error) return fallback
  const code = error.code
  if (code === '23505') {
    if (/profiles_username_unique|profiles/i.test(error.message || '')) {
      return 'Ese nombre de usuario ya está en uso. Probá con otro.'
    }
    return 'Ya existe un registro con esos datos.'
  }
  if (code === '23503') {
    return 'No se puede completar: el registro tiene datos relacionados. Revisá las órdenes y equipos asociados.'
  }
  if (code === '23514') {
    return 'Alguno de los valores no es válido. Revisá montos, cantidades y fechas.'
  }
  if (code === '42501') {
    return 'No tenés permisos para realizar esta acción.'
  }
  if (code === 'PGRST116') {
    return 'No se encontró el registro solicitado.'
  }
  const message = String(error.message || '')
  if (/Failed to fetch|NetworkError|network/i.test(message)) {
    return 'No se pudo conectar con el servidor. Revisá tu conexión a internet.'
  }
  if (/duplicate key/i.test(message)) {
    return 'Ese registro ya existe.'
  }
  return message || fallback
}

const cleanText = (value) => {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

const nullableText = (value) => {
  const text = cleanText(value)
  return text === '' ? null : text
}

const nullableNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const nullableDate = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const pick = (source, keys) => {
  const result = {}
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) result[key] = source[key]
  }
  return result
}

/* -------------------------------------------------------------------------- */
/* Implementación Supabase                                                    */
/* -------------------------------------------------------------------------- */

function createSupabaseApi() {
  if (!window.supabase?.createClient) {
    fail('No se pudo cargar el cliente de Supabase. Recargá la página.')
  }

  const client = window.supabase.createClient(
    CONFIG.supabaseUrl.trim(),
    CONFIG.supabaseAnonKey.trim(),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'fijo_taller_session',
      },
    },
  )

  let currentUser = null

  const loadProfile = async (user) => {
    if (!user) return null
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (error) fail(messageFor(error, 'No se pudo cargar el perfil del taller.'))
    if (!data) {
      fail(
        'El usuario existe pero no tiene perfil de taller. Ejecutá de nuevo "node scripts/setup.mjs" o revisá sql/schema.sql.',
      )
    }
    return data
  }

  const buildSession = async (user) => {
    if (!user) return null
    currentUser = user
    const profile = await loadProfile(user)
    return { user: { id: user.id, email: user.email }, profile }
  }

  const requireSession = () => {
    if (!currentUser) fail('Tu sesión venció. Volvé a iniciar sesión.')
  }

  const getOrder = async (id) => {
    const { data, error } = await client
      .from('work_orders')
      .select(ORDER_SELECT)
      .eq('id', id)
      .maybeSingle()
    if (error) fail(messageFor(error, 'No se pudo cargar la orden.'))
    return data
  }

  const api = {
    mode: 'supabase',

    auth: {
      async getSession() {
        const { data, error } = await client.auth.getSession()
        if (error) return null
        return buildSession(data.session?.user || null)
      },

      async login(username, password) {
        const cleanUsername = cleanText(username).toLowerCase()
        if (!cleanUsername) fail('Ingresá tu nombre de usuario.')
        if (!password) fail('Ingresá tu clave.')

        const { data: email, error: lookupError } = await client.rpc('login_email', {
          p_username: cleanUsername,
        })
        if (lookupError) {
          fail(messageFor(lookupError, 'No se pudo verificar el usuario.'))
        }
        if (!email) fail('Usuario o clave incorrectos.')

        const { data, error } = await client.auth.signInWithPassword({
          email,
          password,
        })
        if (error || !data?.user) {
          fail('Usuario o clave incorrectos.')
        }
        return buildSession(data.user)
      },

      async logout() {
        currentUser = null
        await client.auth.signOut()
      },

      onChange(callback) {
        const { data } = client.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_OUT') {
            currentUser = null
            callback?.(event, null)
          }
        })
        return () => data?.subscription?.unsubscribe?.()
      },

      async updateCredentials({ currentPassword, username, newPassword }) {
        requireSession()
        if (!currentPassword) fail('Ingresá tu clave actual para confirmar los cambios.')

        const cleanUsername = cleanText(username).toLowerCase()
        if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
          fail(
            'El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo.',
          )
        }
        if (newPassword && newPassword.length < 6) {
          fail('La nueva clave debe tener al menos 6 caracteres.')
        }

        const email = currentUser?.email
        if (!email) fail('No se pudo verificar la sesión actual.')

        const { error: verifyError } = await client.auth.signInWithPassword({
          email,
          password: currentPassword,
        })
        if (verifyError) fail('La clave actual no es correcta.')

        const { data: updatedProfile, error: profileError } = await client
          .from('profiles')
          .update({ username: cleanUsername })
          .eq('id', currentUser.id)
          .select('*')
          .single()
        if (profileError) {
          fail(messageFor(profileError, 'No se pudo actualizar el nombre de usuario.'))
        }

        if (newPassword) {
          const { error: passwordError } = await client.auth.updateUser({
            password: newPassword,
          })
          if (passwordError) {
            fail(messageFor(passwordError, 'No se pudo actualizar la clave.'))
          }
        }

        return updatedProfile
      },
    },

    async updateProfile(patch) {
      requireSession()
      const allowed = pick(patch, [
        'full_name',
        'workshop_name',
        'phone',
        'address',
        'currency',
        'ticket_prefix',
        'default_warranty_days',
        'whatsapp_template',
      ])

      if (allowed.full_name !== undefined) allowed.full_name = cleanText(allowed.full_name)
      if (allowed.workshop_name !== undefined) {
        allowed.workshop_name = cleanText(allowed.workshop_name) || 'Fijo Taller'
      }
      if (allowed.phone !== undefined) allowed.phone = nullableText(allowed.phone)
      if (allowed.address !== undefined) allowed.address = nullableText(allowed.address)
      if (allowed.currency !== undefined) {
        allowed.currency = cleanText(allowed.currency).toUpperCase() || 'ARS'
      }
      if (allowed.ticket_prefix !== undefined) {
        allowed.ticket_prefix =
          cleanText(allowed.ticket_prefix).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) ||
          'OT'
      }
      if (allowed.default_warranty_days !== undefined) {
        const days = Number(allowed.default_warranty_days)
        allowed.default_warranty_days = Math.max(0, Math.min(3650, Number.isFinite(days) ? days : 0))
      }
      if (allowed.whatsapp_template !== undefined) {
        allowed.whatsapp_template = cleanText(allowed.whatsapp_template)
      }

      const { data, error } = await client
        .from('profiles')
        .update(allowed)
        .eq('id', currentUser.id)
        .select('*')
        .single()
      if (error) fail(messageFor(error, 'No se pudo guardar la configuración.'))
      return data
    },

    clients: {
      async list() {
        requireSession()
        const { data, error } = await client
          .from('clients')
          .select('*')
          .order('name', { ascending: true })
        if (error) fail(messageFor(error, 'No se pudieron cargar los clientes.'))
        return data || []
      },

      async create(payload) {
        requireSession()
        const record = {
          name: cleanText(payload.name),
          phone: cleanText(payload.phone),
          email: nullableText(payload.email),
          address: nullableText(payload.address),
          neighborhood: nullableText(payload.neighborhood),
          province: nullableText(payload.province),
          preferred_contact: payload.preferred_contact || 'whatsapp',
          notes: nullableText(payload.notes),
        }
        if (!record.name || !record.phone) {
          fail('El nombre y el teléfono son obligatorios.')
        }
        if (!record.province) {
          fail('Elegí la provincia del cliente.')
        }
        const { data, error } = await client.from('clients').insert(record).select('*').single()
        if (error) fail(messageFor(error, 'No se pudo crear el cliente.'))
        return data
      },

      async update(id, payload) {
        requireSession()
        const record = pick(payload, [
          'name',
          'phone',
          'email',
          'address',
          'neighborhood',
          'province',
          'preferred_contact',
          'notes',
        ])
        if (record.name !== undefined) record.name = cleanText(record.name)
        if (record.phone !== undefined) record.phone = cleanText(record.phone)
        if (record.email !== undefined) record.email = nullableText(record.email)
        if (record.address !== undefined) record.address = nullableText(record.address)
        if (record.neighborhood !== undefined) {
          record.neighborhood = nullableText(record.neighborhood)
        }
        if (record.province !== undefined) record.province = nullableText(record.province)
        if (record.notes !== undefined) record.notes = nullableText(record.notes)

        const { data, error } = await client
          .from('clients')
          .update(record)
          .eq('id', id)
          .select('*')
          .single()
        if (error) fail(messageFor(error, 'No se pudo actualizar el cliente.'))
        return data
      },

      async remove(id) {
        requireSession()
        const { error } = await client.from('clients').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar el cliente.'))
      },
    },

    equipment: {
      async list() {
        requireSession()
        const { data, error } = await client
          .from('equipment')
          .select(EQUIPMENT_SELECT)
          .order('label', { ascending: true })
        if (error) fail(messageFor(error, 'No se pudieron cargar los equipos.'))
        return data || []
      },

      async create(payload) {
        requireSession()
        const record = {
          client_id: payload.client_id,
          type: payload.type || 'other',
          label: cleanText(payload.label),
          brand: cleanText(payload.brand),
          model: nullableText(payload.model),
          serial_number: nullableText(payload.serial_number),
          location: nullableText(payload.location),
          notes: nullableText(payload.notes),
        }
        if (!record.client_id || !record.label || !record.brand) {
          fail('Cliente, identificación y marca son obligatorios.')
        }
        const { data, error } = await client.from('equipment').insert(record).select('*').single()
        if (error) fail(messageFor(error, 'No se pudo crear el equipo.'))
        return data
      },

      async update(id, payload) {
        requireSession()
        const record = pick(payload, [
          'client_id',
          'type',
          'label',
          'brand',
          'model',
          'serial_number',
          'location',
          'notes',
        ])
        if (record.label !== undefined) record.label = cleanText(record.label)
        if (record.brand !== undefined) record.brand = cleanText(record.brand)
        if (record.model !== undefined) record.model = nullableText(record.model)
        if (record.serial_number !== undefined) {
          record.serial_number = nullableText(record.serial_number)
        }
        if (record.location !== undefined) record.location = nullableText(record.location)
        if (record.notes !== undefined) record.notes = nullableText(record.notes)

        const { data, error } = await client
          .from('equipment')
          .update(record)
          .eq('id', id)
          .select('*')
          .single()
        if (error) fail(messageFor(error, 'No se pudo actualizar el equipo.'))
        return data
      },

      async remove(id) {
        requireSession()
        const { error } = await client.from('equipment').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar el equipo.'))
      },
    },

    orders: {
      async list() {
        requireSession()
        const { data, error } = await client
          .from('work_orders')
          .select(ORDER_SELECT)
          .order('created_at', { ascending: false })
        if (error) fail(messageFor(error, 'No se pudieron cargar las órdenes.'))
        return data || []
      },

      async get(id) {
        requireSession()
        return getOrder(id)
      },

      async create(payload) {
        requireSession()
        const record = {
          client_id: payload.client_id,
          equipment_id: payload.equipment_id,
          status: payload.status || 'pending',
          priority: payload.priority || 'normal',
          received_at: nullableDate(payload.received_at),
          promised_at: nullableDate(payload.promised_at),
          visit_at: nullableDate(payload.visit_at),
          symptoms: cleanText(payload.symptoms),
          diagnosis: nullableText(payload.diagnosis),
          work_performed: nullableText(payload.work_performed),
          parts_needed: nullableText(payload.parts_needed),
          estimated_cost: nullableNumber(payload.estimated_cost),
          final_cost: nullableNumber(payload.final_cost),
          warranty_days:
            payload.warranty_days === undefined || payload.warranty_days === ''
              ? 90
              : Number(payload.warranty_days),
          internal_notes: nullableText(payload.internal_notes),
        }
        if (!record.client_id || !record.equipment_id || !record.symptoms) {
          fail('Cliente, equipo y falla informada son obligatorios.')
        }

        const { data, error } = await client
          .from('work_orders')
          .insert(record)
          .select('id')
          .single()
        if (error) fail(messageFor(error, 'No se pudo crear la orden.'))
        return getOrder(data.id)
      },

      async update(id, payload) {
        requireSession()
        const record = pick(payload, [
          'client_id',
          'equipment_id',
          'status',
          'priority',
          'received_at',
          'promised_at',
          'visit_at',
          'delivered_at',
          'symptoms',
          'diagnosis',
          'work_performed',
          'parts_needed',
          'estimated_cost',
          'final_cost',
          'warranty_days',
          'internal_notes',
        ])

        if (record.received_at !== undefined) record.received_at = nullableDate(record.received_at)
        if (record.promised_at !== undefined) record.promised_at = nullableDate(record.promised_at)
        if (record.visit_at !== undefined) record.visit_at = nullableDate(record.visit_at)
        if (record.delivered_at !== undefined) record.delivered_at = nullableDate(record.delivered_at)
        if (record.symptoms !== undefined) record.symptoms = cleanText(record.symptoms)
        if (record.diagnosis !== undefined) record.diagnosis = nullableText(record.diagnosis)
        if (record.work_performed !== undefined) {
          record.work_performed = nullableText(record.work_performed)
        }
        if (record.parts_needed !== undefined) {
          record.parts_needed = nullableText(record.parts_needed)
        }
        if (record.estimated_cost !== undefined) {
          record.estimated_cost = nullableNumber(record.estimated_cost)
        }
        if (record.final_cost !== undefined) record.final_cost = nullableNumber(record.final_cost)
        if (record.warranty_days !== undefined) {
          record.warranty_days = Number(record.warranty_days) || 0
        }
        if (record.internal_notes !== undefined) {
          record.internal_notes = nullableText(record.internal_notes)
        }

        const { data, error } = await client
          .from('work_orders')
          .update(record)
          .eq('id', id)
          .select('*')
          .single()
        if (error) fail(messageFor(error, 'No se pudo actualizar la orden.'))
        if (data.status === 'delivered' && !data.delivered_at) {
          const { error: deliveryError } = await client
            .from('work_orders')
            .update({ delivered_at: new Date().toISOString() })
            .eq('id', id)
          if (!deliveryError) return getOrder(id)
        }
        return getOrder(id)
      },

      async remove(id) {
        requireSession()
        const { error } = await client.from('work_orders').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar la orden.'))
      },

      async addPart(orderId, payload) {
        requireSession()
        const quantity = Number(payload.quantity)
        if (!Number.isFinite(quantity) || quantity <= 0) {
          fail('La cantidad debe ser mayor a cero.')
        }

        const record = {
          order_id: orderId,
          item_id: payload.item_id || null,
          description: cleanText(payload.description),
          quantity,
          unit_cost: Number(payload.unit_cost) || 0,
        }

        if (record.item_id) {
          const { data: item, error: itemError } = await client
            .from('inventory_items')
            .select('name, stock, cost')
            .eq('id', record.item_id)
            .maybeSingle()
          if (itemError) fail(messageFor(itemError, 'No se pudo verificar el repuesto.'))
          if (!item) fail('El repuesto seleccionado no existe.')
          if (Number(item.stock) < quantity) {
            fail(`Stock insuficiente: quedan ${item.stock} unidades de ${item.name}.`)
          }
          if (!record.description) record.description = item.name
          if (!record.unit_cost) record.unit_cost = Number(item.cost) || 0
        }

        if (!record.description) fail('Indicá el repuesto o una descripción.')

        const { error } = await client.from('order_parts').insert(record)
        if (error) fail(messageFor(error, 'No se pudo agregar el repuesto.'))
      },

      async removePart(id) {
        requireSession()
        const { error } = await client.from('order_parts').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo quitar el repuesto.'))
      },

      async addPayment(orderId, payload) {
        requireSession()
        const amount = Number(payload.amount)
        if (!Number.isFinite(amount) || amount <= 0) {
          fail('El monto debe ser mayor a cero.')
        }
        const record = {
          order_id: orderId,
          amount,
          method: payload.method || 'cash',
          paid_at: nullableDate(payload.paid_at) || new Date().toISOString(),
          note: nullableText(payload.note),
        }
        const { error } = await client.from('payments').insert(record)
        if (error) fail(messageFor(error, 'No se pudo registrar el pago.'))
      },

      async removePayment(id) {
        requireSession()
        const { error } = await client.from('payments').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar el pago.'))
      },
    },

    inventory: {
      async list() {
        requireSession()
        const { data, error } = await client
          .from('inventory_items')
          .select('*')
          .order('name', { ascending: true })
        if (error) fail(messageFor(error, 'No se pudo cargar el inventario.'))
        return data || []
      },

      async create(payload) {
        requireSession()
        const record = {
          name: cleanText(payload.name),
          sku: nullableText(payload.sku),
          stock: Number(payload.stock) || 0,
          min_stock: Number(payload.min_stock) || 0,
          cost: Number(payload.cost) || 0,
          price: Number(payload.price) || 0,
          supplier: nullableText(payload.supplier),
          notes: nullableText(payload.notes),
        }
        if (!record.name) fail('El nombre del repuesto es obligatorio.')
        const { data, error } = await client
          .from('inventory_items')
          .insert(record)
          .select('*')
          .single()
        if (error) fail(messageFor(error, 'No se pudo crear el repuesto.'))
        return data
      },

      async update(id, payload) {
        requireSession()
        const record = pick(payload, [
          'name',
          'sku',
          'stock',
          'min_stock',
          'cost',
          'price',
          'supplier',
          'notes',
        ])
        if (record.name !== undefined) record.name = cleanText(record.name)
        if (record.sku !== undefined) record.sku = nullableText(record.sku)
        if (record.supplier !== undefined) record.supplier = nullableText(record.supplier)
        if (record.notes !== undefined) record.notes = nullableText(record.notes)
        for (const key of ['stock', 'min_stock', 'cost', 'price']) {
          if (record[key] !== undefined) {
            record[key] = Number(record[key]) || 0
          }
        }
        if (record.stock !== undefined && record.stock < 0) {
          fail('El stock no puede ser negativo.')
        }
        const { data, error } = await client
          .from('inventory_items')
          .update(record)
          .eq('id', id)
          .select('*')
          .single()
        if (error) fail(messageFor(error, 'No se pudo actualizar el repuesto.'))
        return data
      },

      async remove(id) {
        requireSession()
        const { error } = await client.from('inventory_items').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar el repuesto.'))
      },
    },

    tasks: {
      async list() {
        requireSession()
        const { data, error } = await client
          .from('tasks')
          .select(TASK_SELECT)
          .order('done', { ascending: true })
          .order('due_at', { ascending: true, nullsFirst: false })
        if (error) fail(messageFor(error, 'No se pudieron cargar las tareas.'))
        return data || []
      },

      async create(payload) {
        requireSession()
        const record = {
          title: cleanText(payload.title),
          details: nullableText(payload.details),
          due_at: nullableDate(payload.due_at),
          done: Boolean(payload.done),
          done_at: payload.done ? new Date().toISOString() : null,
          order_id: payload.order_id || null,
          client_id: payload.client_id || null,
        }
        if (!record.title) fail('El título de la tarea es obligatorio.')
        const { data, error } = await client
          .from('tasks')
          .insert(record)
          .select(TASK_SELECT)
          .single()
        if (error) fail(messageFor(error, 'No se pudo crear la tarea.'))
        return data
      },

      async update(id, payload) {
        requireSession()
        const record = pick(payload, [
          'title',
          'details',
          'due_at',
          'done',
          'order_id',
          'client_id',
        ])
        if (record.title !== undefined) record.title = cleanText(record.title)
        if (record.details !== undefined) record.details = nullableText(record.details)
        if (record.due_at !== undefined) record.due_at = nullableDate(record.due_at)
        if (record.order_id !== undefined) record.order_id = record.order_id || null
        if (record.client_id !== undefined) record.client_id = record.client_id || null
        if (record.done !== undefined) {
          record.done = Boolean(record.done)
          record.done_at = record.done ? new Date().toISOString() : null
        }

        const { data, error } = await client
          .from('tasks')
          .update(record)
          .eq('id', id)
          .select(TASK_SELECT)
          .single()
        if (error) fail(messageFor(error, 'No se pudo actualizar la tarea.'))
        return data
      },

      async remove(id) {
        requireSession()
        const { error } = await client.from('tasks').delete().eq('id', id)
        if (error) fail(messageFor(error, 'No se pudo eliminar la tarea.'))
      },
    },

    async exportAll() {
      requireSession()
      const [clients, equipment, work_orders, inventory_items, order_parts, payments, tasks] =
        await Promise.all([
          client.from('clients').select('*').order('name'),
          client.from('equipment').select('*').order('label'),
          client.from('work_orders').select('*').order('created_at'),
          client.from('inventory_items').select('*').order('name'),
          client.from('order_parts').select('*'),
          client.from('payments').select('*'),
          client.from('tasks').select('*').order('due_at'),
        ])

      const failure = [clients, equipment, work_orders, inventory_items, order_parts, payments, tasks].find(
        (result) => result.error,
      )
      if (failure?.error) fail(messageFor(failure.error, 'No se pudieron exportar los datos.'))

      const { data: profile } = await client
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle()

      return {
        exported_at: new Date().toISOString(),
        mode: 'supabase',
        profile,
        clients: clients.data || [],
        equipment: equipment.data || [],
        work_orders: work_orders.data || [],
        inventory_items: inventory_items.data || [],
        order_parts: order_parts.data || [],
        payments: payments.data || [],
        tasks: tasks.data || [],
      }
    },
  }

  return api
}

/* -------------------------------------------------------------------------- */
/* Fábrica                                                                    */
/* -------------------------------------------------------------------------- */

export function createApi({ forceDemo = false } = {}) {
  if (forceDemo) return createDemoApi()
  return createSupabaseApi()
}
