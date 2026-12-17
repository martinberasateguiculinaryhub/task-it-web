// Textos en inglés y español. El idioma se detecta del navegador y se puede cambiar en Ajustes.

const dict = {
  en: {
    fab: 'Task It!',
    tab_today: 'Today', tab_upcoming: 'Upcoming', tab_routines: 'Routines', tab_done: 'Done',
    empty_today: 'Nothing due today 🎉',
    empty_upcoming: 'No upcoming tasks.',
    empty_routines: 'No routines yet. Create one with “Task It!”.',
    empty_done: "You haven't completed any task yet.",
    all_tags: 'All',
    tags_label: 'Filter by tag',
    undo: 'Undo',
    msg_routine_done: 'Routine done, rescheduled',
    msg_task_done: 'Task completed',
    msg_task_deleted: 'Task deleted',
    msg_saved: 'Saved',
    done_today: 'Done today',
    done_when: 'Done {0}',
    next_when: 'next: {0}',
    due_today: 'Today', due_tomorrow: 'Tomorrow', due_yesterday: 'Yesterday',
    overdue_days_one: 'Overdue {0} day', overdue_days_other: 'Overdue {0} days',
    every_n_days_one: 'Every day', every_n_days_other: 'Every {0} days',
    every_n_months_one: 'Every month', every_n_months_other: 'Every {0} months',
    new_task: 'New task', edit_task: 'Edit task',
    field_title: 'Title', field_notes: 'Notes (optional)',
    label_type: 'Type', type_sporadic: 'One-off', type_routine: 'Routine',
    label_first_time: 'First time', label_due_date: 'Due date',
    label_reminder: 'Reminder', reminder_time: 'Reminder time',
    reminder_needs_date: 'Set a date to enable the reminder',
    clear: 'Clear',
    field_tags: 'Tags (comma-separated)', tags_placeholder: 'home, work',
    label_repeats: 'Repeats',
    repeat_days: 'Every N days', repeat_weekdays: 'Days of the week', repeat_months: 'Every N months',
    pick_one_day: 'Pick at least one day',
    field_every_days: 'Every how many days', field_every_months: 'Every how many months',
    error_title: 'Write a title',
    delete: 'Delete', save: 'Save', cancel: 'Cancel', close: 'Close',
    settings: 'Settings',
    language: 'Language',
    theme: 'Theme', theme_auto: 'Auto', theme_light: 'Light', theme_dark: 'Dark',
    notifications: 'Notifications',
    notif_enable: 'Enable notifications',
    notif_on: 'Notifications are on',
    notif_blocked: 'Blocked in your browser settings',
    notif_unsupported: 'Not supported in this browser',
    notif_note: "Reminders appear while Task It! is open or installed on your device. Browsers can't wake a page that is fully closed.",
    notif_done: 'Done',
    notif_fallback: 'You have a pending task',
    data_title: 'Your data',
    data_note: 'Tasks are saved only in this browser. Export a backup to keep them safe or move them to another device.',
    export: 'Export backup', import: 'Import backup',
    import_confirm: 'Replace your {0} tasks with the {1} in this file?',
    import_ok: '{0} tasks imported',
    import_error: "That file isn't a valid Task It! backup.",
    storage_error: "Couldn't save: browser storage is full or blocked.",
    install: 'Install app',
  },
  es: {
    fab: 'Task It!',
    tab_today: 'Hoy', tab_upcoming: 'Próximas', tab_routines: 'Rutinas', tab_done: 'Hechas',
    empty_today: 'Nada pendiente para hoy 🎉',
    empty_upcoming: 'No hay tareas próximas.',
    empty_routines: 'Aún no tienes rutinas. Crea una con «Task It!».',
    empty_done: 'Todavía no has completado ninguna tarea.',
    all_tags: 'Todas',
    tags_label: 'Filtrar por etiqueta',
    undo: 'Deshacer',
    msg_routine_done: 'Rutina hecha, reprogramada',
    msg_task_done: 'Tarea completada',
    msg_task_deleted: 'Tarea eliminada',
    msg_saved: 'Guardada',
    done_today: 'Hecha hoy',
    done_when: 'Hecha {0}',
    next_when: 'próxima: {0}',
    due_today: 'Hoy', due_tomorrow: 'Mañana', due_yesterday: 'Ayer',
    overdue_days_one: 'Atrasada {0} día', overdue_days_other: 'Atrasada {0} días',
    every_n_days_one: 'Cada día', every_n_days_other: 'Cada {0} días',
    every_n_months_one: 'Cada mes', every_n_months_other: 'Cada {0} meses',
    new_task: 'Nueva tarea', edit_task: 'Editar tarea',
    field_title: 'Título', field_notes: 'Notas (opcional)',
    label_type: 'Tipo', type_sporadic: 'Esporádica', type_routine: 'Rutina',
    label_first_time: 'Primera vez', label_due_date: 'Fecha límite',
    label_reminder: 'Recordatorio', reminder_time: 'Hora del aviso',
    reminder_needs_date: 'Pon una fecha para poder activar el aviso',
    clear: 'Quitar',
    field_tags: 'Etiquetas (separadas por comas)', tags_placeholder: 'casa, trabajo',
    label_repeats: 'Se repite',
    repeat_days: 'Cada N días', repeat_weekdays: 'Días de la semana', repeat_months: 'Cada N meses',
    pick_one_day: 'Elige al menos un día',
    field_every_days: 'Cada cuántos días', field_every_months: 'Cada cuántos meses',
    error_title: 'Escribe un título',
    delete: 'Eliminar', save: 'Guardar', cancel: 'Cancelar', close: 'Cerrar',
    settings: 'Ajustes',
    language: 'Idioma',
    theme: 'Tema', theme_auto: 'Automático', theme_light: 'Claro', theme_dark: 'Oscuro',
    notifications: 'Notificaciones',
    notif_enable: 'Activar notificaciones',
    notif_on: 'Notificaciones activadas',
    notif_blocked: 'Bloqueadas en los ajustes del navegador',
    notif_unsupported: 'No disponibles en este navegador',
    notif_note: 'Los avisos aparecen mientras Task It! está abierta o instalada en tu dispositivo. Los navegadores no pueden despertar una página totalmente cerrada.',
    notif_done: 'Hecho',
    notif_fallback: 'Tienes una tarea pendiente',
    data_title: 'Tus datos',
    data_note: 'Las tareas se guardan solo en este navegador. Exporta una copia para guardarlas o pasarlas a otro dispositivo.',
    export: 'Exportar copia', import: 'Importar copia',
    import_confirm: '¿Reemplazar tus {0} tareas por las {1} de este archivo?',
    import_ok: '{0} tareas importadas',
    import_error: 'Ese archivo no es una copia válida de Task It!.',
    storage_error: 'No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado.',
    install: 'Instalar app',
  },
};

export const LANGS = ['en', 'es'];
const LANG_KEY = 'taskit.lang';
let lang = 'en';

export function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch { /* almacenamiento no disponible */ }
  const nav = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
  return nav.startsWith('es') ? 'es' : 'en';
}

export function setLang(next) {
  if (!LANGS.includes(next)) return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, next); } catch { /* ignorar */ }
}

export const getLang = () => lang;
export function initLang() { lang = detectLang(); return lang; }

const fill = (s, args) => s.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));

export function t(key, ...args) {
  return fill(dict[lang][key] ?? dict.en[key] ?? key, args);
}

/** Plural simple (uno / otros), igual en inglés y español. */
export function tp(key, n) {
  return t(`${key}_${n === 1 ? 'one' : 'other'}`, n);
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function weekdayShort(index) {
  // 2024-01-01 fue lunes
  return capitalize(new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(new Date(2024, 0, 1 + index))).replace(/\.$/, '');
}

export function timeLabel(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** "Hoy", "Mañana", "Atrasada 2 días", "Mié 16 dic"... */
export function dateLabel(day, today, fromEpochDay) {
  const diff = day - today;
  if (diff === 0) return t('due_today');
  if (diff === 1) return t('due_tomorrow');
  if (diff === -1) return t('due_yesterday');
  if (diff < -1) return tp('overdue_days', -diff);
  return capitalize(
    new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short' }).format(fromEpochDay(day)),
  );
}

export function repeatLabel(task) {
  const n = Math.max(1, task.repeatInterval | 0);
  if (task.repeatType === 'MONTHS') return tp('every_n_months', n);
  if (task.repeatType === 'WEEKDAYS') {
    const days = [...Array(7).keys()].filter((i) => task.weekdaysMask & (1 << i));
    return days.length === 7 ? tp('every_n_days', 1) : days.map(weekdayShort).join(', ');
  }
  return tp('every_n_days', n);
}

export function longDate(date) {
  return capitalize(new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(date));
}
