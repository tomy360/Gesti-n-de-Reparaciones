/**
 * Backend de demostración.
 * Guarda todo en localStorage para poder probar la app sin Supabase.
 * NO se usa cuando js/config.js tiene URL + anon key.
 */
import { DEMO_CREDENTIALS } from './constants.js'
import { num, uid } from './utils.js'

const STATE_KEY = 'fijo_taller_demo_v2'
const SESSION_KEY = 'fijo_taller_demo_session_v1'
const CREDENTIALS_KEY = 'fijo_taller_demo_credentials_v1'

const delay = (ms = 110) => new Promise((resolve) => setTimeout(resolve, ms))

const at = (dayOffset, hour = 10, minute = 0) => {
  const date = new Date()
  date.setDate(date.getDate() + dayOffset)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

const pad = (value) => String(value).padStart(2, '0')

const ticketFor = (iso, suffix) => {
  const date = new Date(iso)
  return `OT-${String(date.getFullYear()).slice(-2)}${pad(date.getMonth() + 1)}${pad(
    date.getDate(),
  )}-${suffix}`
}

const fail = (message) => {
  throw new Error(message)
}

const sanitizeUsername = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')

/* -------------------------------------------------------------------------- */
/* Datos de ejemplo                                                            */
/* -------------------------------------------------------------------------- */

function seed() {
  const clientMarta = 'cl-marta'
  const clientCarlos = 'cl-carlos'
  const clientLucia = 'cl-lucia'
  const clientRoberto = 'cl-roberto'
  const clientAna = 'cl-ana'
  const clientLaundry = 'cl-laundry'

  const eqLavMarta = 'eq-lav-marta'
  const eqHelMarta = 'eq-hel-marta'
  const eqAireCarlos = 'eq-aire-carlos'
  const eqLavLucia = 'eq-lav-lucia'
  const eqHelRoberto = 'eq-hel-roberto'
  const eqAireRoberto = 'eq-aire-roberto'
  const eqLavAna = 'eq-lav-ana'
  const eqLavLaundry = 'eq-lav-laundry'
  const eqHelLaundry = 'eq-hel-laundry'

  const invCorrea = 'inv-correa'
  const invCapacitor = 'inv-capacitor'
  const invTermostato = 'inv-termostato'
  const invGas = 'inv-gas'
  const invPlato = 'inv-plato'
  const invCapAire = 'inv-cap-aire'

  const createdAt = at(-150, 9)

  const clients = [
    {
      id: clientMarta,
      name: 'Marta Gómez',
      phone: '11 5555-1234',
      email: 'marta.gomez@mail.com',
      address: 'Av. Rivadavia 4820, 3º B',
      neighborhood: 'Caballito',
      province: 'Ciudad Autónoma de Buenos Aires',
      preferred_contact: 'whatsapp',
      notes: 'Dejar aviso en portería. Prefiere que la contacten por WhatsApp.',
      created_at: createdAt,
      updated_at: at(-3),
    },
    {
      id: clientCarlos,
      name: 'Carlos Ferreyra',
      phone: '11 4444-8899',
      email: 'carlos.ferreyra@mail.com',
      address: 'Monroe 1520',
      neighborhood: 'Belgrano',
      province: 'Ciudad Autónoma de Buenos Aires',
      preferred_contact: 'call',
      notes: 'Trabaja de día: llamar después de las 18.',
      created_at: at(-98, 11),
      updated_at: at(-5),
    },
    {
      id: clientLucia,
      name: 'Lucía Benítez',
      phone: '11 6666-2211',
      email: 'lucia.benitez@mail.com',
      address: 'Mitre 780',
      neighborhood: 'San Miguel',
      province: 'Buenos Aires',
      preferred_contact: 'whatsapp',
      notes: 'Cliente del barrio. Siempre paga por transferencia.',
      created_at: at(-80, 15),
      updated_at: at(-1),
    },
    {
      id: clientRoberto,
      name: 'Roberto Salas',
      phone: '11 3333-7788',
      email: '',
      address: 'Loria 210',
      neighborhood: 'Balvanera',
      province: 'Ciudad Autónoma de Buenos Aires',
      preferred_contact: 'whatsapp',
      notes: 'Tiene dos equipos en el domicilio.',
      created_at: at(-64, 10),
      updated_at: at(-2),
    },
    {
      id: clientAna,
      name: 'Ana Duarte',
      phone: '11 5555-9090',
      email: 'ana.duarte@mail.com',
      address: 'Av. La Plata 1650',
      neighborhood: 'Boedo',
      province: 'Ciudad Autónoma de Buenos Aires',
      preferred_contact: 'whatsapp',
      notes: '',
      created_at: at(-40, 12),
      updated_at: at(-1),
    },
    {
      id: clientLaundry,
      name: 'Lavadero El Sol',
      phone: '11 2222-3344',
      email: 'administracion@lavaderoelsol.com',
      address: 'Av. Directorio 3200',
      neighborhood: 'Parque Patricios',
      province: 'Ciudad Autónoma de Buenos Aires',
      preferred_contact: 'call',
      notes: 'Cliente comercial. Facturar a nombre de Lavadero El Sol SRL.',
      created_at: at(-210, 9),
      updated_at: at(-2),
    },
  ]

  const equipment = [
    {
      id: eqLavMarta,
      client_id: clientMarta,
      type: 'washing_machine',
      label: 'Lavarropas del lavadero',
      brand: 'Samsung',
      model: 'EcoBubble 8 kg',
      serial_number: 'SM-883421',
      location: 'Lavadero',
      notes: 'Uso diario, familia de 4.',
      created_at: at(-120, 10),
      updated_at: at(-3),
    },
    {
      id: eqHelMarta,
      client_id: clientMarta,
      type: 'refrigerator',
      label: 'Heladera de cocina',
      brand: 'Whirlpool',
      model: '340 L No Frost',
      serial_number: 'WP-221190',
      location: 'Cocina',
      notes: '',
      created_at: at(-115, 10),
      updated_at: at(-20),
    },
    {
      id: eqAireCarlos,
      client_id: clientCarlos,
      type: 'air_conditioner',
      label: 'Split del living',
      brand: 'Surrey',
      model: '3500 W frío/calor',
      serial_number: 'SU-551023',
      location: 'Living',
      notes: 'Instalado en 2023.',
      created_at: at(-90, 16),
      updated_at: at(-5),
    },
    {
      id: eqLavLucia,
      client_id: clientLucia,
      type: 'washing_machine',
      label: 'Lavarropas Drean',
      brand: 'Drean',
      model: 'Next 7 kg',
      serial_number: 'DR-77410',
      location: 'Patio',
      notes: '',
      created_at: at(-70, 11),
      updated_at: at(-1),
    },
    {
      id: eqHelRoberto,
      client_id: clientRoberto,
      type: 'refrigerator',
      label: 'Heladera Patrick',
      brand: 'Patrick',
      model: '290 L',
      serial_number: 'PT-99821',
      location: 'Cocina',
      notes: 'Equipo con más de 12 años.',
      created_at: at(-60, 10),
      updated_at: at(-2),
    },
    {
      id: eqAireRoberto,
      client_id: clientRoberto,
      type: 'air_conditioner',
      label: 'Aire de ventana',
      brand: 'Philco',
      model: '2200 W',
      serial_number: 'PH-11882',
      location: 'Dormitorio',
      notes: '',
      created_at: at(-58, 10),
      updated_at: at(-4),
    },
    {
      id: eqLavAna,
      client_id: clientAna,
      type: 'washing_machine',
      label: 'Lavarropas Whirlpool',
      brand: 'Whirlpool',
      model: '6 kg',
      serial_number: 'WP-66120',
      location: 'Baño',
      notes: '',
      created_at: at(-35, 9),
      updated_at: at(-1),
    },
    {
      id: eqLavLaundry,
      client_id: clientLaundry,
      type: 'washing_machine',
      label: 'Lavarropas industrial 1',
      brand: 'Speed Queen',
      model: 'SC30',
      serial_number: 'SQ-30012',
      location: 'Sala de lavado',
      notes: 'Equipo de alto uso. Requiere repuestos originales.',
      created_at: at(-200, 9),
      updated_at: at(-2),
    },
    {
      id: eqHelLaundry,
      client_id: clientLaundry,
      type: 'refrigerator',
      label: 'Heladera exhibidora',
      brand: 'Fricom',
      model: 'Exhibidora 500 L',
      serial_number: 'FR-50077',
      location: 'Recepción',
      notes: '',
      created_at: at(-190, 9),
      updated_at: at(-2),
    },
  ]

  const inventory_items = [
    {
      id: invCapacitor,
      name: 'Capacitor 450 V 25 µF',
      sku: 'CAP-25',
      stock: 6,
      min_stock: 2,
      cost: 3200,
      price: 7800,
      supplier: 'Electro Repuestos',
      notes: 'Para lavarropas y bombas.',
      created_at: at(-90, 9),
      updated_at: at(-4),
    },
    {
      id: invCorrea,
      name: 'Correa lavarropas 4L',
      sku: 'COR-4L',
      stock: 3,
      min_stock: 2,
      cost: 4500,
      price: 9500,
      supplier: 'Distribuidora Norte',
      notes: '',
      created_at: at(-90, 9),
      updated_at: at(-3),
    },
    {
      id: invTermostato,
      name: 'Termostato heladera',
      sku: 'TER-H',
      stock: 1,
      min_stock: 2,
      cost: 8900,
      price: 16500,
      supplier: 'Frío Sur',
      notes: 'Compatible con Patrick y Whirlpool.',
      created_at: at(-70, 9),
      updated_at: at(-1),
    },
    {
      id: invGas,
      name: 'Gas R134a 1 kg',
      sku: 'GAS-134',
      stock: 4,
      min_stock: 1,
      cost: 12000,
      price: 22000,
      supplier: 'Frío Sur',
      notes: '',
      created_at: at(-70, 9),
      updated_at: at(-1),
    },
    {
      id: invPlato,
      name: 'Plato lavarropas universal',
      sku: 'PLA-U',
      stock: 8,
      min_stock: 3,
      cost: 6200,
      price: 13000,
      supplier: 'Distribuidora Norte',
      notes: '',
      created_at: at(-60, 9),
      updated_at: at(-8),
    },
    {
      id: invCapAire,
      name: 'Capacitor aire 35 µF',
      sku: 'CAP-35',
      stock: 2,
      min_stock: 2,
      cost: 5400,
      price: 11500,
      supplier: 'Clima Parts',
      notes: '',
      created_at: at(-50, 9),
      updated_at: at(-6),
    },
  ]

  const received1 = at(-3, 9, 30)
  const received2 = at(-2, 11)
  const received3 = at(-1, 15)
  const received4 = at(-4, 10)
  const received5 = at(-3, 16, 20)
  const received6 = at(-1, 12, 40)
  const received7 = at(-10, 9)
  const received8 = at(-6, 10, 15)
  const received9 = at(-2, 14)
  const received10 = at(-6, 11, 30)

  const work_orders = [
    {
      id: 'ot-1',
      ticket: ticketFor(received1, 'A1B2'),
      client_id: clientMarta,
      equipment_id: eqLavMarta,
      status: 'repairing',
      priority: 'urgent',
      received_at: received1,
      promised_at: at(1, 15),
      delivered_at: null,
      symptoms: 'No centrifuga y hace un ruido fuerte cuando empieza el lavado.',
      diagnosis: 'Rulemán del tambor desgastado y correa estirada. El motor está en buen estado.',
      work_performed: 'Se cambió la correa y se ajustó el tensor. Falta probar el centrifugado final.',
      parts_needed: 'Correa 4L',
      estimated_cost: 45000,
      final_cost: 52000,
      warranty_days: 90,
      internal_notes: 'La clienta necesita el equipo antes del fin de semana.',
      created_at: received1,
      updated_at: at(-1, 18),
    },
    {
      id: 'ot-2',
      ticket: ticketFor(received2, 'C3D4'),
      client_id: clientLaundry,
      equipment_id: eqLavLaundry,
      status: 'waiting_parts',
      priority: 'high',
      received_at: received2,
      promised_at: at(0, 17),
      delivered_at: null,
      symptoms: 'Pierde agua por la base y el tambor golpea en el centrifugado.',
      diagnosis: 'Plato y retén con juego. Hay que reemplazar ambos.',
      work_performed: '',
      parts_needed: 'Plato, retén y kit de sellado',
      estimated_cost: 120000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: 'Pedir presupuesto a Distribuidora Norte antes de comprar.',
      created_at: received2,
      updated_at: at(-1, 9),
    },
    {
      id: 'ot-3',
      ticket: ticketFor(received3, 'E5F6'),
      client_id: clientCarlos,
      equipment_id: eqAireCarlos,
      status: 'scheduled',
      priority: 'normal',
      received_at: received3,
      promised_at: at(2, 9),
      delivered_at: null,
      symptoms: 'No enfría bien y se forma hielo en la unidad exterior.',
      diagnosis: '',
      work_performed: '',
      parts_needed: '',
      estimated_cost: 80000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: 'Visita coordinada para la mañana.',
      created_at: received3,
      updated_at: at(-1, 16),
    },
    {
      id: 'ot-4',
      ticket: ticketFor(received4, 'G7H8'),
      client_id: clientLucia,
      equipment_id: eqLavLucia,
      status: 'ready',
      priority: 'normal',
      received_at: received4,
      promised_at: at(0, 11),
      delivered_at: null,
      symptoms: 'No enciende. El cliente revisó el enchufe y la térmica.',
      diagnosis: 'Capacitor de arranque quemado.',
      work_performed: 'Se reemplazó el capacitor y se probaron todos los programas. Funciona correctamente.',
      parts_needed: 'Capacitor 450 V 25 µF',
      estimated_cost: 35000,
      final_cost: 38000,
      warranty_days: 90,
      internal_notes: 'Avisar por WhatsApp para coordinar la entrega.',
      created_at: received4,
      updated_at: at(0, 9),
    },
    {
      id: 'ot-5',
      ticket: ticketFor(received5, 'I9J0'),
      client_id: clientRoberto,
      equipment_id: eqHelRoberto,
      status: 'diagnosing',
      priority: 'high',
      received_at: received5,
      promised_at: at(-1, 16),
      delivered_at: null,
      symptoms: 'Enfría poco y hace un ruido constante desde hace una semana.',
      diagnosis: '',
      work_performed: '',
      parts_needed: 'Posible termostato',
      estimated_cost: 65000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: 'Está fuera de fecha: llamar para avisar que se demora la repuesta del repuesto.',
      created_at: received5,
      updated_at: at(-2, 10),
    },
    {
      id: 'ot-6',
      ticket: ticketFor(received6, 'K1L2'),
      client_id: clientAna,
      equipment_id: eqLavAna,
      status: 'pending',
      priority: 'low',
      received_at: received6,
      promised_at: at(5, 10),
      delivered_at: null,
      symptoms: 'El tambor golpea cuando lava con poca carga.',
      diagnosis: '',
      work_performed: '',
      parts_needed: '',
      estimated_cost: 50000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: '',
      created_at: received6,
      updated_at: at(-1, 13),
    },
    {
      id: 'ot-7',
      ticket: ticketFor(received7, 'M3N4'),
      client_id: clientLaundry,
      equipment_id: eqHelLaundry,
      status: 'delivered',
      priority: 'normal',
      received_at: received7,
      promised_at: at(-3, 10),
      delivered_at: at(-2, 16),
      symptoms: 'No enfría y la parte de abajo está caliente.',
      diagnosis: 'Compresor sin presión y filtro tapado.',
      work_performed: 'Se reemplazó el compresor, se cambió el filtro y se cargó gas. Quedó funcionando.',
      parts_needed: 'Compresor reacondicionado',
      estimated_cost: 90000,
      final_cost: 95000,
      warranty_days: 60,
      internal_notes: 'Garantía de 60 días por ser equipo comercial.',
      created_at: received7,
      updated_at: at(-2, 16),
    },
    {
      id: 'ot-8',
      ticket: ticketFor(received8, 'O5P6'),
      client_id: clientMarta,
      equipment_id: eqHelMarta,
      status: 'cancelled',
      priority: 'normal',
      received_at: received8,
      promised_at: at(-4, 11),
      delivered_at: null,
      symptoms: 'Hace ruido la parte trasera.',
      diagnosis: '',
      work_performed: '',
      parts_needed: '',
      estimated_cost: 30000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: 'La clienta canceló porque consiguió un técnico del barrio.',
      created_at: received8,
      updated_at: at(-5, 10),
    },
    {
      id: 'ot-9',
      ticket: ticketFor(received9, 'Q7R8'),
      client_id: clientRoberto,
      equipment_id: eqAireRoberto,
      status: 'repairing',
      priority: 'normal',
      received_at: received9,
      promised_at: at(3, 14),
      delivered_at: null,
      symptoms: 'Tira aire pero no enfría. El equipo prende y corta.',
      diagnosis: 'Capacitor del compresor agotado.',
      work_performed: '',
      parts_needed: 'Capacitor 35 µF',
      estimated_cost: 55000,
      final_cost: null,
      warranty_days: 90,
      internal_notes: '',
      created_at: received9,
      updated_at: at(-1, 11),
    },
    {
      id: 'ot-10',
      ticket: ticketFor(received10, 'S9T0'),
      client_id: clientCarlos,
      equipment_id: eqAireCarlos,
      status: 'delivered',
      priority: 'normal',
      received_at: received10,
      promised_at: at(-2, 9),
      delivered_at: at(-1, 12),
      symptoms: 'Mantenimiento anual y carga de gas.',
      diagnosis: 'Equipo sin gas. Filtros sucios.',
      work_performed: 'Limpieza completa, carga de gas R134a y prueba de estanqueidad.',
      parts_needed: 'Gas R134a',
      estimated_cost: 70000,
      final_cost: 72000,
      warranty_days: 90,
      internal_notes: 'Recomendar mantenimiento cada 12 meses.',
      created_at: received10,
      updated_at: at(-1, 12),
    },
  ]

  const order_parts = [
    {
      id: 'op-1',
      order_id: 'ot-1',
      item_id: invCorrea,
      description: 'Correa lavarropas 4L',
      quantity: 1,
      unit_cost: 4500,
      created_at: at(-2, 10),
      updated_at: at(-2, 10),
    },
    {
      id: 'op-2',
      order_id: 'ot-4',
      item_id: invCapacitor,
      description: 'Capacitor 450 V 25 µF',
      quantity: 1,
      unit_cost: 3200,
      created_at: at(-3, 10),
      updated_at: at(-3, 10),
    },
    {
      id: 'op-3',
      order_id: 'ot-7',
      item_id: null,
      description: 'Compresor reacondicionado',
      quantity: 1,
      unit_cost: 42000,
      created_at: at(-4, 10),
      updated_at: at(-4, 10),
    },
    {
      id: 'op-4',
      order_id: 'ot-10',
      item_id: invGas,
      description: 'Gas R134a 1 kg',
      quantity: 1,
      unit_cost: 12000,
      created_at: at(-2, 10),
      updated_at: at(-2, 10),
    },
  ]

  const payments = [
    {
      id: 'pay-1',
      order_id: 'ot-1',
      amount: 20000,
      method: 'cash',
      paid_at: at(-3, 9, 40),
      note: 'Seña al recibir el equipo.',
      created_at: at(-3, 9, 40),
      updated_at: at(-3, 9, 40),
    },
    {
      id: 'pay-2',
      order_id: 'ot-1',
      amount: 15000,
      method: 'transfer',
      paid_at: at(-1, 18),
      note: 'Segundo pago parcial.',
      created_at: at(-1, 18),
      updated_at: at(-1, 18),
    },
    {
      id: 'pay-3',
      order_id: 'ot-4',
      amount: 38000,
      method: 'transfer',
      paid_at: at(0, 9),
      note: 'Pago completo.',
      created_at: at(0, 9),
      updated_at: at(0, 9),
    },
    {
      id: 'pay-4',
      order_id: 'ot-7',
      amount: 95000,
      method: 'transfer',
      paid_at: at(-2, 16, 10),
      note: '',
      created_at: at(-2, 16, 10),
      updated_at: at(-2, 16, 10),
    },
    {
      id: 'pay-5',
      order_id: 'ot-10',
      amount: 72000,
      method: 'cash',
      paid_at: at(-1, 12),
      note: '',
      created_at: at(-1, 12),
      updated_at: at(-1, 12),
    },
  ]

  const tasks = [
    {
      id: 'task-1',
      title: 'Entregar el lavarropas a Lucía',
      details: 'Está listo y pago. Coordinar por WhatsApp antes de salir.',
      due_at: at(0, 11),
      done: false,
      done_at: null,
      order_id: 'ot-4',
      client_id: clientLucia,
      created_at: at(-1, 9),
      updated_at: at(-1, 9),
    },
    {
      id: 'task-2',
      title: 'Comprar termostato para la heladera de Roberto',
      details: 'Consultar en Frío Sur si tienen compatible con Patrick 290 L.',
      due_at: at(0, 17),
      done: false,
      done_at: null,
      order_id: 'ot-5',
      client_id: clientRoberto,
      created_at: at(-2, 10),
      updated_at: at(-2, 10),
    },
    {
      id: 'task-3',
      title: 'Llamar a Carlos para confirmar la visita',
      details: 'El turno es a las 9 por el aire del living.',
      due_at: at(1, 9),
      done: false,
      done_at: null,
      order_id: 'ot-3',
      client_id: clientCarlos,
      created_at: at(-1, 15),
      updated_at: at(-1, 15),
    },
    {
      id: 'task-4',
      title: 'Pedir presupuesto del plato para el Speed Queen',
      details: 'El lavadero necesita el equipo funcionando cuanto antes.',
      due_at: at(-1, 15),
      done: false,
      done_at: null,
      order_id: 'ot-2',
      client_id: clientLaundry,
      created_at: at(-2, 12),
      updated_at: at(-2, 12),
    },
    {
      id: 'task-5',
      title: 'Cobrar el saldo pendiente de Marta',
      details: 'Quedan $17.000 de la orden del lavarropas.',
      due_at: at(1, 18),
      done: false,
      done_at: null,
      order_id: 'ot-1',
      client_id: clientMarta,
      created_at: at(-1, 18),
      updated_at: at(-1, 18),
    },
    {
      id: 'task-6',
      title: 'Revisar stock de capacitores',
      details: 'Hay dos modelos por debajo del mínimo.',
      due_at: at(3, 9),
      done: false,
      done_at: null,
      order_id: null,
      client_id: null,
      created_at: at(-1, 9),
      updated_at: at(-1, 9),
    },
    {
      id: 'task-7',
      title: 'Cargar gas al aire de Carlos',
      details: '',
      due_at: at(-1, 12),
      done: true,
      done_at: at(-1, 12),
      order_id: 'ot-10',
      client_id: clientCarlos,
      created_at: at(-3, 9),
      updated_at: at(-1, 12),
    },
  ]

  return {
    version: 2,
    profile: {
      id: 'demo-user',
      username: DEMO_CREDENTIALS.username,
      full_name: 'Juan',
      workshop_name: 'Fijo Taller',
      phone: '11 5555-0000',
      address: 'Av. Siempre Viva 742',
      currency: 'ARS',
      ticket_prefix: 'OT',
      default_warranty_days: 90,
      whatsapp_template:
        'Hola {cliente}, te escribo de {taller} por tu {equipo} (orden {ticket}).',
      created_at: createdAt,
      updated_at: at(-1),
    },
    clients,
    equipment,
    work_orders,
    inventory_items,
    order_parts,
    payments,
    tasks,
  }
}

/* -------------------------------------------------------------------------- */
/* Persistencia                                                               */
/* -------------------------------------------------------------------------- */

const readCredentials = () => {
  try {
    const raw = localStorage.getItem(CREDENTIALS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignorar */
  }
  return { ...DEMO_CREDENTIALS }
}

const writeCredentials = (credentials) => {
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials))
}

const loadState = () => {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.version === 2 && parsed.profile && Array.isArray(parsed.clients)) {
        return parsed
      }
    }
  } catch {
    /* ignorar */
  }
  const fresh = seed()
  localStorage.setItem(STATE_KEY, JSON.stringify(fresh))
  return fresh
}

/* -------------------------------------------------------------------------- */
/* API                                                                        */
/* -------------------------------------------------------------------------- */

export function createDemoApi() {
  let state = loadState()
  let session = localStorage.getItem(SESSION_KEY) === '1'

  const save = () => {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  }

  const clientById = (id) => state.clients.find((client) => client.id === id) || null
  const equipmentById = (id) =>
    state.equipment.find((equipment) => equipment.id === id) || null

  const orderView = (order) => {
    const client = clientById(order.client_id)
    const equipment = equipmentById(order.equipment_id)
    return {
      ...order,
      clients: client
        ? { name: client.name, phone: client.phone, address: client.address }
        : null,
      equipment: equipment
        ? {
            label: equipment.label,
            type: equipment.type,
            brand: equipment.brand,
            model: equipment.model,
            serial_number: equipment.serial_number,
          }
        : null,
      payments: state.payments
        .filter((payment) => payment.order_id === order.id)
        .map((payment) => ({ ...payment })),
      order_parts: state.order_parts
        .filter((part) => part.order_id === order.id)
        .map((part) => ({
          ...part,
          inventory_items: part.item_id
            ? {
                name:
                  state.inventory_items.find((item) => item.id === part.item_id)?.name ||
                  part.description,
              }
            : null,
        })),
    }
  }

  const taskView = (task) => {
    const client = clientById(task.client_id)
    const order = state.work_orders.find((item) => item.id === task.order_id)
    return {
      ...task,
      clients: client ? { name: client.name } : null,
      work_orders: order ? { ticket: order.ticket } : null,
    }
  }

  const requireSession = () => {
    if (!session) fail('Tu sesión venció. Volvé a iniciar sesión.')
  }

  const makeTicket = () => {
    const prefix = state.profile.ticket_prefix || 'OT'
    const now = new Date()
    return `${prefix}-${String(now.getFullYear()).slice(-2)}${pad(now.getMonth() + 1)}${pad(
      now.getDate(),
    )}-${uid().replace(/-/g, '').slice(0, 4).toUpperCase()}`
  }

  const adjustStock = (itemId, delta) => {
    if (!itemId) return
    const item = state.inventory_items.find((entry) => entry.id === itemId)
    if (!item) return
    item.stock = num(item.stock) + delta
    item.updated_at = new Date().toISOString()
  }

  const api = {
    mode: 'demo',

    auth: {
      async getSession() {
        if (!session) return null
        return {
          user: { id: state.profile.id, email: 'juan@fijotaller.app' },
          profile: { ...state.profile },
        }
      },

      async login(username, password) {
        requireNoSession(session)
        await delay(380)
        const credentials = readCredentials()
        const matchesUsername =
          sanitizeUsername(username) === sanitizeUsername(credentials.username)
        if (!matchesUsername || password !== credentials.password) {
          fail('Usuario o clave incorrectos.')
        }
        session = true
        localStorage.setItem(SESSION_KEY, '1')
        return {
          user: { id: state.profile.id, email: 'juan@fijotaller.app' },
          profile: { ...state.profile },
        }
      },

      async logout() {
        session = false
        localStorage.removeItem(SESSION_KEY)
      },

      onChange() {
        return () => {}
      },

      async updateCredentials({ currentPassword, username, newPassword }) {
        requireSession()
        await delay(280)
        const credentials = readCredentials()
        if (currentPassword !== credentials.password) {
          fail('La clave actual no es correcta.')
        }

        const cleanUsername = sanitizeUsername(username)
        if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
          fail('El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo.')
        }

        if (newPassword && newPassword.length < 6) {
          fail('La nueva clave debe tener al menos 6 caracteres.')
        }

        credentials.username = cleanUsername
        if (newPassword) credentials.password = newPassword
        writeCredentials(credentials)

        state.profile = {
          ...state.profile,
          username: cleanUsername,
          updated_at: new Date().toISOString(),
        }
        save()
        return { ...state.profile }
      },
    },

    async updateProfile(patch) {
      requireSession()
      await delay(180)
      const allowed = [
        'full_name',
        'workshop_name',
        'phone',
        'address',
        'currency',
        'ticket_prefix',
        'default_warranty_days',
        'whatsapp_template',
      ]
      const clean = {}
      for (const key of allowed) {
        if (patch[key] !== undefined) clean[key] = patch[key]
      }
      if (clean.ticket_prefix) {
        clean.ticket_prefix = String(clean.ticket_prefix).toUpperCase().slice(0, 5) || 'OT'
      }
      if (clean.default_warranty_days !== undefined) {
        clean.default_warranty_days = Math.max(0, Math.min(3650, Number(clean.default_warranty_days) || 0))
      }
      state.profile = { ...state.profile, ...clean, updated_at: new Date().toISOString() }
      save()
      return { ...state.profile }
    },

    clients: {
      async list() {
        requireSession()
        await delay()
        return [...state.clients].sort((a, b) => a.name.localeCompare(b.name, 'es'))
      },

      async create(payload) {
        requireSession()
        await delay(180)
        if (!payload.name?.trim() || !payload.phone?.trim()) {
          fail('El nombre y el teléfono son obligatorios.')
        }
        if (!payload.province?.trim()) {
          fail('Elegí la provincia del cliente.')
        }
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          name: payload.name.trim(),
          phone: payload.phone.trim(),
          email: payload.email?.trim() || '',
          address: payload.address?.trim() || '',
          neighborhood: payload.neighborhood?.trim() || '',
          province: payload.province.trim(),
          preferred_contact: payload.preferred_contact || 'whatsapp',
          notes: payload.notes?.trim() || '',
          created_at: now,
          updated_at: now,
        }
        state.clients.push(record)
        save()
        return { ...record }
      },

      async update(id, payload) {
        requireSession()
        await delay(180)
        const record = state.clients.find((client) => client.id === id)
        if (!record) fail('No se encontró el cliente.')
        Object.assign(record, payload, { updated_at: new Date().toISOString() })
        save()
        return { ...record }
      },

      async remove(id) {
        requireSession()
        await delay(180)
        const hasEquipment = state.equipment.some((item) => item.client_id === id)
        const hasOrders = state.work_orders.some((order) => order.client_id === id)
        if (hasEquipment || hasOrders) {
          fail(
            'No se puede eliminar: el cliente tiene equipos u órdenes asociadas. Eliminá o reasigná esos registros primero.',
          )
        }
        state.clients = state.clients.filter((client) => client.id !== id)
        state.tasks = state.tasks.map((task) =>
          task.client_id === id ? { ...task, client_id: null } : task,
        )
        save()
      },
    },

    equipment: {
      async list() {
        requireSession()
        await delay()
        return [...state.equipment]
          .sort((a, b) => a.label.localeCompare(b.label, 'es'))
          .map((item) => {
            const client = clientById(item.client_id)
            return {
              ...item,
              clients: client ? { name: client.name, phone: client.phone } : null,
            }
          })
      },

      async create(payload) {
        requireSession()
        await delay(180)
        if (!payload.client_id || !payload.label?.trim() || !payload.brand?.trim()) {
          fail('Cliente, identificación y marca son obligatorios.')
        }
        if (!clientById(payload.client_id)) fail('El cliente seleccionado no existe.')
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          client_id: payload.client_id,
          type: payload.type || 'other',
          label: payload.label.trim(),
          brand: payload.brand.trim(),
          model: payload.model?.trim() || '',
          serial_number: payload.serial_number?.trim() || '',
          location: payload.location?.trim() || '',
          notes: payload.notes?.trim() || '',
          created_at: now,
          updated_at: now,
        }
        state.equipment.push(record)
        save()
        return { ...record }
      },

      async update(id, payload) {
        requireSession()
        await delay(180)
        const record = state.equipment.find((item) => item.id === id)
        if (!record) fail('No se encontró el equipo.')
        if (payload.client_id && !clientById(payload.client_id)) {
          fail('El cliente seleccionado no existe.')
        }
        Object.assign(record, payload, { updated_at: new Date().toISOString() })
        save()
        return { ...record }
      },

      async remove(id) {
        requireSession()
        await delay(180)
        if (state.work_orders.some((order) => order.equipment_id === id)) {
          fail(
            'No se puede eliminar: el equipo tiene órdenes de trabajo asociadas. Eliminá esas órdenes primero.',
          )
        }
        state.equipment = state.equipment.filter((item) => item.id !== id)
        save()
      },
    },

    orders: {
      async list() {
        requireSession()
        await delay()
        return [...state.work_orders]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .map(orderView)
      },

      async get(id) {
        requireSession()
        await delay()
        const order = state.work_orders.find((item) => item.id === id)
        return order ? orderView(order) : null
      },

      async create(payload) {
        requireSession()
        await delay(240)
        if (!payload.client_id || !payload.equipment_id || !payload.symptoms?.trim()) {
          fail('Cliente, equipo y falla informada son obligatorios.')
        }
        const equipment = equipmentById(payload.equipment_id)
        if (!equipment || equipment.client_id !== payload.client_id) {
          fail('El equipo seleccionado no pertenece al cliente.')
        }
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          ticket: payload.ticket?.trim() || makeTicket(),
          client_id: payload.client_id,
          equipment_id: payload.equipment_id,
          status: payload.status || 'pending',
          priority: payload.priority || 'normal',
          received_at: payload.received_at || null,
          promised_at: payload.promised_at || null,
          visit_at: payload.visit_at || null,
          delivered_at: payload.status === 'delivered' ? now : null,
          symptoms: payload.symptoms.trim(),
          diagnosis: payload.diagnosis?.trim() || '',
          work_performed: payload.work_performed?.trim() || '',
          parts_needed: payload.parts_needed?.trim() || '',
          estimated_cost:
            payload.estimated_cost === null || payload.estimated_cost === undefined
              ? null
              : Number(payload.estimated_cost),
          final_cost:
            payload.final_cost === null || payload.final_cost === undefined
              ? null
              : Number(payload.final_cost),
          warranty_days:
            payload.warranty_days === undefined
              ? state.profile.default_warranty_days
              : Number(payload.warranty_days),
          internal_notes: payload.internal_notes?.trim() || '',
          created_at: now,
          updated_at: now,
        }
        state.work_orders.push(record)
        save()
        return orderView(record)
      },

      async update(id, payload) {
        requireSession()
        await delay(220)
        const record = state.work_orders.find((item) => item.id === id)
        if (!record) fail('No se encontró la orden.')

        if (payload.client_id && payload.equipment_id) {
          const equipment = equipmentById(payload.equipment_id)
          if (!equipment || equipment.client_id !== payload.client_id) {
            fail('El equipo seleccionado no pertenece al cliente.')
          }
        }

        const patch = { ...payload }
        if (patch.status === 'delivered' && !record.delivered_at) {
          patch.delivered_at = new Date().toISOString()
        }
        Object.assign(record, patch, { updated_at: new Date().toISOString() })
        save()
        return orderView(record)
      },

      async remove(id) {
        requireSession()
        await delay(220)
        const them = state.order_parts.filter((part) => part.order_id === id)
        for (const part of them) {
          if (part.item_id) adjustStock(part.item_id, num(part.quantity))
        }
        state.order_parts = state.order_parts.filter((part) => part.order_id !== id)
        state.payments = state.payments.filter((payment) => payment.order_id !== id)
        state.tasks = state.tasks.map((task) =>
          task.order_id === id ? { ...task, order_id: null } : task,
        )
        state.work_orders = state.work_orders.filter((order) => order.id !== id)
        save()
      },

      async addPart(orderId, payload) {
        requireSession()
        await delay(180)
        const order = state.work_orders.find((item) => item.id === orderId)
        if (!order) fail('No se encontró la orden.')
        const quantity = Number(payload.quantity)
        if (!Number.isFinite(quantity) || quantity <= 0) {
          fail('La cantidad debe ser mayor a cero.')
        }
        let description = payload.description?.trim() || ''
        let unitCost = Number(payload.unit_cost) || 0
        if (payload.item_id) {
          const item = state.inventory_items.find((entry) => entry.id === payload.item_id)
          if (!item) fail('El repuesto seleccionado no existe.')
          if (num(item.stock) < quantity) {
            fail(`Stock insuficiente: quedan ${num(item.stock)} unidades de ${item.name}.`)
          }
          if (!description) description = item.name
          if (!unitCost) unitCost = num(item.cost)
          adjustStock(item.id, -quantity)
        }
        if (!description) fail('Indicá el repuesto o una descripción.')

        const now = new Date().toISOString()
        const record = {
          id: uid(),
          order_id: orderId,
          item_id: payload.item_id || null,
          description,
          quantity,
          unit_cost: unitCost,
          created_at: now,
          updated_at: now,
        }
        state.order_parts.push(record)
        save()
        return { ...record }
      },

      async removePart(id) {
        requireSession()
        await delay(150)
        const part = state.order_parts.find((entry) => entry.id === id)
        if (!part) return
        if (part.item_id) adjustStock(part.item_id, num(part.quantity))
        state.order_parts = state.order_parts.filter((entry) => entry.id !== id)
        save()
      },

      async addPayment(orderId, payload) {
        requireSession()
        await delay(180)
        const order = state.work_orders.find((item) => item.id === orderId)
        if (!order) fail('No se encontró la orden.')
        const amount = Number(payload.amount)
        if (!Number.isFinite(amount) || amount <= 0) {
          fail('El monto debe ser mayor a cero.')
        }
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          order_id: orderId,
          amount,
          method: payload.method || 'cash',
          paid_at: payload.paid_at || now,
          note: payload.note?.trim() || '',
          created_at: now,
          updated_at: now,
        }
        state.payments.push(record)
        save()
        return { ...record }
      },

      async removePayment(id) {
        requireSession()
        await delay(150)
        state.payments = state.payments.filter((payment) => payment.id !== id)
        save()
      },
    },

    inventory: {
      async list() {
        requireSession()
        await delay()
        return [...state.inventory_items].sort((a, b) => a.name.localeCompare(b.name, 'es'))
      },

      async create(payload) {
        requireSession()
        await delay(180)
        if (!payload.name?.trim()) fail('El nombre del repuesto es obligatorio.')
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          name: payload.name.trim(),
          sku: payload.sku?.trim() || '',
          stock: Number(payload.stock) || 0,
          min_stock: Number(payload.min_stock) || 0,
          cost: Number(payload.cost) || 0,
          price: Number(payload.price) || 0,
          supplier: payload.supplier?.trim() || '',
          notes: payload.notes?.trim() || '',
          created_at: now,
          updated_at: now,
        }
        state.inventory_items.push(record)
        save()
        return { ...record }
      },

      async update(id, payload) {
        requireSession()
        await delay(180)
        const record = state.inventory_items.find((item) => item.id === id)
        if (!record) fail('No se encontró el repuesto.')
        const patch = { ...payload }
        if (patch.stock !== undefined && Number(patch.stock) < 0) {
          fail('El stock no puede ser negativo.')
        }
        Object.assign(record, patch, { updated_at: new Date().toISOString() })
        save()
        return { ...record }
      },

      async remove(id) {
        requireSession()
        await delay(180)
        state.inventory_items = state.inventory_items.filter((item) => item.id !== id)
        state.order_parts = state.order_parts.map((part) =>
          part.item_id === id ? { ...part, item_id: null } : part,
        )
        save()
      },
    },

    tasks: {
      async list() {
        requireSession()
        await delay()
        return [...state.tasks]
          .sort((a, b) => {
            if (a.done !== b.done) return a.done ? 1 : -1
            const aDate = a.due_at ? new Date(a.due_at).getTime() : Number.MAX_SAFE_INTEGER
            const bDate = b.due_at ? new Date(b.due_at).getTime() : Number.MAX_SAFE_INTEGER
            return aDate - bDate
          })
          .map(taskView)
      },

      async create(payload) {
        requireSession()
        await delay(180)
        if (!payload.title?.trim()) fail('El título de la tarea es obligatorio.')
        const now = new Date().toISOString()
        const record = {
          id: uid(),
          title: payload.title.trim(),
          details: payload.details?.trim() || '',
          due_at: payload.due_at || null,
          done: Boolean(payload.done),
          done_at: payload.done ? now : null,
          order_id: payload.order_id || null,
          client_id: payload.client_id || null,
          created_at: now,
          updated_at: now,
        }
        state.tasks.push(record)
        save()
        return taskView(record)
      },

      async update(id, payload) {
        requireSession()
        await delay(160)
        const record = state.tasks.find((task) => task.id === id)
        if (!record) fail('No se encontró la tarea.')
        const patch = { ...payload }
        if (patch.done !== undefined) {
          patch.done = Boolean(patch.done)
          patch.done_at = patch.done ? new Date().toISOString() : null
        }
        Object.assign(record, patch, { updated_at: new Date().toISOString() })
        save()
        return taskView(record)
      },

      async remove(id) {
        requireSession()
        await delay(150)
        state.tasks = state.tasks.filter((task) => task.id !== id)
        save()
      },
    },

    async exportAll() {
      requireSession()
      await delay(200)
      return {
        exported_at: new Date().toISOString(),
        mode: 'demo',
        profile: { ...state.profile },
        clients: [...state.clients],
        equipment: [...state.equipment],
        work_orders: [...state.work_orders],
        inventory_items: [...state.inventory_items],
        order_parts: [...state.order_parts],
        payments: [...state.payments],
        tasks: [...state.tasks],
      }
    },

    async resetDemo() {
      state = seed()
      save()
      writeCredentials({ ...DEMO_CREDENTIALS })
      session = true
      localStorage.setItem(SESSION_KEY, '1')
      return true
    },
  }

  return api
}

const requireNoSession = (session) => {
  if (session) fail('Ya hay una sesión activa.')
}
