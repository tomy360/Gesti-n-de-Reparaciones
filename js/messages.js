import { waLink } from './utils.js'
import { STATUS } from './constants.js'

const DEFAULT_TEMPLATE =
  'Hola {cliente}, te escribo de {taller} por tu {equipo} (orden {ticket}).'

export function buildOrderMessage(profile, order) {
  const template = profile?.whatsapp_template?.trim() || DEFAULT_TEMPLATE
  const clientName = String(order?.clients?.name || 'cliente').split(/\s+/)[0]
  const equipment = order?.equipment
    ? `${order.equipment.label} ${order.equipment.brand || ''}`.trim()
    : 'equipo'
  const status = STATUS[order?.status]?.label || ''

  return template
    .replaceAll('{cliente}', clientName)
    .replaceAll('{taller}', profile?.workshop_name || 'Fijo Taller')
    .replaceAll('{equipo}', equipment)
    .replaceAll('{ticket}', order?.ticket || '')
    .replaceAll('{estado}', status)
}

export function orderWhatsAppUrl(profile, order) {
  const message = buildOrderMessage(profile, order)
  return waLink(order?.clients?.phone, message)
}
