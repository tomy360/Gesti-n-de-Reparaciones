import { PAYMENT_METHODS, STATUS } from './constants.js'
import { esc, fmtDate, fmtDateTime, money, num, sum } from './utils.js'

const paidTotal = (order) => sum(order.payments || [], (payment) => payment.amount)

const totalOf = (order) =>
  order.final_cost !== null && order.final_cost !== undefined
    ? num(order.final_cost)
    : num(order.estimated_cost)

export function printOrder(order, profile) {
  const root = document.getElementById('print-root')
  if (!root) return

  const currency = profile?.currency || 'ARS'
  const total = totalOf(order)
  const paid = paidTotal(order)
  const balance = Math.max(total - paid, 0)
  const parts = order.order_parts || []
  const payments = order.payments || []
  const workshop = profile?.workshop_name || 'Fijo Taller'

  root.innerHTML = `
    <article class="print-sheet">
      <header class="print-head">
        <div class="print-brand">
          <span class="brand-mark">FT</span>
          <div>
            <h1>${esc(workshop)}</h1>
            <p>Servicio técnico de lavarropas, heladeras y aires acondicionados</p>
            <p>
              ${profile?.phone ? `${esc(profile.phone)} · ` : ''}
              ${profile?.address ? esc(profile.address) : ''}
            </p>
          </div>
        </div>
        <div class="print-ticket">
          <strong>${esc(order.ticket)}</strong>
          ${order.visit_at ? `<span>Visita: ${esc(fmtDate(order.visit_at))}</span>` : ''}
          <span>Ingreso: ${esc(fmtDate(order.received_at, 'Sin ingresar'))}</span>
          <span>Entrega: ${esc(order.delivered_at ? fmtDate(order.delivered_at) : 'Pendiente')}</span>
        </div>
      </header>

      <div class="print-grid">
        <div class="print-box">
          <h2>Cliente</h2>
          <p><strong>${esc(order.clients?.name || 'Sin cliente')}</strong></p>
          <p>${esc(order.clients?.phone || 'Sin teléfono')}</p>
          <p>${esc(order.clients?.address || 'Sin dirección')}</p>
          <p>${esc(order.clients?.province || 'Sin provincia')}</p>
        </div>
        <div class="print-box">
          <h2>Equipo</h2>
          <p><strong>${esc(order.equipment?.label || 'Equipo')}</strong></p>
          <p>
            ${esc(order.equipment?.brand || '')}
            ${order.equipment?.model ? ` · ${esc(order.equipment.model)}` : ''}
          </p>
          <p>
            ${order.equipment?.serial_number ? `Serie: ${esc(order.equipment.serial_number)}` : ''}
            ${order.equipment?.serial_number ? ' · ' : ''}
            Estado: ${esc(STATUS[order.status]?.label || order.status)}
          </p>
        </div>
      </div>

      <section class="print-section">
        <h2>Falla informada</h2>
        <p>${esc(order.symptoms || 'Sin detalle')}</p>
      </section>

      ${
        order.diagnosis
          ? `<section class="print-section">
              <h2>Diagnóstico</h2>
              <p>${esc(order.diagnosis)}</p>
            </section>`
          : ''
      }

      ${
        order.work_performed
          ? `<section class="print-section">
              <h2>Trabajo realizado</h2>
              <p>${esc(order.work_performed)}</p>
            </section>`
          : ''
      }

      ${
        parts.length
          ? `<section class="print-section">
              <h2>Repuestos utilizados</h2>
              <table class="print-table">
                <thead>
                  <tr>
                    <th>Repuesto</th>
                    <th class="num">Cant.</th>
                    <th class="num">Unitario</th>
                    <th class="num">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${parts
                    .map(
                      (part) => `
                      <tr>
                        <td>${esc(part.description)}</td>
                        <td class="num">${esc(num(part.quantity))}</td>
                        <td class="num">${esc(money(part.unit_cost, currency))}</td>
                        <td class="num">${esc(
                          money(num(part.quantity) * num(part.unit_cost), currency),
                        )}</td>
                      </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
            </section>`
          : ''
      }

      <section class="print-section">
        <h2>Resumen de pagos</h2>
        ${
          payments.length
            ? `<table class="print-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Medio</th>
                    <th>Nota</th>
                    <th class="num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  ${payments
                    .map(
                      (payment) => `
                      <tr>
                        <td>${esc(fmtDateTime(payment.paid_at))}</td>
                        <td>${esc(PAYMENT_METHODS[payment.method] || payment.method)}</td>
                        <td>${esc(payment.note || '—')}</td>
                        <td class="num">${esc(money(payment.amount, currency))}</td>
                      </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>`
            : '<p>Sin pagos registrados.</p>'
        }
        <div class="print-totals">
          <div><span>Presupuesto estimado</span><strong>${esc(
            money(order.estimated_cost, currency),
          )}</strong></div>
          <div><span>Total del servicio</span><strong>${esc(money(total, currency))}</strong></div>
          <div><span>Pagado</span><strong>${esc(money(paid, currency))}</strong></div>
          <div class="grand"><span>Saldo pendiente</span><strong>${esc(
            money(balance, currency),
          )}</strong></div>
        </div>
      </section>

      <section class="print-section">
        <h2>Garantía</h2>
        <p>
          ${esc(order.warranty_days || 0)} días sobre la mano de obra y los repuestos reemplazados.
          La garantía no cubre daños por mal uso, golpes, variaciones de tensión ni intervenciones de terceros.
        </p>
      </section>

      <div class="print-signatures">
        <div class="print-sign">Firma del cliente</div>
        <div class="print-sign">Firma del técnico</div>
      </div>

      <footer class="print-foot">
        ${esc(workshop)} · Comprobante interno no fiscal · ${esc(order.ticket)} · Generado el ${esc(
          fmtDateTime(new Date()),
        )}
      </footer>
    </article>`

  const clean = () => {
    root.innerHTML = ''
    window.removeEventListener('afterprint', clean)
  }
  window.addEventListener('afterprint', clean)

  setTimeout(() => window.print(), 120)
}
