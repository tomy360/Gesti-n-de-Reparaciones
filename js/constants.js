export const STATUS = {
  pending: { label: 'Pendiente', tone: 'pending', short: 'Pendiente' },
  scheduled: { label: 'Visita agendada', tone: 'scheduled', short: 'Agendada' },
  diagnosing: { label: 'Diagnosticando', tone: 'diagnosing', short: 'Diagnóstico' },
  waiting_parts: { label: 'Esperando repuesto', tone: 'waiting', short: 'Repuesto' },
  repairing: { label: 'En reparación', tone: 'repairing', short: 'Reparando' },
  ready: { label: 'Listo para entregar', tone: 'ready', short: 'Listo' },
  delivered: { label: 'Entregado', tone: 'delivered', short: 'Entregado' },
  cancelled: { label: 'Cancelado', tone: 'cancelled', short: 'Cancelado' },
}

export const STATUS_FLOW = [
  'pending',
  'scheduled',
  'diagnosing',
  'waiting_parts',
  'repairing',
  'ready',
  'delivered',
]

export const ACTIVE_STATUSES = [
  'pending',
  'scheduled',
  'diagnosing',
  'waiting_parts',
  'repairing',
  'ready',
]

export const PRIORITY = {
  low: { label: 'Baja', tone: 'low' },
  normal: { label: 'Normal', tone: 'normal' },
  high: { label: 'Alta', tone: 'high' },
  urgent: { label: 'Urgente', tone: 'urgent' },
}

export const PRIORITY_ORDER = { urgent: 0, high: 1, normal: 2, low: 3 }

export const EQUIPMENT_TYPES = {
  washing_machine: { label: 'Lavarropas', plural: 'Lavarropas', icon: 'washer' },
  refrigerator: { label: 'Heladera', plural: 'Heladeras', icon: 'fridge' },
  air_conditioner: { label: 'Aire acondicionado', plural: 'Aires', icon: 'air' },
  other: { label: 'Otro equipo', plural: 'Otros', icon: 'box' },
}

export const CONTACT_METHODS = {
  whatsapp: 'WhatsApp',
  call: 'Llamada',
  email: 'Correo',
}

export const PROVINCES = [
  'Buenos Aires',
  'Ciudad Autónoma de Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
  'Tucumán',
]

export const PAYMENT_METHODS = {
  cash: 'Efectivo',
  transfer: 'Transferencia',
  card: 'Tarjeta',
  mercadopago: 'Mercado Pago',
  other: 'Otro',
}

export const PAYMENT_LABEL = {
  unpaid: 'Sin pago',
  partial: 'Pago parcial',
  paid: 'Pagado',
}

export const CURRENCIES = [
  { value: 'ARS', label: 'Peso argentino (ARS)' },
  { value: 'USD', label: 'Dólar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'BRL', label: 'Real (BRL)' },
  { value: 'UYU', label: 'Peso uruguayo (UYU)' },
  { value: 'CLP', label: 'Peso chileno (CLP)' },
]

export const NAV_ITEMS = [
  { route: 'panel', label: 'Panel', icon: 'grid', title: 'Panel de trabajo' },
  { route: 'ordenes', label: 'Órdenes', icon: 'wrench', title: 'Órdenes de trabajo' },
  { route: 'clientes', label: 'Clientes', icon: 'users', title: 'Clientes' },
  { route: 'equipos', label: 'Equipos', icon: 'washer', title: 'Equipos' },
  { route: 'inventario', label: 'Repuestos', icon: 'package', title: 'Inventario de repuestos' },
  { route: 'agenda', label: 'Agenda', icon: 'calendar', title: 'Agenda y tareas' },
  { route: 'reportes', label: 'Reportes', icon: 'chart', title: 'Reportes' },
  { route: 'config', label: 'Configuración', icon: 'settings', title: 'Configuración' },
]

export const DEMO_CREDENTIALS = { username: 'juan', password: 'juan12' }
