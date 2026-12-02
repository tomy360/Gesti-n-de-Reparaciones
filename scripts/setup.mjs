#!/usr/bin/env node
/**
 * Fijo Taller · creación del usuario técnico
 * ---------------------------------------------------------------------------
 * Crea (o actualiza) el usuario de Supabase Auth y su perfil público.
 * Usa la SERVICE ROLE KEY SOLO en tu máquina. Nunca la subas a GitHub ni la
 * pongas en el frontend.
 *
 * Uso recomendado (PowerShell):
 *   $env:SUPABASE_URL="https://xxxx.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="sb_secret_..."
 *   node scripts/setup.mjs
 *
 * También podés ejecutarlo sin variables y pegar los datos cuando los pida.
 */

import { createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

const DEFAULTS = {
  username: 'juan',
  password: 'juan12',
  fullName: 'Juan',
  workshopName: 'Fijo Taller',
}

const rl = createInterface({ input, output })

const ask = async (question, fallback = '') => {
  const answer = (await rl.question(question)).trim()
  return answer || fallback
}

const normalizeUrl = (value) => value.trim().replace(/\/+$/, '')

const fail = (message) => {
  console.error(`\n✖ ${message}\n`)
  rl.close()
  process.exit(1)
}

const request = async (url, options = {}) => {
  const response = await fetch(url, options)
  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { response, data }
}

const main = async () => {
  console.log('\n┌──────────────────────────────────────────────┐')
  console.log('│  Fijo Taller · configuración inicial          │')
  console.log('└──────────────────────────────────────────────┘\n')

  const url = normalizeUrl(
    process.env.SUPABASE_URL || (await ask('URL del proyecto Supabase: ')),
  )
  if (!/^https:\/\/.+/i.test(url)) fail('La URL debe empezar con https://')

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    (await ask('Service role key (no se guarda): '))
  if (!serviceKey || serviceKey.length < 20) fail('La service role key no es válida.')

  const username = (
    process.env.FIJO_USERNAME ||
    (await ask(`Usuario [${DEFAULTS.username}]: `, DEFAULTS.username))
  )
    .trim()
    .toLowerCase()

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    fail('El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo.')
  }

  const password = (
    process.env.FIJO_PASSWORD ||
    (await ask(`Clave [${DEFAULTS.password}]: `, DEFAULTS.password))
  ).trim()
  if (password.length < 6) fail('La clave debe tener al menos 6 caracteres.')

  const fullName = (
    process.env.FIJO_FULL_NAME ||
    (await ask(`Nombre del técnico [${DEFAULTS.fullName}]: `, DEFAULTS.fullName))
  ).trim()

  const workshopName = (
    process.env.FIJO_WORKSHOP_NAME ||
    (await ask(`Nombre del taller [${DEFAULTS.workshopName}]: `, DEFAULTS.workshopName))
  ).trim()

  const email = (
    process.env.FIJO_EMAIL || `${username}@fijotaller.app`
  ).trim().toLowerCase()

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  output.write('\n→ Verificando conexión... ')
  const health = await request(`${url}/auth/v1/settings`, { headers })
  if (!health.response.ok) {
    fail(
      `No pude conectar con Supabase (HTTP ${health.response.status}). ` +
        'Revisá la URL y la service role key.',
    )
  }
  console.log('OK')

  output.write('→ Creando usuario de acceso... ')
  let userId = null

  const created = await request(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }),
  })

  if (created.response.ok && created.data?.id) {
    userId = created.data.id
    console.log('creado')
  } else {
    const alreadyExists =
      created.response.status === 422 ||
      created.data?.error_code === 'email_exists' ||
      /already/i.test(JSON.stringify(created.data || ''))

    if (!alreadyExists) {
      fail(
        `Supabase rechazó el usuario (HTTP ${created.response.status}): ` +
          `${created.data?.msg || created.data?.message || 'error desconocido'}`,
      )
    }

    output.write('ya existía, buscando... ')
    const list = await request(`${url}/auth/v1/admin/users?page=1&per_page=200`, {
      headers,
    })
    if (!list.response.ok) fail('No pude listar los usuarios existentes.')

    const users = list.data?.users || []
    const found = users.find((user) => (user.email || '').toLowerCase() === email)
    if (!found) {
      fail(
        `El email ${email} ya está registrado pero no pude encontrarlo. ` +
          'Revisá Authentication → Users en Supabase.',
      )
    }
    userId = found.id
    console.log('encontrado')

    output.write('→ Actualizando clave del usuario existente... ')
    const updated = await request(`${url}/auth/v1/admin/users/${userId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      }),
    })
    if (!updated.response.ok) {
      fail(
        `No pude actualizar la clave (HTTP ${updated.response.status}): ` +
          `${updated.data?.msg || updated.data?.message || 'error desconocido'}`,
      )
    }
    console.log('OK')
  }

  output.write('→ Guardando perfil y credenciales de taller... ')
  const profile = await request(`${url}/rest/v1/profiles?on_conflict=id`, {
    method: 'POST',
    headers: {
      ...headers,
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      id: userId,
      username,
      full_name: fullName,
      workshop_name: workshopName,
    }),
  })

  if (!profile.response.ok) {
    const detail = profile.data?.message || profile.data?.details || ''
    fail(
      `No pude guardar el perfil (HTTP ${profile.response.status}). ${detail} ` +
        '¿Ejecutaste sql/schema.sql antes?',
    )
  }
  console.log('OK')

  console.log('\n✔ Listo. Ya podés iniciar sesión en la web:\n')
  console.log(`   Usuario:  ${username}`)
  console.log(`   Clave:    ${password}`)
  console.log(`   Email interno (no lo uses para entrar): ${email}\n`)
  console.log('Podés cambiar usuario y clave desde Configuración → Seguridad.\n')
  console.log('Recordá: desactivá "Allow new users to sign up" en Supabase →')
  console.log('Authentication → Providers → Email.\n')

  rl.close()
}

main().catch((error) => {
  console.error(`\n✖ Error inesperado: ${error.message}\n`)
  rl.close()
  process.exit(1)
})
