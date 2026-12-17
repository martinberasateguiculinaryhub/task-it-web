import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TaskType, RepeatType, toEpochDay, fromEpochDay, toIso, fromIso, weekdayIndex, addMonths,
  nextMatching, nextDue, complete, parseTags, allTags, bucketize, reminderDate, normalizeTask,
} from '../src/logic.js';

const day = (iso) => fromIso(iso);
const iso = (n) => toIso(n);

const base = (over = {}) => ({
  id: 'a', title: 'x', notes: '', type: TaskType.SPORADIC, dueDay: null,
  repeatType: RepeatType.DAYS, repeatInterval: 1, weekdaysMask: 0, done: false,
  lastDoneDay: null, timesDone: 0, createdAt: 1, tags: '', reminderMinute: null, ...over,
});

test('epoch day <-> iso <-> Date', () => {
  assert.equal(day('1970-01-01'), 0);
  assert.equal(iso(day('2026-12-14')), '2026-12-14');
  assert.equal(toEpochDay(fromEpochDay(day('2026-12-14'))), day('2026-12-14'));
  assert.equal(fromIso('2026-02-30'), null);
  assert.equal(fromIso('nope'), null);
  assert.equal(fromIso(''), null);
});

test('weekdayIndex: 0 = lunes', () => {
  assert.equal(weekdayIndex(day('2026-12-14')), 0); // lunes
  assert.equal(weekdayIndex(day('2026-12-20')), 6); // domingo
  assert.equal(weekdayIndex(day('1970-01-01')), 3); // jueves
  assert.equal(weekdayIndex(day('1969-12-31')), 2); // miércoles (días negativos)
});

test('addMonths ajusta al último día del mes', () => {
  assert.equal(iso(addMonths(day('2026-01-31'), 1)), '2026-02-28');
  assert.equal(iso(addMonths(day('2028-01-31'), 1)), '2028-02-29');
  assert.equal(iso(addMonths(day('2026-11-15'), 3)), '2027-02-15');
  assert.equal(iso(addMonths(day('2026-12-14'), 12)), '2027-12-14');
});

test('nextMatching', () => {
  const monWedFri = 0b0010101; // lun, mié, vie
  assert.equal(iso(nextMatching(day('2026-12-14'), monWedFri)), '2026-12-14'); // lunes
  assert.equal(iso(nextMatching(day('2026-12-15'), monWedFri)), '2026-12-16'); // martes -> miércoles
  assert.equal(iso(nextMatching(day('2026-12-19'), monWedFri)), '2026-12-21'); // sábado -> lunes
  assert.equal(nextMatching(day('2026-12-14'), 0), null);
});

test('nextDue por tipo de repetición', () => {
  const today = day('2026-12-14');
  assert.equal(iso(nextDue(base({ repeatType: RepeatType.DAYS, repeatInterval: 3 }), today)), '2026-12-17');
  assert.equal(iso(nextDue(base({ repeatType: RepeatType.MONTHS, repeatInterval: 2 }), today)), '2027-02-14');
  assert.equal(iso(nextDue(base({ repeatType: RepeatType.WEEKDAYS, weekdaysMask: 0b0000001 }), today)), '2026-12-21');
  assert.equal(iso(nextDue(base({ repeatType: RepeatType.WEEKDAYS, weekdaysMask: 0 }), today)), '2026-12-21');
  assert.equal(iso(nextDue(base({ repeatInterval: 0 }), today)), '2026-12-15'); // intervalo inválido -> 1
});

test('complete: esporádica pasa a hecha, rutina se reprograma', () => {
  const today = day('2026-12-14');
  const s = complete(base({ dueDay: today }), today);
  assert.equal(s.done, true);
  assert.equal(s.lastDoneDay, today);
  assert.equal(s.timesDone, 1);
  assert.equal(s.dueDay, today);

  const r = complete(base({ type: TaskType.ROUTINE, dueDay: today - 5, repeatInterval: 3 }), today);
  assert.equal(r.done, false);
  assert.equal(iso(r.dueDay), '2026-12-17'); // desde hoy, no desde la fecha atrasada
  assert.equal(r.timesDone, 1);
});

test('complete no modifica la tarea original', () => {
  const t = base({ dueDay: 10 });
  complete(t, 10);
  assert.equal(t.done, false);
  assert.equal(t.timesDone, 0);
});

test('parseTags', () => {
  assert.deepEqual(parseTags('Casa, #trabajo ;  casa , ,'), ['casa', 'trabajo']);
  assert.deepEqual(parseTags(''), []);
  assert.deepEqual(parseTags(null), []);
  assert.deepEqual(parseTags('##x'), ['x']);
});

test('allTags ordenadas y sin repetir', () => {
  assert.deepEqual(allTags([base({ tags: 'b,a' }), base({ tags: 'a,c' })]), ['a', 'b', 'c']);
});

test('bucketize reparte en pestañas y ordena', () => {
  const today = day('2026-12-14');
  const tasks = [
    base({ id: '1', dueDay: today - 2 }),                                   // atrasada
    base({ id: '2', dueDay: today }),                                       // hoy
    base({ id: '3', dueDay: today + 3 }),                                   // próxima
    base({ id: '4' }),                                                      // sin fecha
    base({ id: '5', type: TaskType.ROUTINE, dueDay: today + 1 }),           // rutina futura
    base({ id: '6', type: TaskType.ROUTINE, dueDay: today }),               // rutina de hoy
    base({ id: '7', done: true, lastDoneDay: today - 1 }),
    base({ id: '8', done: true, lastDoneDay: today }),
  ];
  const b = bucketize(tasks, today);
  assert.deepEqual(b.today.map((t) => t.id), ['1', '2', '6']);
  assert.deepEqual(b.upcoming.map((t) => t.id), ['5', '3', '4']); // por fecha, sin fecha al final
  assert.deepEqual(b.routines.map((t) => t.id), ['6', '5']);
  assert.deepEqual(b.done.map((t) => t.id), ['8', '7']);
});

test('bucketize filtra por etiqueta', () => {
  const today = 100;
  const tasks = [base({ id: '1', dueDay: today, tags: 'casa' }), base({ id: '2', dueDay: today, tags: 'trabajo' })];
  assert.deepEqual(bucketize(tasks, today, 'casa').today.map((t) => t.id), ['1']);
});

test('reminderDate', () => {
  const t = base({ dueDay: day('2026-12-14'), reminderMinute: 18 * 60 + 5 });
  const d = reminderDate(t);
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 14);
  assert.equal(d.getHours(), 18);
  assert.equal(d.getMinutes(), 5);
  assert.equal(reminderDate(base({ dueDay: 5 })), null);
  assert.equal(reminderDate(base({ dueDay: 5, reminderMinute: 60, done: true })), null);
});

test('normalizeTask limpia y valida', () => {
  const today = day('2026-12-14');
  assert.equal(normalizeTask(null), null);
  assert.equal(normalizeTask({ title: '   ' }), null);
  assert.equal(normalizeTask('hola'), null);

  const r = normalizeTask({ id: 7, title: ' Regar ', type: 'ROUTINE', done: true, repeatInterval: 9999, tags: 'Casa, #casa', weekdaysMask: 255, reminderMinute: 2000 }, today);
  assert.equal(r.id, '7');
  assert.equal(r.title, 'Regar');
  assert.equal(r.dueDay, today);       // las rutinas siempre tienen fecha
  assert.equal(r.done, false);         // y nunca quedan "hechas"
  assert.equal(r.repeatInterval, 365);
  assert.equal(r.tags, 'casa');
  assert.equal(r.weekdaysMask, 127);
  assert.equal(r.reminderMinute, null);

  const s = normalizeTask({ title: 'x', type: 'raro', repeatType: 'raro', reminderMinute: 60 }, today);
  assert.equal(s.type, TaskType.SPORADIC);
  assert.equal(s.repeatType, RepeatType.DAYS);
  assert.equal(s.reminderMinute, null); // sin fecha no hay aviso
  assert.ok(s.id.length > 0);
});
