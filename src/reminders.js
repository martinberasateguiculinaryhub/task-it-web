// Avisos: se comprueban mientras la app está abierta o instalada.
// Un navegador no puede despertar una página cerrada sin un servidor de notificaciones push.
import { reminderDate, tagList } from './logic.js';
import { t } from './i18n.js';

const KEY = 'taskit.notified';
const GRACE_MS = 12 * 3600 * 1000; // avisa tarde si se abrió la app hasta 12 h después de la hora
let timer = null;

export function permission() {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

function readSeen() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}

function writeSeen(map) {
  try { localStorage.setItem(KEY, JSON.stringify(map)); } catch { /* ignorar */ }
}

async function show(task) {
  const body = task.notes?.split('\n')[0]
    || tagList(task).map((x) => `#${x}`).join(' ')
    || t('notif_fallback');
  const options = {
    body,
    tag: `task-${task.id}`,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    data: { id: task.id },
    actions: [{ action: 'done', title: t('notif_done') }],
  };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) return await reg.showNotification(task.title, options);
  } catch { /* cae al constructor */ }
  delete options.actions; // el constructor no admite botones
  new Notification(task.title, options);
}

export async function check(tasks) {
  if (permission() !== 'granted') return;
  const seen = readSeen();
  const now = Date.now();
  let changed = false;

  for (const task of tasks) {
    const when = reminderDate(task);
    if (!when) continue;
    const ms = when.getTime();
    if (now < ms || now - ms > GRACE_MS) continue;
    const key = `${task.id}:${task.dueDay}:${task.reminderMinute}`;
    if (seen[key]) continue;
    seen[key] = now;
    changed = true;
    try { await show(task); } catch { /* ignorar */ }
  }

  for (const [key, at] of Object.entries(seen)) {
    if (now - at > 7 * 86400000) { delete seen[key]; changed = true; }
  }
  if (changed) writeSeen(seen);
}

export function start(getTasks) {
  stop();
  const tick = () => check(getTasks());
  tick();
  timer = setInterval(tick, 20_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}

export function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}
