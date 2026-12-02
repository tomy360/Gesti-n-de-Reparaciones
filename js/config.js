/**
 * Configuración de Fijo Taller
 * ---------------------------------------------------------------------------
 * 1. Creá un proyecto en https://supabase.com
 * 2. Project Settings → API Keys / Data API
 * 3. Pegá acá la URL y la "anon / publishable" key.
 *
 * La anon key es pública por diseño: los datos están protegidos por RLS.
 * NUNCA pegues la service_role key en este archivo.
 */
export const CONFIG = {
  supabaseUrl: 'https://gbaadyulmtvaxzrtasck.supabase.co',
  supabaseAnonKey: 'sb_publishable_r5knmPA_3qN4zaZfKd8AUA_hXS7QaMC',

  /**
   * 'auto'  → usa Supabase si hay URL + key; si no, abre el modo demo.
   * 'on'    → fuerza el modo demo (datos de prueba locales).
   * 'off'   → exige Supabase; muestra un aviso si falta configuración.
   */
  demoMode: 'off',

  appVersion: '1.0.0',
}

export const hasSupabaseConfig = Boolean(
  CONFIG.supabaseUrl?.trim() && CONFIG.supabaseAnonKey?.trim(),
)
