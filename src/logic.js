// Lógica pura (sin DOM) de Task It!: fechas, rutinas, etiquetas, filtros y normalización.
// Las fechas se guardan como "días desde 1970-01-01" (calendario local), igual que la app Android.

export const DAY_MS = 86_400_000;

export const TaskType = Object.freeze({ SPORADIC: 'SPORADIC', ROUTINE: 'ROUTINE' });
export const RepeatType = Object.freeze({ DAYS: 'DAYS', WEEKDAYS: 'WEEKDAYS', MONTHS: 'MONTHS' });

/* ---------- Fechas ---------- */

export function toEpochDay(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** Medianoche local del día indicado. */
export function fromEpochDay(n) {
  const d = new Date(n * DAY_MS);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function toIso(n) {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** "2026-12-14" -> día epoch, o null si no es una fecha válida. */
export function fromIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
  return Math.floor(ms / DAY_MS);
}

/** 0 = lunes ... 6 = domingo. */
export function weekdayIndex(epochDay) {
  return (((epochDay + 3) % 7) + 7) % 7; // 1970-01-01 fue jueves
}

function daysInMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** Suma meses ajustando al último día del mes si hace falta (31 ene + 1 mes = 28/29 feb). */
export function addMonths(epochDay, months) {
  const d = new Date(epochDay * DAY_MS);
  const total = d.getUTCMonth() + months;
  const year = d.getUTCFullYear() + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const day = Math.min(d.getUTCDate(), daysInMonth(year, month));
  return Math.floor(Date.UTC(year, month, day) / DAY_MS);
}

/* ---------- Rutinas ---------- */

/** Primer día >= from cuyo día de la semana está marcado en la máscara (bit 0 = lunes), o null. */
export function nextMatching(from, mask) {
  if ((mask & 0x7f) === 0) return null;
  for (let i = 0; i < 7; i++) {
    const d = from + i;
    if (mask & (1 << weekdayIndex(d))) return d;
  }
  return null;
}

/** Próxima fecha de una rutina que acaba de completarse en `today`. */
export function nextDue(task, today) {
  const n = Math.max(1, Math.trunc(task.repeatInterval) || 1);
  switch (task.repeatType) {
    case RepeatType.MONTHS:
      return addMonths(today, n);
    case RepeatType.WEEKDAYS:
      return nextMatching(today + 1, task.weekdaysMask) ?? today + 7;
    default:
      return today + n;
  }
}

/** Marca la tarea como hecha hoy. Las rutinas se reprograman; las esporádicas pasan a "hechas". */
export function complete(task, today) {
  const base = { ...task, lastDoneDay: today, timesDone: (task.timesDone || 0) + 1 };
  return task.type === TaskType.ROUTINE
    ? { ...base, dueDay: nextDue(task, today) }
    : { ...base, done: true };
}

/* ---------- Etiquetas ---------- */

export function parseTags(text) {
  const seen = new Set();
  for (const raw of String(text ?? '').split(/[,;]/)) {
    const tag = raw.trim().replace(/^#+/, '').trim().toLowerCase();
    if (tag) seen.add(tag);
  }
  return [...seen];
}

export const tagList = (task) => parseTags(task.tags);

export function allTags(tasks) {
  return [...new Set(tasks.flatMap(tagList))].sort((a, b) => a.localeCompare(b));
}

/* ---------- Listas ---------- */

/** Pendientes primero, luego por fecha (sin fecha al final), luego las más nuevas. */
export function compareTasks(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if ((a.dueDay == null) !== (b.dueDay == null)) return a.dueDay == null ? 1 : -1;
  if (a.dueDay != null && a.dueDay !== b.dueDay) return a.dueDay - b.dueDay;
  return (b.createdAt || 0) - (a.createdAt || 0);
}

/** Reparte las tareas en las cuatro pestañas, aplicando el filtro de etiqueta si lo hay. */
export function bucketize(tasks, today, tag = null) {
  const visible = tag ? tasks.filter((t) => tagList(t).includes(tag)) : tasks;
  const sorted = [...visible].sort(compareTasks);
  return {
    today: sorted.filter((t) => !t.done && t.dueDay != null && t.dueDay <= today),
    upcoming: sorted.filter((t) => !t.done && (t.dueDay == null || t.dueDay > today)),
    routines: sorted.filter((t) => t.type === TaskType.ROUTINE),
    done: sorted.filter((t) => t.done).sort((a, b) => (b.lastDoneDay || 0) - (a.lastDoneDay || 0)),
  };
}

/* ---------- Recordatorios ---------- */

/** Fecha y hora exactas del aviso, o null si la tarea no tiene aviso. */
export function reminderDate(task) {
  if (task.done || task.dueDay == null || task.reminderMinute == null) return null;
  const d = fromEpochDay(task.dueDay);
  d.setHours(Math.floor(task.reminderMinute / 60), task.reminderMinute % 60, 0, 0);
  return d;
}

/* ---------- Normalización (datos guardados o importados) ---------- */

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

const isInt = (v) => typeof v === 'number' && Number.isInteger(v);

/** Valida y limpia una tarea de cualquier origen. Devuelve null si no es utilizable. */
export function normalizeTask(raw, today = toEpochDay(new Date()), now = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title ?? '').trim().slice(0, 200);
  if (!title) return null;

  const type = raw.type === TaskType.ROUTINE ? TaskType.ROUTINE : TaskType.SPORADIC;
  let dueDay = isInt(raw.dueDay) ? raw.dueDay : null;
  if (type === TaskType.ROUTINE && dueDay == null) dueDay = today;

  const repeatType = Object.values(RepeatType).includes(raw.repeatType) ? raw.repeatType : RepeatType.DAYS;
  const interval = Math.min(365, Math.max(1, Math.trunc(Number(raw.repeatInterval)) || 1));
  const minute = isInt(raw.reminderMinute) && raw.reminderMinute >= 0 && raw.reminderMinute < 1440
    ? raw.reminderMinute
    : null;

  return {
    id: raw.id != null && raw.id !== '' ? String(raw.id) : newId(),
    title,
    notes: String(raw.notes ?? '').slice(0, 2000),
    type,
    dueDay,
    repeatType,
    repeatInterval: interval,
    weekdaysMask: (Number(raw.weekdaysMask) || 0) & 0x7f,
    done: type === TaskType.ROUTINE ? false : raw.done === true,
    lastDoneDay: isInt(raw.lastDoneDay) ? raw.lastDoneDay : null,
    timesDone: isInt(raw.timesDone) && raw.timesDone > 0 ? raw.timesDone : 0,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : now,
    tags: parseTags(raw.tags).join(','),
    reminderMinute: dueDay == null ? null : minute,
  };
}
