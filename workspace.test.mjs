import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan } from './planner.mjs';
import { validateWorkspace, readWorkspace, persistWorkspace } from './workspace.mjs';
const key = 'synthetic-workspace';
const task = { id: 'recovery', title: 'Synthetic recovery task', due: '2027-01-12', minutes: 140 };
const baseline = () => ({ tasks: [{ ...task }], start: '2027-01-12', capacity: 120 });
function memory(raw = null) {
  return { raw, writes: 0, getItem() { return this.raw; }, setItem(k, value) { assert.equal(k, key); this.raw = value; this.writes++; } };
}
for (const start of ['', '2026-01-11']) {
  test(`Invalid start ${JSON.stringify(start)} cannot replace the last valid snapshot`, () => {
    const storage = memory();
    persistWorkspace(storage, key, baseline());
    const saved = storage.raw;
    assert.throws(() => persistWorkspace(storage, key, { ...baseline(), start }), /start date|starts more than a year/);
    assert.equal(storage.raw, saved);
    assert.equal(storage.writes, 1);
    const loaded = readWorkspace(storage.getItem(key));
    assert.deepEqual(loaded.tasks, [task]);
    assert.equal(loaded.start, '2027-01-12');
    persistWorkspace(storage, key, { ...loaded, start: '2027-01-13' });
    const recovered = readWorkspace(storage.raw);
    assert.deepEqual(recovered.tasks, [task]);
    assert.equal(plan(recovered.tasks, recovered.start, recovered.capacity).unscheduled, 140);
  });
  test(`Legacy invalid start ${JSON.stringify(start)} preserves recoverable tasks until correction`, () => {
    const raw = JSON.stringify({ ...baseline(), start });
    const storage = memory(raw);
    const loaded = readWorkspace(storage.raw);
    assert.deepEqual(loaded.tasks, [task]);
    assert.match(loaded.issue, /start date|starts more than a year/);
    assert.equal(storage.writes, 0);
    assert.equal(storage.raw, raw);
    assert.throws(() => persistWorkspace(storage, key, loaded));
    assert.equal(storage.raw, raw);
    persistWorkspace(storage, key, { ...loaded, start: '2027-01-13' });
    assert.equal(readWorkspace(storage.raw).issue, '');
    assert.deepEqual(readWorkspace(storage.raw).tasks, [task]);
  });
}
test('Legacy invalid capacity recovers tasks without mutating storage', () => {
  const storage = memory(JSON.stringify({ ...baseline(), capacity: 0 }));
  const loaded = readWorkspace(storage.raw);
  assert.deepEqual(loaded.tasks, [task]);
  assert.equal(loaded.capacity, 120);
  assert.match(loaded.issue, /daily focus time/);
  assert.equal(storage.writes, 0);
});
test('Ordinary saves, deletion, clear and sample replacement round-trip', () => {
  const storage = memory();
  const second = { id: 'second', title: 'Other task', due: '2027-01-13', minutes: 30 };
  persistWorkspace(storage, key, { ...baseline(), tasks: [task, second] });
  assert.equal(readWorkspace(storage.raw).tasks.length, 2);
  persistWorkspace(storage, key, { ...baseline(), tasks: [second] });
  assert.deepEqual(readWorkspace(storage.raw).tasks, [second]);
  persistWorkspace(storage, key, { ...baseline(), tasks: [] });
  assert.deepEqual(readWorkspace(storage.raw).tasks, []);
  const sample = { id: 'sample-1', title: 'Sample task', due: '2027-01-15', minutes: 90 };
  persistWorkspace(storage, key, { tasks: [sample], start: '2027-01-14', capacity: 120 });
  assert.deepEqual(readWorkspace(storage.raw).tasks, [sample]);
  assert.equal(storage.writes, 4);
});
test('Unreadable or invalid task data is rejected without writing', () => {
  for (const raw of ['{', 'null', JSON.stringify({ ...baseline(), tasks: [{ ...task, minutes: -1 }] })]) {
    const storage = memory(raw);
    assert.throws(() => readWorkspace(storage.raw));
    assert.equal(storage.raw, raw);
    assert.equal(storage.writes, 0);
  }
  assert.equal(readWorkspace(null), null);
});
test('Storage failure preserves the prior snapshot and validation does not alias task objects', () => {
  const storage = memory(JSON.stringify(baseline()));
  storage.setItem = () => { throw new Error('Quota exceeded'); };
  const saved = storage.raw;
  assert.throws(() => persistWorkspace(storage, key, { ...baseline(), start: '2027-01-13' }), /Quota/);
  assert.equal(storage.raw, saved);
  const input = baseline(), validated = validateWorkspace(input);
  validated.tasks[0].title = 'Changed copy';
  assert.equal(input.tasks[0].title, task.title);
});
