import { icon } from '../icons.js'
import {
  confirmAction,
  emptyState,
  loadingState,
  metric,
  pageHead,
  searchInput,
  toast,
} from '../ui.js'
import {
  esc,
  dueText,
  isOverdue,
  isToday,
  isTomorrow,
  normalizeSearch,
  startOfDay,
} from '../utils.js'
import { taskModal } from '../forms.js'

const groupOf = (task) => {
  if (task.done) return 'done'
  if (!task.due_at) return 'someday'
  if (isOverdue(task.due_at)) return 'overdue'
  if (isToday(task.due_at)) return 'today'
  if (isTomorrow(task.due_at)) return 'tomorrow'
  return 'upcoming'
}

const GROUP_META = {
  overdue: { label: 'Vencidas', hint: 'Requieren atención', danger: true },
  today: { label: 'Para hoy', hint: 'Pendientes del día' },
  tomorrow: { label: 'Mañana', hint: 'Para tener a mano' },
  upcoming: { label: 'Próximas', hint: 'Agenda futura' },
  someday: { label: 'Sin fecha', hint: 'Cuando puedas' },
  done: { label: 'Completadas', hint: 'Historial reciente' },
}

const taskRow = (task, ctx) => {
  const orderId = task.order_id
  const clientId = task.client_id

  return `
    <div class="task-row ${task.done ? 'is-done' : ''}">
      <button
        type="button"
        class="task-check"
        data-toggle="${esc(task.id)}"
        aria-label="${task.done ? 'Marcar como pendiente' : 'Marcar como hecha'}"
        title="${task.done ? 'Marcar como pendiente' : 'Marcar como hecha'}"
      >${icon('check', 14)}</button>

      <div class="task-body">
        <p class="task-title">${esc(task.title)}</p>
        ${
          task.details
            ? `<p class="task-details">${esc(task.details)}</p>`
            : ''
        }
        <div class="task-meta">
          <span class="${!task.done && isOverdue(task.due_at) ? 'is-overdue' : ''}">${esc(
            dueText(task.due_at),
          )}</span>
          ${
            orderId && task.work_orders?.ticket
              ? `<span>·</span><a class="link" href="#/ordenes/${esc(
                  orderId,
                )}">${esc(task.work_orders.ticket)}</a>`
              : ''
          }
          ${
            clientId && task.clients?.name
              ? `<span>·</span><a class="link" href="#/clientes/${esc(
                  clientId,
                )}">${esc(task.clients.name)}</a>`
              : ''
          }
        </div>
      </div>

      <div class="task-actions">
        <button type="button" class="icon-btn icon-btn-sm" data-edit="${esc(
          task.id,
        )}" aria-label="Editar tarea" title="Editar">${icon('edit', 15)}</button>
        <button type="button" class="icon-btn icon-btn-danger icon-btn-sm" data-delete="${esc(
          task.id,
        )}" aria-label="Eliminar tarea" title="Eliminar">${icon('trash', 15)}</button>
      </div>
    </div>`
}

export async function mount(root, ctx) {
  root.innerHTML = loadingState('Cargando la agenda…')
  document.title = 'Agenda · Fijo Taller'

  const [tasks, clients, orders] = await Promise.all([
    ctx.api.tasks.list(),
    ctx.api.clients.list(),
    ctx.api.orders.list(),
  ])

  let query = ''

  const pending = tasks.filter((task) => !task.done)
  const doneThisWeek = tasks.filter(
    (task) => task.done_at && new Date(task.done_at) >= startOfDay(Date.now() - 6 * 86400000),
  )

  root.innerHTML = `
    ${pageHead({
      eyebrow: 'Organización diaria',
      title: 'Agenda y tareas',
      subtitle:
        'Llamados, compras de repuestos y entregas. Todo lo que no querés olvidarte, en orden.',
      actions: `<button type="button" class="btn btn-orange" data-action="new-task">${icon(
        'plus',
        18,
      )}<span>Nueva tarea</span></button>`,
    })}

    <div class="metrics-grid">
      ${metric({
        label: 'Pendientes',
        value: String(pending.length),
        detail: pending.length ? 'Tareas abiertas' : 'Nada pendiente',
        tone: 'dark',
        iconName: 'clipboard',
      })}
      ${metric({
        label: 'Para hoy',
        value: String(pending.filter((task) => isToday(task.due_at)).length),
        detail: 'Agenda del día',
        tone: 'orange',
        iconName: 'calendar',
      })}
      ${metric({
        label: 'Vencidas',
        value: String(pending.filter((task) => isOverdue(task.due_at)).length),
        detail: 'Revisar y reprogramar',
        tone: pending.filter((task) => isOverdue(task.due_at)).length ? 'red' : 'green',
        iconName: 'alert',
      })}
      ${metric({
        label: 'Hechas esta semana',
        value: String(doneThisWeek.length),
        detail: 'Buen trabajo',
        tone: 'green',
        iconName: 'check-circle',
      })}
    </div>

    <div class="toolbar">
      <div class="toolbar-row">
        ${searchInput({
          placeholder: 'Buscar tareas por título, cliente o ticket…',
          value: query,
        })}
      </div>
    </div>

    <div id="agenda-list" style="margin-top:14px"></div>`

  const listRoot = root.querySelector('#agenda-list')
  const search = root.querySelector('.search-input')
  const clear = root.querySelector('[data-clear-search]')

  const filtered = () => {
    if (!query) return tasks
    return tasks.filter((task) =>
      normalizeSearch(
        [task.title, task.details, task.clients?.name, task.work_orders?.ticket]
          .filter(Boolean)
          .join(' '),
      ).includes(query),
    )
  }

  const paint = () => {
    const items = filtered()
    const groups = {
      overdue: [],
      today: [],
      tomorrow: [],
      upcoming: [],
      someday: [],
      done: [],
    }
    for (const task of items) groups[groupOf(task)].push(task)

    groups.done.sort(
      (a, b) =>
        new Date(b.done_at || b.updated_at || b.created_at) -
        new Date(a.done_at || a.updated_at || a.created_at),
    )
    groups.done = groups.done.slice(0, 20)

    const sections = Object.entries(GROUP_META)
      .filter(([key]) => groups[key].length)
      .map(
        ([key, meta]) => `
        <section class="task-group">
          <div class="task-group-head ${meta.danger ? 'is-danger' : ''}">
            <h2>${esc(meta.label)}</h2>
            <span>${groups[key].length} · ${esc(meta.hint)}</span>
          </div>
          <div class="task-list">${groups[key].map((task) => taskRow(task, ctx)).join('')}</div>
        </section>`,
      )
      .join('')

    listRoot.innerHTML = sections
      ? sections
      : emptyState({
          iconName: 'calendar',
          title: query ? 'No encontramos tareas' : 'No hay tareas agendadas',
          text: query
            ? 'Probá con otra palabra o limpiá la búsqueda.'
            : 'Agendá un llamado, una compra de repuesto o una entrega para que no se te escape.',
          action: `<button type="button" class="btn ${
            query ? 'btn-white' : 'btn-orange'
          } btn-sm" data-action="${query ? 'clear' : 'new-task'}">${icon(
            query ? 'close' : 'plus',
            16,
          )}<span>${query ? 'Limpiar búsqueda' : 'Agendar tarea'}</span></button>`,
        })
  }

  search?.addEventListener('input', () => {
    query = normalizeSearch(search.value)
    if (clear) clear.hidden = !search.value
    paint()
  })

  clear?.addEventListener('click', () => {
    search.value = ''
    query = ''
    if (clear) clear.hidden = true
    paint()
    search.focus()
  })

  root.addEventListener('click', async (event) => {
    const toggle = event.target.closest('[data-toggle]')
    if (toggle) {
      const task = tasks.find((entry) => entry.id === toggle.dataset.toggle)
      if (!task) return
      toggle.disabled = true
      try {
        await ctx.api.tasks.update(task.id, { done: !task.done })
        toast(task.done ? 'Tarea reabierta.' : 'Tarea completada.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo actualizar la tarea.', 'error')
        toggle.disabled = false
      }
      return
    }

    const edit = event.target.closest('[data-edit]')
    if (edit) {
      const task = tasks.find((entry) => entry.id === edit.dataset.edit)
      if (task)
        taskModal(ctx, {
          task,
          clients,
          orders,
          onSaved: () => ctx.reload(),
        })
      return
    }

    const remove = event.target.closest('[data-delete]')
    if (remove) {
      const task = tasks.find((entry) => entry.id === remove.dataset.delete)
      if (!task) return
      const confirmed = await confirmAction({
        title: 'Eliminar tarea',
        message: `¿Querés eliminar <strong>${esc(task.title)}</strong>? Esta acción no se puede deshacer.`,
        confirmLabel: 'Eliminar tarea',
      })
      if (!confirmed) return
      try {
        await ctx.api.tasks.remove(task.id)
        toast('Tarea eliminada.')
        await ctx.reload()
      } catch (error) {
        toast(error.message || 'No se pudo eliminar la tarea.', 'error')
      }
      return
    }

    const button = event.target.closest('[data-action]')
    if (!button) return

    if (button.dataset.action === 'new-task') {
      taskModal(ctx, { clients, orders, onSaved: () => ctx.reload() })
    }

    if (button.dataset.action === 'clear') {
      query = ''
      if (search) search.value = ''
      if (clear) clear.hidden = true
      paint()
    }
  })

  paint()
}
