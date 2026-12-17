// Guardado local en el navegador (localStorage). Nada sale del dispositivo.
import { normalizeTask } from './logic.js';

const KEY = 'taskit.v1';

export function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
    const list = Array.isArray(parsed.tasks) ? parsed.tasks : [];
    return list.map((raw) => normalizeTask(raw)).filter(Boolean);
  } catch {
    return [];
  }
}

/** Devuelve false si el navegador no deja guardar (lleno o bloqueado). */
export function save(tasks) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, tasks }));
    return true;
  } catch {
    return false;
  }
}

export function exportJson(tasks) {
  return JSON.stringify({ app: 'task-it', version: 1, exportedAt: new Date().toISOString(), tasks }, null, 2);
}

/** Acepta una copia de Task It! (o una lista suelta). Devuelve las tareas o null si no es válida. */
export function parseImport(text) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data?.tasks;
    if (!Array.isArray(list)) return null;
    const tasks = list.map((raw) => normalizeTask(raw)).filter(Boolean);
    return list.length > 0 && tasks.length === 0 ? null : tasks;
  } catch {
    return null;
  }
}
