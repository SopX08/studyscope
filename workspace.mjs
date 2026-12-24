import { plan, dayNumber } from './planner.mjs';

// Task validity is independent of the current planning window. Old deadlines
// must remain recoverable even when legacy settings cannot produce a plan.
function taskList(value) {
  if (!Array.isArray(value) || value.length > 40) throw new Error('Saved workload must contain at most 40 tasks.');
  return value.map(task => {
    if (!task || typeof task.id !== 'string' || typeof task.title !== 'string') throw new Error('Saved tasks need valid IDs and titles.');
    plan([task], task.due, 120);
    return { id: task.id, title: task.title, due: task.due, minutes: task.minutes };
  });
}
const validCapacity = n => Number.isInteger(n) && n >= 15 && n <= 480 && n % 15 === 0;

export function validateWorkspace(value) {
  const tasks = taskList(value.tasks);
  try { dayNumber(value.start); }
  catch { throw new Error('Choose a valid plan start date. Your tasks are kept; invalid settings will not replace your saved workspace.'); }
  if (!validCapacity(value.capacity)) throw new Error('Choose a daily focus time from 15 to 480 minutes in 15-minute steps. Your tasks are kept.');
  try { plan(tasks, value.start, value.capacity); }
  catch (error) {
    if (error.message === 'Use deadlines within the next year.') throw new Error('The plan starts more than a year before a task deadline. Choose a later start date; your tasks are kept.');
    throw error;
  }
  return { tasks, start: value.start, capacity: value.capacity };
}

export function readWorkspace(raw) {
  if (raw === null) return null;
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object') throw new Error('Invalid saved workspace.');
  const tasks = taskList(value.tasks);
  let issue = '';
  try { validateWorkspace({ ...value, tasks }); }
  catch (error) { issue = error.message; }
  return { tasks, start: typeof value.start === 'string' ? value.start : '', capacity: validCapacity(value.capacity) ? value.capacity : 120, issue };
}

export function persistWorkspace(storage, key, value) {
  const snapshot = validateWorkspace(value);
  storage.setItem(key, JSON.stringify(snapshot));
  return snapshot;
}
