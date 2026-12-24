import { plan, csv, dateString, dayNumber } from './planner.mjs';
import { validateWorkspace, readWorkspace, persistWorkspace } from './workspace.mjs';
const $ = id => document.getElementById(id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const storageKey = 'studyscope-v1';
let tasks = [], current = null, loadIssue = '', unreadableStorage = false;
$('start').value = today(); $('due').value = today();
function save() {
  if (unreadableStorage) { $('error').textContent = 'Your saved workload could not be read and has not been overwritten. Use Clear my workspace or the sample only if you intend to replace it.'; return; }
  try { persistWorkspace(localStorage, storageKey, { tasks, start: $('start').value, capacity: +$('capacity').value }); }
  catch { $('error').textContent = 'Changes remain in this tab but could not be saved. Reload will restore the previous saved workspace. CSV contains scheduled sessions only, not a workspace backup.'; }
}
function changeTasks(next, start = $('start').value, capacity = +$('capacity').value, discardUnreadable = false) {
  if (unreadableStorage && !discardUnreadable) { save(); return false; }
  let snapshot;
  try { snapshot = validateWorkspace({ tasks: next, start, capacity }); }
  catch (error) { $('error').textContent = error.message; return false; }
  tasks = snapshot.tasks; $('start').value = snapshot.start; $('capacity').value = String(snapshot.capacity);
  loadIssue = ''; unreadableStorage = false; $('error').textContent = ''; render(); save(); return true;
}
function node(tag, text, className) { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (className) el.className = className; return el; }
const pretty = value => new Date(value + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
function render() {
  const capacity = +$('capacity').value;
  $('capacity-label').textContent = `${capacity} min`;
  $('task-list').replaceChildren(); $('schedule').replaceChildren(); $('warnings').replaceChildren();
  $('empty-tasks').hidden = tasks.length > 0;
  for (const task of tasks) {
    const row = node('div', undefined, 'task'), info = node('div', undefined, 'task-info');
    info.append(node('strong', task.title), node('small', `${pretty(task.due)} · ${task.minutes} min`));
    const remove = node('button', '×', 'remove'); remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${task.title}`);
    remove.addEventListener('click', () => changeTasks(tasks.filter(t => t.id !== task.id)));
    row.append(info, remove); $('task-list').append(row);
  }
  current = null;
  try {
    if (loadIssue) throw new Error(loadIssue);
    validateWorkspace({ tasks, start: $('start').value, capacity });
    current = plan(tasks, $('start').value, capacity);
  } catch (error) {
    $('error').textContent = error.message; $('export').disabled = true;
    $('total').textContent = tasks.reduce((n, t) => n + t.minutes, 0).toLocaleString();
    $('scheduled').textContent = '—'; $('risk').textContent = '—'; $('day-count').textContent = 'Correct plan settings';
    $('summary').classList.add('alert'); $('summary').textContent = 'Your tasks are kept. Correct the plan settings to see a schedule. Your saved workspace has not been replaced.';
    $('schedule').append(node('p', 'No schedule is available for these settings.', 'hint'));
    return false;
  }
  $('total').textContent = current.total.toLocaleString();
  $('scheduled').textContent = (current.total - current.unscheduled).toLocaleString();
  $('risk').textContent = current.unscheduled.toLocaleString();
  $('summary').classList.toggle('alert', current.unscheduled > 0);
  $('summary').textContent = !tasks.length ? 'A little planning starts here. Add your first task to see your days take shape.' : current.unscheduled > 0 ? `${current.unscheduled} minutes won't fit before their deadlines. Try adjusting the daily focus time, reducing the workload or changing a deadline.` : `You have room for this. All ${tasks.length} task${tasks.length === 1 ? '' : 's'} fit within your daily focus time.`;
  $('day-count').textContent = `${current.days.length} planned day${current.days.length === 1 ? '' : 's'}`;
  $('export').disabled = current.days.length === 0;
  for (const day of current.days) {
    const used = day.sessions.reduce((sum,s) => sum+s.minutes,0), card = node('section', undefined, 'day'), heading = node('div', undefined, 'day-head');
    heading.append(node('strong', pretty(day.date)), node('small', `${used} / ${capacity} min`));
    const bar = node('div', undefined, 'bar'), fill = node('span'); fill.style.width = `${used / capacity * 100}%`; bar.append(fill);
    card.append(heading, bar);
    for (const session of day.sessions) { const row = node('div', undefined, 'session'); row.append(node('span', session.title), node('span', `${session.minutes} min`)); card.append(row); }
    $('schedule').append(card);
  }
  if (!current.days.length) {
    const empty = node('div', undefined, 'empty'); empty.append(node('div','☷'),node('h3', tasks.length ? 'No work fits yet.' : 'Make space for what matters.'),node('p', tasks.length ? 'Check overdue tasks and your plan start date.' : 'Your study sessions will appear here. Try the sample plan to see how it works.')); $('schedule').append(empty);
  }
  for (const task of current.tasks.filter(t => t.unscheduled)) $('warnings').append(node('p', `${task.title}: ${task.unscheduled} min unscheduled${task.overdue ? ' · deadline is before the plan starts' : ' · deadline '+pretty(task.due)}.`, 'warning'));
  return true;
}
$('task-form').addEventListener('submit', event => {
  event.preventDefault(); $('error').textContent = '';
  if (tasks.length >= 40) { $('error').textContent = 'Keep this plan to 40 tasks. Break longer-term work into a separate planning period.'; return; }
  const task = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: $('title').value.trim(), due: $('due').value, minutes: Number($('minutes').value) };
  if (changeTasks([...tasks, task])) { $('title').value = ''; $('minutes').value = ''; $('title').focus(); }
});
for (const id of ['start','capacity']) $(id).addEventListener('input', () => {
  loadIssue = ''; $('error').textContent = ''; if (render()) save();
});
$('sample').addEventListener('click', () => {
  if ((tasks.length || unreadableStorage) && !confirm('Replace your current tasks with the sample? Your existing tasks will be removed from this browser. CSV contains scheduled sessions only and cannot restore your workspace. Keep a separate record of your tasks before continuing.')) return;
  const first = dayNumber(today());
  const sample = [{id:'sample-1',title:'Linear algebra problem set',due:dateString(first+1),minutes:150},{id:'sample-2',title:'Build a project prototype',due:dateString(first+3),minutes:240},{id:'sample-3',title:'Review lecture notes',due:dateString(first+4),minutes:90}];
  changeTasks(sample, today(), 120, true);
});
$('clear').addEventListener('click', () => {
  if ((!tasks.length && !unreadableStorage) || confirm('Clear all tasks saved in this browser? CSV contains scheduled sessions only and cannot restore your workspace. Keep a separate record of your tasks before continuing.')) changeTasks([], $('start').value, +$('capacity').value, true);
});
$('export').addEventListener('click', () => { if (!current?.days.length) return; const blob = new Blob([csv(current)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a'); a.href=url;a.download='studyscope-scheduled-sessions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); });
try {
  const data = readWorkspace(localStorage.getItem(storageKey));
  if (data) {
    tasks = data.tasks; $('start').value = data.start; $('capacity').value = String(data.capacity);
    loadIssue = data.issue;
  }
} catch {
  unreadableStorage = true;
  $('error').textContent = 'Your saved workload could not be read and has not been overwritten. Use Clear my workspace or the sample only if you intend to replace it.';
}
render();
