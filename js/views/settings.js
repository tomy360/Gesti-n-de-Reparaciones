import { CONFIG } from '../config.js'
import { CURRENCIES } from '../constants.js'
import { icon } from '../icons.js'
import {
  alertBlock,
  field,
  formGrid,
  pageHead,
  sectionCard,
  selectField,
  textareaField,
  toast,
} from '../ui.js'
import { downloadFile, esc } from '../utils.js'

const valueOf = (form, name) => String(form.elements.namedItem(name)?.value ?? '').trim()

const setError = (form, message) => {
  const box = form.querySelector('[data-form-error]')
  if (!box) return
  box.textContent = message
  box.hidden = !message
  if (message) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

const setBusy = (form, busy) => {
  const button = form.querySelector('button[type="submit"]')
  if (!button) return
  button.disabled = busy
  button.classList.toggle('is-loading', busy)
}

const passwordField = ({ label, name, hint = '', autocomplete = 'current-password' }) => `
  <label class="field">
    <span class="field-label">${esc(label)} <em aria-hidden="true">*</em></span>
    <div class="password-wrap">
      <input class="input" type="password" name="${esc(
        name,
      )}" autocomplete="${esc(autocomplete)}" required />
      <button type="button" class="password-toggle" data-toggle-password aria-label="Mostrar u ocultar clave">
        ${icon('eye', 18)}
      </button>
    </div>
    ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
  </label>`

export async function mount(root, ctx) {
  document.title = 'Configuración · Fijo Taller'
  const profile = ctx.session.profile || {}
  const currency = ctx.currency()

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Tu taller',
      title: 'Configuración',
      subtitle:
        'Datos del taller, seguridad de acceso y respaldo de la información. Los cambios se guardan al instante.',
    })}

    ${
      ctx.demo
        ? alertBlock({
            tone: 'info',
            title: 'Estás en modo demostración',
            text: 'Los datos de prueba se guardan solo en este navegador. Configurá Supabase para usarlo en tu teléfono y en la compu al mismo tiempo.',
          })
        : ''
    }

    <div class="detail-layout" style="margin-top:14px">
      <div class="stack">
        ${sectionCard({
          title: 'Datos del taller',
          subtitle: 'Aparecen en el comprobante impreso y en los mensajes de WhatsApp.',
          body: `
            <form id="workshop-form" novalidate>
              ${formGrid(
                [
                  field({
                    label: 'Nombre del taller',
                    name: 'workshop_name',
                    value: profile.workshop_name || 'Fijo Taller',
                    required: true,
                  }),
                  field({
                    label: 'Tu nombre',
                    name: 'full_name',
                    value: profile.full_name || '',
                    placeholder: 'Juan',
                    required: true,
                  }),
                  field({
                    label: 'Teléfono del taller',
                    name: 'phone',
                    type: 'tel',
                    value: profile.phone || '',
                    placeholder: '11 5555-0000',
                    autocomplete: 'tel',
                  }),
                  field({
                    label: 'Dirección',
                    name: 'address',
                    value: profile.address || '',
                    placeholder: 'Av. Siempre Viva 742',
                    autocomplete: 'street-address',
                  }),
                  selectField({
                    label: 'Moneda',
                    name: 'currency',
                    value: profile.currency || 'ARS',
                    options: CURRENCIES,
                  }),
                  field({
                    label: 'Prefijo de tickets',
                    name: 'ticket_prefix',
                    value: profile.ticket_prefix || 'OT',
                    placeholder: 'OT',
                    hint: 'Hasta 5 letras o números. Ejemplo: OT-YYMMDD-0001.',
                  }),
                  field({
                    label: 'Garantía por defecto (días)',
                    name: 'default_warranty_days',
                    type: 'number',
                    value: profile.default_warranty_days ?? 90,
                    min: 0,
                    max: 3650,
                    step: 1,
                    inputmode: 'numeric',
                  }),
                  textareaField({
                    label: 'Plantilla de WhatsApp',
                    name: 'whatsapp_template',
                    value:
                      profile.whatsapp_template ||
                      'Hola {cliente}, te escribo de {taller} por tu {equipo} (orden {ticket}).',
                    placeholder: 'Hola {cliente}, te escribo de {taller} por tu {equipo} (orden {ticket}).',
                    hint: 'Variables: {cliente}, {taller}, {equipo}, {ticket}, {estado}.',
                    rows: 3,
                  }),
                ].join(''),
                2,
              )}
              <div class="form-error" data-form-error hidden></div>
              <div class="row" style="margin-top:14px">
                <button type="submit" class="btn btn-dark">${icon(
                  'check',
                  17,
                )}<span>Guardar configuración</span></button>
              </div>
            </form>`,
        })}

        ${sectionCard({
          title: 'Seguridad de acceso',
          subtitle:
            'Podés cambiar el usuario, la clave o ambos. Para confirmar siempre se pide la clave actual.',
          body: `
            <form id="security-form" novalidate>
              ${formGrid(
                [
                  field({
                    label: 'Nombre de usuario',
                    name: 'username',
                    value: profile.username || '',
                    placeholder: 'juan',
                    required: true,
                    autocomplete: 'username',
                    hint: 'Entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo.',
                  }),
                  '<div aria-hidden="true"></div>',
                  passwordField({
                    label: 'Clave actual',
                    name: 'current_password',
                    hint: 'La que usás hoy para entrar.',
                  }),
                  '<div aria-hidden="true"></div>',
                  passwordField({
                    label: 'Nueva clave',
                    name: 'new_password',
                    hint: 'Mínimo 6 caracteres. Dejala vacía si solo querés cambiar el usuario.',
                    autocomplete: 'new-password',
                  }),
                  passwordField({
                    label: 'Repetir nueva clave',
                    name: 'confirm_password',
                    autocomplete: 'new-password',
                  }),
                ].join(''),
                2,
              )}
              <div class="form-error" data-form-error hidden></div>
              <div class="row" style="margin-top:14px">
                <button type="submit" class="btn btn-dark">${icon(
                  'lock',
                  17,
                )}<span>Actualizar acceso</span></button>
              </div>
            </form>`,
        })}

        ${sectionCard({
          title: 'Respaldo de datos',
          subtitle: 'Descargá una copia completa de clientes, equipos, órdenes, repuestos y pagos.',
          body: `
            <div class="stack-sm">
              <button type="button" class="btn btn-white btn-sm" data-action="backup">${icon(
                'download',
                15,
              )}<span>Descargar respaldo JSON</span></button>
              <p class="form-note">Guardalo en un lugar seguro. Sirve para migrar a otro proyecto o recuperar información.</p>
            </div>`,
        })}
      </div>

      <div class="stack">
        ${sectionCard({
          title: 'Sesión',
          body: `
            <div class="stack-sm">
              <div class="info-item"><span>Usuario</span><strong>${esc(
                profile.username || '—',
              )}</strong></div>
              <div class="info-item"><span>Modo</span><strong>${
                ctx.demo ? 'Demostración local' : 'Supabase en la nube'
              }</strong></div>
              <div class="info-item"><span>Versión</span><strong>${esc(
                CONFIG.appVersion || '1.0.0',
              )}</strong></div>
              <button type="button" class="btn btn-danger-soft btn-sm btn-block" data-action="logout">${icon(
                'logout',
                15,
              )}<span>Cerrar sesión</span></button>
            </div>`,
        })}

        ${
          ctx.demo
            ? sectionCard({
                title: 'Datos de demostración',
                subtitle: 'Podés restaurar los datos de ejemplo cuando quieras.',
                body: `
                  <button type="button" class="btn btn-white btn-sm btn-block" data-action="reset-demo">${icon(
                    'refresh',
                    15,
                  )}<span>Restaurar datos de ejemplo</span></button>
                  <p class="form-note" style="margin-top:10px">Se vuelven a cargar los clientes, equipos y órdenes de prueba. Tus cambios locales se pierden.</p>`,
              })
            : sectionCard({
                title: 'Conexión',
                subtitle: 'Tu información está protegida por Supabase.',
                body: `
                  <div class="stack-sm">
                    <div class="info-item"><span>Proyecto</span><strong>${esc(
                      (() => {
                        try {
                          return new URL(CONFIG.supabaseUrl).hostname
                        } catch {
                          return 'Configurado'
                        }
                      })(),
                    )}</strong></div>
                    <p class="form-note">Los datos viajan cifrados y solo tu usuario puede verlos.</p>
                    <a class="btn btn-white btn-sm" href="https://supabase.com/dashboard" target="_blank" rel="noopener">${icon(
                      'external',
                      15,
                    )}<span>Abrir Supabase</span></a>
                  </div>`,
              })
        }

        ${sectionCard({
          title: 'Ayuda rápida',
          body: `
            <div class="stack-sm">
              <div class="info-item"><span>Atajo de órdenes</span><strong>Órdenes → Nueva orden</strong></div>
              <div class="info-item"><span>Stock</span><strong>Se descuenta al agregar repuestos a una orden</strong></div>
              <div class="info-item"><span>Comprobante</span><strong>Órdenes → detalle → Imprimir</strong></div>
              <div class="info-item"><span>Moneda actual</span><strong>${esc(currency)}</strong></div>
            </div>`,
        })}
      </div>
    </div>`

  const workshopForm = root.querySelector('#workshop-form')
  const securityForm = root.querySelector('#security-form')

  workshopForm?.addEventListener('submit', async (event) => {
    event.preventDefault()
    setError(workshopForm, '')
    setBusy(workshopForm, true)
    try {
      const saved = await ctx.api.updateProfile({
        workshop_name: valueOf(workshopForm, 'workshop_name'),
        full_name: valueOf(workshopForm, 'full_name'),
        phone: valueOf(workshopForm, 'phone'),
        address: valueOf(workshopForm, 'address'),
        currency: valueOf(workshopForm, 'currency') || 'ARS',
        ticket_prefix: valueOf(workshopForm, 'ticket_prefix') || 'OT',
        default_warranty_days: Number(valueOf(workshopForm, 'default_warranty_days')) || 0,
        whatsapp_template: valueOf(workshopForm, 'whatsapp_template'),
      })
      if (ctx.session) ctx.session.profile = { ...ctx.session.profile, ...saved }
      toast('Configuración guardada.')
      await ctx.reload()
    } catch (error) {
      setError(workshopForm, error.message || 'No se pudo guardar la configuración.')
    } finally {
      setBusy(workshopForm, false)
    }
  })

  securityForm?.addEventListener('submit', async (event) => {
    event.preventDefault()
    setError(securityForm, '')
    const username = valueOf(securityForm, 'username')
    const currentPassword = valueOf(securityForm, 'current_password')
    const newPassword = valueOf(securityForm, 'new_password')
    const confirmPassword = valueOf(securityForm, 'confirm_password')

    if (!currentPassword) {
      setError(securityForm, 'Ingresá tu clave actual para confirmar los cambios.')
      return
    }
    if (newPassword && newPassword !== confirmPassword) {
      setError(securityForm, 'Las claves nuevas no coinciden.')
      return
    }
    if (newPassword && newPassword.length < 6) {
      setError(securityForm, 'La nueva clave debe tener al menos 6 caracteres.')
      return
    }

    setBusy(securityForm, true)
    try {
      const updated = await ctx.api.auth.updateCredentials({
        currentPassword,
        username,
        newPassword: newPassword || null,
      })
      if (ctx.session) ctx.session.profile = { ...ctx.session.profile, ...updated }
      toast(
        newPassword
          ? 'Usuario y clave actualizados.'
          : 'Nombre de usuario actualizado.',
      )
      await ctx.reload()
    } catch (error) {
      setError(securityForm, error.message || 'No se pudieron actualizar los datos de acceso.')
    } finally {
      setBusy(securityForm, false)
    }
  })

  root.addEventListener('click', async (event) => {
    const toggle = event.target.closest('[data-toggle-password]')
    if (toggle) {
      const input = toggle.parentElement?.querySelector('input')
      if (!input) return
      const show = input.type === 'password'
      input.type = show ? 'text' : 'password'
      toggle.innerHTML = icon(show ? 'eye-off' : 'eye', 18)
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'logout') {
      await ctx.logout()
      return
    }

    if (button.dataset.action === 'backup') {
      button.disabled = true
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
      } finally {
        button.disabled = false
      }
    }

    if (button.dataset.action === 'reset-demo') {
      button.disabled = true
      try {
        await ctx.api.resetDemo()
        const current = await ctx.api.auth.getSession()
        if (current?.profile && ctx.session) ctx.session.profile = current.profile
        toast('Datos de ejemplo restaurados.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudieron restaurar los datos.', 'error')
        button.disabled = false
      }
    }
  })
}
