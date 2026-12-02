import { CONFIG, hasSupabaseConfig } from './config.js'
import { NAV_ITEMS } from './constants.js'
import { createApi } from './api.js'
import { icon } from './icons.js'
import { alertBlock, loadingState, toast } from './ui.js'
import { esc, initials } from './utils.js'
import * as dashboardView from './views/dashboard.js'
import * as ordersView from './views/orders.js'
import * as clientsView from './views/clients.js'
import * as equipmentView from './views/equipment.js'
import * as inventoryView from './views/inventory.js'
import * as agendaView from './views/agenda.js'
import * as reportsView from './views/reports.js'
import * as settingsView from './views/settings.js'

/* -------------------------------------------------------------------------- */
/* Entorno                                                                    */
/* -------------------------------------------------------------------------- */

const demoMode =
  CONFIG.demoMode === 'on' || (!hasSupabaseConfig && CONFIG.demoMode !== 'off')
const missingConfig = !hasSupabaseConfig && CONFIG.demoMode === 'off'

const api = missingConfig ? null : createApi({ forceDemo: demoMode })

const ROUTES = {
  panel: dashboardView,
  ordenes: ordersView,
  clientes: clientsView,
  equipos: equipmentView,
  inventario: inventoryView,
  agenda: agendaView,
  reportes: reportsView,
  config: settingsView,
}

const MOBILE_ROUTES = ['panel', 'ordenes', 'clientes', 'equipos', 'agenda']

const state = {
  session: null,
  route: { name: 'panel', params: {} },
  token: 0,
}

const appEl = document.getElementById('app')

let closeSheet = () => {}

/* -------------------------------------------------------------------------- */
/* Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const currency = () => state.session?.profile?.currency || 'ARS'

const parseHash = () => {
  const raw = String(window.location.hash || '')
    .replace(/^#\/?/, '')
    .trim()
  if (!raw) return { name: 'panel', params: {} }

  const [name, id] = raw.split('/')
  if (!ROUTES[name]) return { name: 'panel', params: {} }
  if (id) {
    try {
      return { name, params: { id: decodeURIComponent(id) } }
    } catch {
      return { name, params: { id } }
    }
  }
  return { name, params: {} }
}

const setLoginError = (form, message) => {
  const box = form.querySelector('[data-login-error]')
  if (!box) return
  box.textContent = message
  box.hidden = !message
  if (message) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

const setLoginBusy = (form, busy) => {
  const button = form.querySelector('button[type="submit"]')
  if (!button) return
  button.disabled = busy
  button.classList.toggle('is-loading', busy)
}

const errorScreen = (root, error, retry) => {
  root.innerHTML = `
    <div class="empty-state">
      <span class="empty-icon">${icon('alert', 26)}</span>
      <h3>No pudimos cargar esta sección</h3>
      <p>${esc(error?.message || 'Ocurrió un error inesperado. Intentá de nuevo.')}</p>
      <div class="empty-action">
        <button type="button" class="btn btn-dark btn-sm" data-retry>${icon(
          'refresh',
          16,
        )}<span>Reintentar</span></button>
      </div>
    </div>`
  root.querySelector('[data-retry]')?.addEventListener('click', retry)
}

/* -------------------------------------------------------------------------- */
/* Login                                                                      */
/* -------------------------------------------------------------------------- */

function renderLogin(message = '') {
  if (missingConfig) {
    renderConfigNotice()
    return
  }

  document.title = 'Ingresar · Fijo Taller'
  closeSheet = () => {}

  appEl.innerHTML = `
    <div class="login">
      <div class="login-visual">
        <span class="login-orbit login-orbit-one"></span>
        <span class="login-orbit login-orbit-two"></span>
        <span class="login-orbit login-orbit-three"></span>

        <div class="login-visual-top">
          <span class="brand-mark">FT</span>
          <span>Fijo Taller</span>
        </div>

        <div class="login-visual-main">
          <p class="eyebrow">Gestión de reparaciones</p>
          <h1>Tu taller,<br />en orden.</h1>
          <p>
            Clientes, equipos, órdenes, repuestos y pagos en un solo lugar.
            Pensado para el trabajo diario del servicio técnico.
          </p>
        </div>

        <div class="login-features">
          <div class="login-feature">
            <span>01</span>
            <strong>Órdenes con historial</strong>
            ${icon('wrench', 18)}
          </div>
          <div class="login-feature">
            <span>02</span>
            <strong>Stock y repuestos</strong>
            ${icon('package', 18)}
          </div>
          <div class="login-feature">
            <span>03</span>
            <strong>Agenda y cobros</strong>
            ${icon('calendar', 18)}
          </div>
        </div>
      </div>

      <div class="login-panel">
        <div class="login-card">
          <div class="login-brand">
            <span class="brand-mark">FT</span>
            <div class="brand-text">
              <span class="brand-name">Fijo Taller</span>
              <span class="brand-sub">Servicio técnico</span>
            </div>
          </div>

          <p class="eyebrow">Acceso privado</p>
          <h1 class="login-title">Bienvenido</h1>
          <p class="login-sub">
            Ingresá con tu usuario y clave para administrar el taller.
          </p>

          <form class="login-form" novalidate>
            <label class="field">
              <span class="field-label">Usuario</span>
              <input
                class="input"
                type="text"
                name="username"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                placeholder="juan"
                required
              />
            </label>

            <label class="field">
              <span class="field-label">Clave</span>
              <div class="password-wrap">
                <input
                  class="input"
                  type="password"
                  name="password"
                  autocomplete="current-password"
                  placeholder="••••••"
                  required
                />
                <button
                  type="button"
                  class="password-toggle"
                  data-toggle-password
                  aria-label="Mostrar u ocultar clave"
                >${icon('eye', 18)}</button>
              </div>
            </label>

            <div class="form-error" data-login-error hidden>${esc(message)}</div>

            <button type="submit" class="btn btn-orange btn-block login-submit">
              <span>Entrar al taller</span>
            </button>
          </form>

          ${
            demoMode
              ? `<div class="login-demo">
                  <strong>Modo demostración.</strong> Usuario <strong>juan</strong> · Clave
                  <strong>juan12</strong>. Los datos se guardan solo en este navegador.
                </div>`
              : `<p class="login-note">
                  Acceso exclusivo del taller. Tus datos se guardan cifrados en Supabase.
                </p>`
          }
        </div>
      </div>
    </div>`

  const form = appEl.querySelector('.login-form')
  const usernameInput = form.querySelector('input[name="username"]')

  form.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle-password]')
    if (!toggle) return
    const input = toggle.parentElement?.querySelector('input')
    if (!input) return
    const show = input.type === 'password'
    input.type = show ? 'text' : 'password'
    toggle.innerHTML = icon(show ? 'eye-off' : 'eye', 18)
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    setLoginError(form, '')
    const username = String(form.elements.namedItem('username')?.value || '').trim()
    const password = String(form.elements.namedItem('password')?.value || '')
    if (!username || !password) {
      setLoginError(form, 'Completá tu usuario y tu clave.')
      return
    }

    setLoginBusy(form, true)
    try {
      const session = await api.auth.login(username, password)
      state.session = session
      if (!window.location.hash) {
        try {
          window.history.replaceState(null, '', '#/panel')
        } catch {
          window.location.hash = '#/panel'
        }
      }
      renderShell()
      await renderRoute()
    } catch (error) {
      setLoginError(form, error.message || 'No se pudo iniciar sesión.')
      setLoginBusy(form, false)
    }
  })

  setTimeout(() => usernameInput?.focus(), 160)
}

function renderConfigNotice() {
  document.title = 'Configuración pendiente · Fijo Taller'
  appEl.innerHTML = `
    <div class="login">
      <div class="login-panel">
        <div class="login-card">
          <div class="login-brand">
            <span class="brand-mark">FT</span>
            <div class="brand-text">
              <span class="brand-name">Fijo Taller</span>
              <span class="brand-sub">Servicio técnico</span>
            </div>
          </div>

          <p class="eyebrow">Falta configuración</p>
          <h1 class="login-title">Conectá Supabase</h1>
          <p class="login-sub">
            La app está lista, pero todavía no tiene la URL y la clave pública del proyecto.
          </p>

          ${alertBlock({
            tone: 'warn',
            title: 'Modo estricto activo',
            text: 'js/config.js tiene demoMode: "off" y no hay credenciales de Supabase. Completá esos datos o cambiá demoMode a "auto" para probar la demo.',
          })}

          <ol class="setup-steps">
            <li><strong>1.</strong> Creá un proyecto en <a class="link" href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>.</li>
            <li><strong>2.</strong> Abrí el SQL Editor y ejecutá el archivo <code>sql/schema.sql</code>.</li>
            <li><strong>3.</strong> Corré <code>node scripts/setup.mjs</code> para crear el usuario inicial.</li>
            <li><strong>4.</strong> Pegá la <strong>URL</strong> y la <strong>anon key</strong> en <code>js/config.js</code>.</li>
            <li><strong>5.</strong> Recargá esta página y entrá con <strong>juan</strong> / <strong>juan12</strong>.</li>
          </ol>

          <div class="row" style="margin-top:16px">
            <button type="button" class="btn btn-dark btn-block" data-action="reload">${icon(
              'refresh',
              17,
            )}<span>Recargar</span></button>
          </div>

          <p class="login-note">
            Nunca pegues la service role key en <code>js/config.js</code>: solo se usa
            en <code>scripts/setup.mjs</code>, en tu computadora.
          </p>
        </div>
      </div>
    </div>`

  appEl.querySelector('[data-action="reload"]')?.addEventListener('click', () => {
    window.location.reload()
  })
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                      */
/* -------------------------------------------------------------------------- */

const navLink = (item) => `
  <a class="nav-item" href="#/${item.route}" data-nav="${item.route}">
    ${icon(item.icon, 18)}
    <span class="nav-label">${esc(item.label)}</span>
  </a>`

const mobileLink = (item) => `
  <a class="mobile-nav-item" href="#/${item.route}" data-nav="${item.route}">
    ${icon(item.icon, 21)}
    <span>${esc(item.label)}</span>
  </a>`

const sheetLink = (item) => `
  <a class="sheet-item" href="#/${item.route}" data-nav="${item.route}">
    ${icon(item.icon, 19)}
    <span>${esc(item.label)}</span>
  </a>`

function renderShell() {
  const profile = state.session?.profile || {}
  const name = profile.full_name || profile.username || 'Juan'
  const workshop = profile.workshop_name || 'Fijo Taller'

  appEl.innerHTML = `
    <header class="app-header">
      <div class="header-inner">
        <a class="brand" href="#/panel">
          <span class="brand-mark">FT</span>
          <div class="brand-text">
            <span class="brand-name" data-workshop-name>${esc(workshop)}</span>
            <span class="brand-sub">Servicio técnico</span>
          </div>
        </a>

        <div class="header-actions">
          <span class="user-chip">
            <span class="avatar avatar-sm avatar-orange" data-user-initials>${esc(
              initials(name),
            )}</span>
            <span data-user-name>${esc(name)}</span>
          </span>
          <a class="icon-btn" href="#/config" aria-label="Configuración" title="Configuración">
            ${icon('settings', 19)}
          </a>
          <button type="button" class="icon-btn" data-action="logout" aria-label="Cerrar sesión" title="Cerrar sesión">
            ${icon('logout', 19)}
          </button>
        </div>
      </div>
    </header>

    <div class="app-body">
      <aside class="sidebar">
        <p class="side-label">Taller</p>
        <nav class="side-nav" aria-label="Navegación principal">
          ${NAV_ITEMS.map(navLink).join('')}
        </nav>

        <div class="side-session">
          <small>Sesión activa</small>
          <strong>${esc(profile.username || '—')}</strong>
          <p>
            ${
              demoMode
                ? 'Modo demostración local. Configurá Supabase para compartir los datos.'
                : 'Conectado a Supabase. Los datos se sincronizan en todos tus dispositivos.'
            }
          </p>
          <div class="side-actions">
            <a class="btn btn-orange btn-sm" href="#/config">Config</a>
            <button type="button" class="btn btn-white btn-sm" data-action="logout">Salir</button>
          </div>
        </div>
      </aside>

      <main id="view" class="view">${loadingState('Cargando…')}</main>
    </div>

    <nav class="mobile-nav" aria-label="Navegación principal">
      ${NAV_ITEMS.filter((item) => MOBILE_ROUTES.includes(item.route))
        .map(mobileLink)
        .join('')}
      <button type="button" class="mobile-nav-item" data-action="sheet" aria-label="Más opciones">
        ${icon('more', 21)}
        <span>Más</span>
      </button>
    </nav>

    <div class="sheet-layer" id="app-sheet" hidden>
      <div class="sheet-card" role="dialog" aria-modal="true" aria-label="Más opciones">
        <div class="sheet-handle"></div>
        <div class="sheet-head">
          <h2>Más</h2>
          <button type="button" class="icon-btn" data-action="close-sheet" aria-label="Cerrar">
            ${icon('close', 20)}
          </button>
        </div>
        <div class="sheet-grid">
          ${NAV_ITEMS.map(sheetLink).join('')}
        </div>
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn btn-white btn-sm grow" data-action="logout">${icon(
            'logout',
            15,
          )}<span>Cerrar sesión</span></button>
        </div>
      </div>
    </div>

    <div class="offline-banner" id="offline-banner" hidden>
      ${icon('wifi-off', 17)}
      <span>Sin conexión. Los cambios van a fallar hasta que vuelva internet.</span>
    </div>`

  const sheet = appEl.querySelector('#app-sheet')
  const offlineBanner = appEl.querySelector('#offline-banner')

  closeSheet = () => {
    if (!sheet || sheet.hidden) return
    sheet.classList.remove('is-open')
    setTimeout(() => {
      sheet.hidden = true
    }, 180)
  }

  const openSheet = () => {
    if (!sheet) return
    sheet.hidden = false
    requestAnimationFrame(() => sheet.classList.add('is-open'))
  }

  const syncOnline = () => {
    if (offlineBanner) offlineBanner.hidden = navigator.onLine
  }
  syncOnline()

  window.addEventListener('online', syncOnline)
  window.addEventListener('offline', syncOnline)

  appEl.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]')
    if (!button) {
      if (event.target === sheet) closeSheet()
      return
    }

    if (button.dataset.action === 'sheet') {
      openSheet()
      return
    }

    if (button.dataset.action === 'close-sheet' || event.target === sheet) {
      closeSheet()
      return
    }

    if (button.dataset.action === 'logout') {
      closeSheet()
      await logout()
    }
  })

  appEl.querySelectorAll('.sheet-item').forEach((link) => {
    link.addEventListener('click', () => closeSheet())
  })
}

/* -------------------------------------------------------------------------- */
/* Router                                                                     */
/* -------------------------------------------------------------------------- */

function updateNav() {
  const name = state.route.name
  document.querySelectorAll('[data-nav]').forEach((element) => {
    element.classList.toggle('is-active', element.dataset.nav === name)
  })

  const profile = state.session?.profile || {}
  const nameEl = document.querySelector('[data-user-name]')
  const initialsEl = document.querySelector('[data-user-initials]')
  const workshopEl = document.querySelector('[data-workshop-name]')
  const fullName = profile.full_name || profile.username || 'Juan'
  if (nameEl) nameEl.textContent = fullName
  if (initialsEl) initialsEl.textContent = initials(fullName)
  if (workshopEl) workshopEl.textContent = profile.workshop_name || 'Fijo Taller'
}

async function renderRoute() {
  if (!state.session) return

  const route = parseHash()
  state.route = route
  updateNav()

  const current = document.getElementById('view')
  if (!current) return

  const token = ++state.token
  const host = document.createElement('main')
  host.id = 'view'
  host.className = 'view'
  current.replaceWith(host)
  host.innerHTML = loadingState('Cargando…')
  window.scrollTo({ top: 0, behavior: 'auto' })

  const view = ROUTES[route.name] || dashboardView
  const routeMeta = NAV_ITEMS.find((item) => item.route === route.name)
  if (routeMeta) document.title = `${routeMeta.title} · Fijo Taller`

  try {
    if (route.params.id && typeof view.mountDetail === 'function') {
      await view.mountDetail(host, ctx, route.params)
    } else {
      await view.mount(host, ctx)
    }
    if (token !== state.token) return
  } catch (error) {
    if (token !== state.token) return
    errorScreen(host, error, () => renderRoute())
  }
}

/* -------------------------------------------------------------------------- */
/* Contexto                                                                   */
/* -------------------------------------------------------------------------- */

const ctx = {
  api,
  demo: demoMode,
  get session() {
    return state.session
  },
  currency,
  reload: () => renderRoute(),
  navigate: (route, id) => {
    const hash = id ? `#/${route}/${id}` : `#/${route}`
    if (window.location.hash === hash) {
      renderRoute()
    } else {
      window.location.hash = hash
    }
  },
  logout: () => logout(),
}

/* -------------------------------------------------------------------------- */
/* Sesión                                                                     */
/* -------------------------------------------------------------------------- */

async function logout() {
  try {
    await api.auth.logout()
  } catch {
    /* la sesión local se cierra igual */
  }
  state.session = null
  if (window.location.hash) {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    } catch {
      /* ignorar */
    }
  }
  renderLogin()
  toast('Sesión cerrada.')
}

/* -------------------------------------------------------------------------- */
/* Service worker                                                             */
/* -------------------------------------------------------------------------- */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  if (window.location.protocol !== 'https:') return
  if (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return

  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* si falla, la app sigue funcionando sin PWA */
  })
}

/* -------------------------------------------------------------------------- */
/* Arranque                                                                   */
/* -------------------------------------------------------------------------- */

async function boot() {
  if (missingConfig) {
    renderConfigNotice()
    return
  }

  registerServiceWorker()

  try {
    const session = await api.auth.getSession()
    if (session) {
      state.session = session
      renderShell()
      await renderRoute()
    } else {
      renderLogin()
    }
  } catch (error) {
    renderLogin(error?.message || '')
  }

  api.auth.onChange?.((event) => {
    if (event === 'SIGNED_OUT' && state.session) {
      state.session = null
      renderLogin()
      toast('Tu sesión se cerró. Volvé a ingresar.', 'info')
    }
  })
}

window.addEventListener('hashchange', () => {
  if (state.session) renderRoute()
})

window.addEventListener('unhandledrejection', (event) => {
  if (!state.session) return
  const message = event.reason?.message
  if (message) toast(message, 'error')
})

boot()
