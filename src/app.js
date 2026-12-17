import {
  TaskType, RepeatType, toEpochDay, fromEpochDay, toIso, fromIso, complete, nextMatching,
  parseTags, tagList, allTags, bucketize, normalizeTask,
} from './logic.js';
import {
  initLang, setLang, getLang, LANGS, t, tp, dateLabel, repeatLabel, weekdayShort, timeLabel, longDate,
} from './i18n.js';
import { load, save, exportJson, parseImport } from './store.js';
import * as reminders from './reminders.js';

initLang();

const THEME_KEY = 'taskit.theme';
const TABS = ['today', 'upcoming', 'routines', 'done'];

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const nowDay = () => toEpochDay(new Date());

const state = { tasks: load(), tab: 'today', tag: null, editing: null, today: nowDay() };

/* ---------- Utilidades de DOM (todo el texto del usuario entra como texto, nunca como HTML) ---------- */

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

function bellIcon() {
  const span = document.createElement('span');
  span.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 21h4"/></svg>';
  return span.firstChild;
}

function applyI18n() {
  document.documentElement.lang = getLang();
  for (const el of $$('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of $$('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh);
  for (const el of $$('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of $$('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
}

function safeGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function safeSet(key, value) { try { localStorage.setItem(key, value); } catch { /* ignorar */ } }

function applyTheme() {
  const pref = safeGet(THEME_KEY) || 'auto';
  if (pref === 'light' || pref === 'dark') document.documentElement.dataset.theme = pref;
  else delete document.documentElement.dataset.theme;
}

/* ---------- Datos ---------- */

function commit(tasks) {
  state.tasks = tasks;
  if (!save(tasks)) toast(t('storage_error'));
  render();
  reminders.check(state.tasks);
}

/** Sustituye la tarea con el mismo id, o la añade si no existe (deshacer un borrado). */
function replace(task) {
  const exists = state.tasks.some((x) => x.id === task.id);
  commit(exists ? state.tasks.map((x) => (x.id === task.id ? task : x)) : [...state.tasks, task]);
}

function toggle(task, checked) {
  if (task.done && !checked) {
    replace({ ...task, done: false });
    return;
  }
  if (!task.done && checked) completeTask(task);
}

function completeTask(task) {
  const next = complete(task, nowDay());
  replace(next);
  toast(t(next.type === TaskType.ROUTINE ? 'msg_routine_done' : 'msg_task_done'), () => replace(task));
}

function completeById(id) {
  const task = state.tasks.find((x) => x.id === id);
  if (task && !task.done) completeTask(task);
}

/* ---------- Pintado ---------- */

function render() {
  state.today = nowDay();
  const tags = allTags(state.tasks);
  if (state.tag && !tags.includes(state.tag)) state.tag = null;
  const buckets = bucketize(state.tasks, state.today, state.tag);

  $('#today-date').textContent = longDate(new Date());

  $('#tabs').replaceChildren(...TABS.map((id) => {
    const n = buckets[id].length;
    return h('button', {
      type: 'button',
      class: 'tab',
      'aria-current': state.tab === id ? 'page' : null,
      onclick: () => { state.tab = id; render(); },
    }, t(`tab_${id}`), n > 0 && id !== 'done' ? h('span', { class: 'count' }, `(${n})`) : null);
  }));

  $('#tags').replaceChildren(...(tags.length === 0 ? [] : [
    pill(t('all_tags'), state.tag === null, () => { state.tag = null; render(); }),
    ...tags.map((tag) => pill(`#${tag}`, state.tag === tag, () => { state.tag = state.tag === tag ? null : tag; render(); })),
  ]));

  const items = buckets[state.tab];
  $('#list').replaceChildren(...items.map(noteItem));
  const empty = $('#empty');
  empty.hidden = items.length > 0;
  empty.textContent = t(`empty_${state.tab}`);
}

function pill(label, pressed, onclick) {
  return h('button', { type: 'button', class: 'pill', 'aria-pressed': String(pressed), onclick }, label);
}

function noteItem(task) {
  const today = state.today;
  const due = task.dueDay;
  const overdue = !task.done && due != null && due < today;
  const lower = (day) => dateLabel(day, today, fromEpochDay).toLowerCase();

  const parts = [];
  if (task.type === TaskType.ROUTINE) {
    if (task.lastDoneDay === today) parts.push(t('done_today'));
    parts.push(repeatLabel(task));
    if (due != null) parts.push(t('next_when', lower(due)));
  } else if (task.done) {
    if (task.lastDoneDay != null) parts.push(t('done_when', lower(task.lastDoneDay)));
  } else if (due != null) {
    parts.push(dateLabel(due, today, fromEpochDay));
  }
  if (!task.done && task.reminderMinute != null) {
    parts.push(h('span', { class: 'note-meta' }, bellIcon(), timeLabel(task.reminderMinute)));
  }
  const tags = tagList(task);
  if (tags.length) parts.push(tags.map((x) => `#${x}`).join(' '));
  if (task.notes.trim()) parts.push(task.notes.trim().split('\n')[0]);

  const meta = parts.flatMap((p, i) => {
    const item = h('span', {}, p);
    return i === 0 ? [item] : [h('span', { 'aria-hidden': 'true' }, '·'), item];
  });

  return h('li', { class: `note ${task.type === TaskType.ROUTINE ? 'routine' : 'sporadic'}${task.done ? ' done' : ''}` },
    h('label', { class: 'check-wrap' },
      h('input', {
        type: 'checkbox',
        class: 'check',
        checked: task.done,
        'aria-label': task.title,
        onchange: (e) => toggle(task, e.target.checked),
      })),
    h('button', { type: 'button', class: 'note-body', onclick: () => openEditor(task) },
      h('span', { class: 'note-title' }, task.title),
      meta.length ? h('span', { class: `note-meta${overdue ? ' overdue' : ''}` }, meta) : null));
}

/* ---------- Aviso con "Deshacer" ---------- */

let toastTimer = null;

function hideToast() {
  clearTimeout(toastTimer);
  $('#toast').hidden = true;
}

function toast(message, onUndo) {
  $('#toast-text').textContent = message;
  const btn = $('#toast-undo');
  btn.hidden = !onUndo;
  btn.textContent = t('undo');
  btn.onclick = () => { hideToast(); onUndo?.(); };
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, onUndo ? 6000 : 3500);
}

/* ---------- Editor ---------- */

const editor = $('#editor');
const form = $('#editor-form');

const getRadio = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
const setRadio = (name, value) => {
  const el = form.querySelector(`input[name="${name}"][value="${value}"]`);
  if (el) el.checked = true;
};

function buildWeekdays(mask) {
  $('#f-weekdays').replaceChildren(...[...Array(7).keys()].map((i) =>
    h('label', { class: 'chip' },
      h('input', { type: 'checkbox', name: 'wd', value: String(i), checked: (mask & (1 << i)) !== 0 }),
      h('span', {}, weekdayShort(i)))));
}

function renderTagSuggestions() {
  const current = parseTags($('#f-tags').value);
  $('#f-tag-suggestions').replaceChildren(...allTags(state.tasks).map((tag) =>
    h('button', {
      type: 'button',
      class: 'chip-btn',
      'aria-pressed': String(current.includes(tag)),
      onclick: () => {
        const list = parseTags($('#f-tags').value);
        $('#f-tags').value = (list.includes(tag) ? list.filter((x) => x !== tag) : [...list, tag]).join(', ');
        renderTagSuggestions();
      },
    }, `#${tag}`)));
}

function syncEditor() {
  const routine = getRadio('type') === TaskType.ROUTINE;
  const dateInput = $('#f-date');
  if (routine && !dateInput.value) dateInput.value = toIso(nowDay());

  $('#f-date-label').textContent = t(routine ? 'label_first_time' : 'label_due_date');
  $('#f-date-clear').hidden = routine;
  $('#f-routine').hidden = !routine;

  const repeat = getRadio('repeat');
  $('#f-interval-wrap').hidden = repeat === RepeatType.WEEKDAYS;
  $('#f-weekdays').hidden = repeat !== RepeatType.WEEKDAYS;
  $('#f-interval-label').textContent = t(repeat === RepeatType.MONTHS ? 'field_every_months' : 'field_every_days');

  const hasDate = Boolean(dateInput.value);
  if (!hasDate) $('#f-time').value = '';
  $('#f-time').disabled = !hasDate;
  $('#f-time-clear').disabled = !hasDate;
  $('#f-reminder-hint').hidden = hasDate;
}

function openEditor(task) {
  state.editing = task ?? null;
  const v = task ?? {
    title: '', notes: '', type: TaskType.SPORADIC, dueDay: null, repeatType: RepeatType.DAYS,
    repeatInterval: 1, weekdaysMask: 0, tags: '', reminderMinute: null,
  };
  $('#editor-title').textContent = t(task ? 'edit_task' : 'new_task');
  $('#f-title').value = v.title;
  $('#f-notes').value = v.notes;
  setRadio('type', v.type);
  setRadio('repeat', v.repeatType);
  $('#f-date').value = v.dueDay != null ? toIso(v.dueDay) : '';
  $('#f-time').value = v.reminderMinute != null ? timeLabel(v.reminderMinute) : '';
  $('#f-interval').value = String(v.repeatInterval);
  $('#f-tags').value = parseTags(v.tags).join(', ');
  buildWeekdays(v.weekdaysMask);
  $('#f-delete').hidden = !task;
  $('#f-error').hidden = true;
  syncEditor();
  renderTagSuggestions();
  editor.showModal();
  if (!task) $('#f-title').focus();
}

function showError(key, focusSelector) {
  const err = $('#f-error');
  err.textContent = t(key);
  err.hidden = false;
  if (focusSelector) $(focusSelector)?.focus();
}

form.addEventListener('change', syncEditor);
form.addEventListener('input', (e) => { if (e.target.id === 'f-tags') renderTagSuggestions(); });
$('#f-date-clear').addEventListener('click', () => { $('#f-date').value = ''; syncEditor(); });
$('#f-time-clear').addEventListener('click', () => { $('#f-time').value = ''; });
$('#editor-close').addEventListener('click', () => editor.close());
$('#f-cancel').addEventListener('click', () => editor.close());
editor.addEventListener('click', (e) => { if (e.target === editor) editor.close(); });

$('#f-delete').addEventListener('click', () => {
  const task = state.editing;
  if (!task) return;
  commit(state.tasks.filter((x) => x.id !== task.id));
  editor.close();
  toast(t('msg_task_deleted'), () => replace(task));
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#f-title').value.trim();
  const type = getRadio('type');
  const repeatType = getRadio('repeat');
  const mask = $$('#f-weekdays input:checked').reduce((m, el) => m | (1 << Number(el.value)), 0);

  if (!title) return showError('error_title', '#f-title');
  if (type === TaskType.ROUTINE && repeatType === RepeatType.WEEKDAYS && mask === 0) return showError('pick_one_day');

  let dueDay = fromIso($('#f-date').value);
  if (type === TaskType.ROUTINE && dueDay == null) dueDay = nowDay();
  if (type === TaskType.ROUTINE && repeatType === RepeatType.WEEKDAYS) dueDay = nextMatching(dueDay, mask) ?? dueDay;

  let reminderMinute = null;
  const time = /^(\d{2}):(\d{2})$/.exec($('#f-time').value);
  if (dueDay != null && time) reminderMinute = Number(time[1]) * 60 + Number(time[2]);

  const base = state.editing;
  const task = normalizeTask({
    ...(base ?? {}),
    id: base?.id,
    title,
    notes: $('#f-notes').value.trim(),
    type,
    dueDay,
    repeatType,
    repeatInterval: Number($('#f-interval').value),
    weekdaysMask: mask,
    tags: $('#f-tags').value,
    reminderMinute,
    createdAt: base?.createdAt ?? Date.now(),
  });
  if (!task) return showError('error_title', '#f-title');

  if (reminderMinute != null && reminders.permission() === 'default') {
    reminders.requestPermission().then(() => reminders.check(state.tasks));
  }
  replace(task);
  editor.close();
});

$('#fab').addEventListener('click', () => openEditor(null));

/* ---------- Ajustes ---------- */

const settings = $('#settings');
let installPrompt = null;

function radioChip(name, value, label, checked, onchange) {
  return h('label', { class: 'chip' },
    h('input', { type: 'radio', name, value, checked, onchange }),
    h('span', {}, label));
}

function renderSettings() {
  $('#s-lang').replaceChildren(...LANGS.map((l) =>
    radioChip('lang', l, l === 'es' ? 'Español' : 'English', getLang() === l, () => {
      setLang(l);
      applyI18n();
      render();
      renderSettings();
    })));

  const theme = safeGet(THEME_KEY) || 'auto';
  $('#s-theme').replaceChildren(...['auto', 'light', 'dark'].map((id) =>
    radioChip('theme', id, t(`theme_${id}`), theme === id, () => { safeSet(THEME_KEY, id); applyTheme(); })));

  const perm = reminders.permission();
  const btn = $('#s-notif');
  btn.disabled = perm !== 'default';
  btn.textContent = t({
    default: 'notif_enable', granted: 'notif_on', denied: 'notif_blocked', unsupported: 'notif_unsupported',
  }[perm] ?? 'notif_unsupported');

  $('#s-install').hidden = !installPrompt;
}

$('#btn-settings').addEventListener('click', () => { renderSettings(); settings.showModal(); });
$('#settings-close').addEventListener('click', () => settings.close());
settings.addEventListener('click', (e) => { if (e.target === settings) settings.close(); });

$('#s-notif').addEventListener('click', async () => {
  await reminders.requestPermission();
  renderSettings();
  reminders.check(state.tasks);
});

$('#s-export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([exportJson(state.tasks)], { type: 'application/json' }));
  const a = h('a', { href: url, download: `task-it-backup-${toIso(nowDay())}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$('#s-import').addEventListener('click', () => $('#s-file').click());
$('#s-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const imported = parseImport(await file.text());
  settings.close();
  if (!imported) return toast(t('import_error'));
  if (!confirm(t('import_confirm', state.tasks.length, imported.length))) return;
  commit(imported);
  toast(t('import_ok', imported.length));
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  $('#s-install').hidden = false;
});
window.addEventListener('appinstalled', () => { installPrompt = null; $('#s-install').hidden = true; });
$('#s-install').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('#s-install').hidden = true;
});

/* ---------- Arranque ---------- */

applyTheme();
applyI18n();
render();
reminders.start(() => state.tasks);

// "Hoy" cambia solo si la página queda abierta pasada la medianoche.
setInterval(() => { if (nowDay() !== state.today) render(); }, 60_000);

// Botón "Hecho" de la notificación.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'complete') completeById(e.data.id);
  });
}
const doneParam = new URLSearchParams(location.search).get('done');
if (doneParam) {
  completeById(doneParam);
  history.replaceState(null, '', location.pathname);
}
