# Fijo Taller · Gestión de reparaciones

Aplicación web privada para el día a día de un servicio técnico de lavarropas,
heladeras y aires acondicionados. Administra clientes, equipos, órdenes de
reparación, repuestos, pagos y tareas pendientes desde el teléfono o la compu.

- **HTML + CSS + JavaScript** sin frameworks ni paso de compilación.
- **Supabase** para base de datos, login y permisos por usuario.
- **GitHub + Vercel** para publicar el sitio.
- Diseño responsive con navegación inferior en el teléfono.
- Instalable como app (PWA) y con comprobante imprimible.

---

## Qué incluye

| Sección | Para qué sirve |
| --- | --- |
| **Panel** | Resumen del taller: órdenes activas, entregas, ingresos del mes y pendientes. |
| **Órdenes** | Órdenes con ticket automático (`OT-YYMMDD-0001`), estado, prioridad, diagnóstico, repuestos, pagos, garantía e historial. |
| **Clientes** | Ficha con contacto, dirección, equipos, órdenes y notas. Acceso directo a WhatsApp y llamada. |
| **Equipos** | Lavarropas, heladeras y aires acondicionados con marca, modelo, serie e historial de servicios. |
| **Inventario** | Repuestos con stock, mínimo, costo y precio. El stock se descuenta al usarlos en una orden. |
| **Agenda** | Tareas agrupadas por vencidas, hoy, mañana y próximas. |
| **Reportes** | Ingresos por mes, servicios entregados, ticket promedio, saldo por cobrar, rankings y exportación CSV/JSON. |
| **Configuración** | Datos del taller, moneda, prefijo de tickets, plantilla de WhatsApp, cambio de usuario/clave y respaldo. |

Además: búsqueda en todas las listas, filtros por estado/tipo, botón de
WhatsApp con mensajes armados, comprobante para imprimir o guardar en PDF,
avisos de conexión y respaldo completo en JSON.

---

## Modo demostración

Si todavía no configuraste Supabase, la app abre automáticamente en **modo
demostración** con datos de ejemplo guardados en el navegador.

- Usuario: **juan**
- Clave: **juan12**

Los cambios quedan solo en ese navegador (`localStorage`). Podés restaurar los
datos de ejemplo desde **Configuración → Datos de demostración**.

En `js/config.js`:

```js
demoMode: 'auto' // usa Supabase si hay URL + key; si no, abre la demo
demoMode: 'on'   // fuerza la demo
demoMode: 'off'  // exige Supabase y muestra un aviso si falta configuración
```

---

## Puesta en marcha con Supabase

### 1. Crear el proyecto

1. Entrá a [supabase.com](https://supabase.com) y creá un proyecto nuevo.
2. Guardá la **URL del proyecto** y la **anon / publishable key**
   (Project Settings → API Keys / Data API).
3. La **service role key** también está ahí, pero se usa **solo** en tu compu
   para crear el usuario inicial. Nunca va al frontend, a GitHub ni a Vercel.

### 2. Crear las tablas

1. Abrí **SQL Editor** en el panel de Supabase.
2. Pegá todo el contenido de [`sql/schema.sql`](sql/schema.sql) y ejecutalo.

Ese archivo crea:

- `profiles`, `clients`, `equipment`, `work_orders`, `inventory_items`,
  `order_parts`, `payments` y `tasks`.
- Row Level Security (RLS) para que cada usuario vea solo sus propios datos.
- Triggers para ticket automático, fechas de actualización, stock y fecha de
  entrega.
- La función `login_email`, que traduce el usuario visible al email interno.

### 3. Crear el usuario inicial

El login pide **usuario y clave**, no email. Internamente el usuario `juan` se
mapea a `juan@fijotaller.app`; ese email es solo un identificador y no recibe
correos.

En la carpeta del proyecto, con Node.js 18 o superior:

```powershell
$env:SUPABASE_URL="https://tu-proyecto.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="sb_secret_..."
node scripts/setup.mjs
```

El script crea (o actualiza) el usuario de Auth con:

- Usuario: `juan`
- Clave: `juan12`
- Nombre: `Juan`
- Taller: `Fijo Taller`

También podés ejecutarlo sin variables de entorno y pegar los datos cuando los
pida. Si el proyecto ya tiene el usuario, actualiza la clave y el perfil.

> Si Supabase exige confirmar el email, el script ya lo marca como confirmado.
> No hace falta configurar SMTP para este caso de un único usuario privado.

### 4. Conectar la app

Editá `js/config.js`:

```js
export const CONFIG = {
  supabaseUrl: 'https://tu-proyecto.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...o_sb_publishable_...',
  demoMode: 'auto',
  appVersion: '1.0.0',
}
```

La **anon key** es pública por diseño: los datos quedan protegidos por RLS.
Nunca pegues la **service role key** en este archivo.

### 5. Probar

```powershell
npm run dev
```

Abrí `http://localhost:4173` e ingresá con **juan / juan12**.

En Supabase conviene revisar **Authentication → Providers → Email** y dejar
desactivado el registro público (*Enable sign ups*), porque este taller usa un
único usuario creado por vos.

---

## Cambiar usuario y clave

Dentro de la app: **Configuración → Seguridad de acceso**.

- Se puede cambiar el nombre de usuario, la clave o ambos.
- Siempre se pide la **clave actual** para confirmar.
- El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion
  o guion bajo.
- La clave nueva debe tener al menos 6 caracteres.

El cambio se aplica en Supabase Auth y en el perfil. La próxima vez se ingresa
con el usuario y la clave nuevos.

---

## Uso diario recomendado

1. **Cliente nuevo** → cargar teléfono, dirección y barrio.
2. **Equipo nuevo** → asociarlo al cliente (tipo, marca, modelo, serie).
3. **Nueva orden** → elegir equipo, falla, prioridad y fecha prometida.
4. Actualizar el estado a medida que avanza: pendiente → agendada →
   diagnosticando → esperando repuesto → en reparación → listo → entregado.
5. Agregar repuestos desde la orden (descuenta stock) y registrar pagos.
6. Al entregar, imprimir el comprobante y avisar por WhatsApp.
7. Crear tareas para llamados, compras o entregas pendientes.

### Tickets

El formato es `OT-YYMMDD-XXXX` y lo genera la base de datos. El prefijo (`OT`)
se puede cambiar en Configuración.

### Stock

- Al agregar un repuesto a una orden se descuenta del inventario.
- Al quitarlo, se devuelve.
- También podés ajustar el stock con los botones `−` y `+` del inventario.
- Los repuestos con stock igual o menor al mínimo quedan marcados.

### Respaldo

- **Configuración → Respaldo de datos** descarga un JSON completo.
- **Reportes → Exportar** genera CSV de órdenes, pagos, clientes e inventario.
- Los CSV usan `;` como separador y se abren con Excel o Google Sheets.

---

## Publicar en GitHub

Desde la carpeta `Version final`:

```powershell
git init
git add .
git commit -m "Fijo Taller: gestión de reparaciones"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/fijo-taller.git
git push -u origin main
```

Antes de subir, verificá que **no** estén versionados:

- `node_modules/`
- `.env` o cualquier archivo con claves
- `.vercel/`

El `.gitignore` ya los excluye. La anon key de Supabase sí puede estar en
`js/config.js`; la service role key no.

---

## Publicar en Vercel

### Opción A: desde el panel de Vercel

1. Entrá a [vercel.com](https://vercel.com) → **Add New → Project**.
2. Importá el repositorio de GitHub.
3. Si el repositorio contiene la carpeta padre, configurá
   **Root Directory** = `Version final`.
4. Framework Preset: **Other**. No hace falta Build Command ni Output Directory.
5. Deploy.

### Opción B: desde la terminal

```powershell
npm i -g vercel
vercel
```

El archivo `vercel.json` ya define:

- URLs limpias y sin barra final.
- Cabeceras de seguridad (CSP, `X-Frame-Options`, `nosniff`, etc.).
- `no-cache` para `sw.js` y `js/config.js`, así los cambios de credenciales y
  del service worker se aplican enseguida.
- Conexiones permitidas solo a tu proyecto de Supabase.

Después del deploy, abrí la URL de Vercel e ingresá con tu usuario y clave.
En el teléfono podés usar **Compartir → Agregar a pantalla de inicio** para
instalarla como app.

> Si cambiás la URL o la clave de Supabase, volvé a desplegar. El navegador
> puede tardar unos segundos en tomar el nuevo `config.js`.

### Actualizar la app publicada

Cuando subas cambios de CSS o JS, cambiá la versión en `sw.js`:

```js
const VERSION = 'v2' // subí este número en cada publicación
```

Así el service worker descarta la caché vieja y los teléfonos toman la versión
nueva en la siguiente visita.

---

## Seguridad

- El acceso es privado: no hay registro público de usuarios.
- Todas las tablas tienen RLS y cada fila se filtra por `auth.uid()`.
- La **anon key** puede ser pública; la **service role key** no.
- La service role solo se usa en `scripts/setup.mjs`, en tu máquina.
- El login no revela si el usuario existe: muestra siempre
  “Usuario o clave incorrectos”.
- El email interno (`@fijotaller.app`) no se usa para correo ni se muestra en la
  interfaz.
- La app no guarda datos sensibles en el código ni en variables públicas.
- El service worker no cachea respuestas de Supabase, solo archivos estáticos.

---

## Estructura del proyecto

```text
Version final/
├── index.html
├── manifest.webmanifest
├── sw.js
├── vercel.json
├── css/styles.css
├── js/
│   ├── app.js          Shell, login, router y sesión
│   ├── config.js       URL y anon key de Supabase
│   ├── api.js          Adaptador de Supabase
│   ├── api-demo.js     Backend de demostración
│   ├── constants.js    Estados, prioridades, monedas, navegación
│   ├── forms.js        Modales de alta/edición
│   ├── icons.js        Íconos SVG
│   ├── messages.js     Plantillas de WhatsApp
│   ├── print.js        Comprobante imprimible
│   ├── ui.js           Componentes de interfaz
│   ├── utils.js        Formatos, fechas, CSV
│   └── views/          Pantallas de la app
├── sql/schema.sql      Tablas, RLS, triggers y función de login
├── scripts/
│   ├── dev.mjs         Servidor estático local
│   └── setup.mjs       Usuario inicial de Supabase
├── vendor/supabase.min.js
└── assets/
```

---

## Solución de problemas

**La app abre en modo demostración y no veo mis datos.**
Faltan `supabaseUrl` o `supabaseAnonKey` en `js/config.js`, o `demoMode` está en
`'on'`. Completá las credenciales y recargá.

**“Usuario o clave incorrectos”.**
Verificá que `scripts/setup.mjs` se haya ejecutado contra el mismo proyecto de
Supabase que figura en `config.js`. Si cambiaste la clave, usá la nueva.

**“No tenés permisos para realizar esta acción”.**
El usuario no está autenticado o las políticas RLS no se ejecutaron. Volvé a
correr `sql/schema.sql` en el SQL Editor y cerrá/abrir sesión.

**El cambio de usuario no se refleja al instante.**
Cerrá sesión y volvé a entrar. El perfil se actualiza en la base; la sesión de
Auth conserva el email interno.

**No aparecen los datos en el teléfono.**
La demo guarda todo en el navegador. Para compartir datos entre dispositivos
hay que configurar Supabase.

**Error de conexión al guardar.**
Revisá internet y que la URL de Supabase sea la correcta. La app muestra un
aviso cuando el navegador está sin conexión.

---

## Notas técnicas

- Sin build: se sirve `index.html` y módulos ES directamente.
- Ruteo por hash: `#/panel`, `#/ordenes`, `#/ordenes/:id`, `#/clientes/:id`,
  `#/equipos`, `#/inventario`, `#/agenda`, `#/reportes`, `#/config`.
- El cliente de Supabase está incluido en `vendor/` para no depender de un CDN.
- La PWA solo se registra en HTTPS (producción), no en `localhost`.
- La moneda por defecto es ARS y se puede cambiar en Configuración.
- Los textos y formatos están en español de Argentina.
