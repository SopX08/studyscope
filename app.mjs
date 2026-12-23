import { plan, csv, dateString, dayNumber } from './planner.mjs';
const $ = id => document.getElementById(id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const storageKey = 'studyscope-v1';
let tasks = [], current = null;
$('start').value = today(); $('due').value = today();
function save() { try { localStorage.setItem(storageKey, JSON.stringify({ tasks, start: $('start').value, capacity: +$('capacity').value })); } catch { $('error').textContent = 'This browser cannot save your workspace. You can still plan and export scheduled sessions; CSV is not a workspace backup.'; } }
function node(tag, text, className) { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (className) el.className = className; return el; }
const pretty = value => new Date(value + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
function render() {
  const capacity = +$('capacity').value;
  $('capacity-label').textContent = `${capacity} min`;
  try { current = plan(tasks, $('start').value, capacity); }
  catch (error) { $('error').textContent = error.message; $('export').disabled = true; return; }
  $('task-list').replaceChildren(); $('schedule').replaceChildren(); $('warnings').replaceChildren();
  $('empty-tasks').hidden = tasks.length > 0;
  for (const task of tasks) {
    const row = node('div', undefined, 'task'), info = node('div', undefined, 'task-info');
    info.append(node('strong', task.title), node('small', `${pretty(task.due)} · ${task.minutes} min`));
    const remove = node('button', '×', 'remove'); remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${task.title}`);
    remove.addEventListener('click', () => { tasks = tasks.filter(t => t.id !== task.id); save(); render(); });
    row.append(info, remove); $('task-list').append(row);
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
}
$('task-form').addEventListener('submit', event => {
  event.preventDefault(); $('error').textContent = '';
  if (tasks.length >= 40) { $('error').textContent = 'Keep this plan to 40 tasks. Break longer-term work into a separate planning period.'; return; }
  const task = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: $('title').value.trim(), due: $('due').value, minutes: Number($('minutes').value) };
  try { plan([...tasks,task],$('start').value,+$('capacity').value); tasks.push(task); save(); render(); $('title').value = ''; $('minutes').value = ''; $('title').focus(); }
  catch (error) { $('error').textContent = error.message; }
});
for (const id of ['start','capacity']) $(id).addEventListener('input', () => { $('error').textContent = ''; render(); save(); });
$('sample').addEventListener('click', () => {
  if (tasks.length && !confirm('Replace your current tasks with the sample? Your existing tasks will be removed from this browser. CSV contains scheduled sessions only and cannot restore your workspace. Keep a separate record of your tasks before continuing.')) return;
  $('start').value = today(); $('capacity').value = '120'; const first = dayNumber(today());
  tasks = [{id:'sample-1',title:'Linear algebra problem set',due:dateString(first+1),minutes:150},{id:'sample-2',title:'Build a project prototype',due:dateString(first+3),minutes:240},{id:'sample-3',title:'Review lecture notes',due:dateString(first+4),minutes:90}]; save(); $('error').textContent = ''; render();
});
$('clear').addEventListener('click', () => { if (!tasks.length || confirm('Clear all tasks saved in this browser? CSV contains scheduled sessions only and cannot restore your workspace. Keep a separate record of your tasks before continuing.')) { tasks=[]; save(); $('error').textContent=''; render(); } });
$('export').addEventListener('click', () => { if (!current?.days.length) return; const blob = new Blob([csv(current)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a'); a.href=url;a.download='studyscope-scheduled-sessions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); });
try {
  const data = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (data) {
    if (!Array.isArray(data.tasks) || data.tasks.length>40 || data.tasks.some(t=>typeof t.id!=='string') || !Number.isInteger(data.capacity) || data.capacity<15 || data.capacity>480 || data.capacity%15) throw new Error('Invalid saved plan');
    plan(data.tasks,data.start,data.capacity); tasks=data.tasks; $('start').value=data.start;$('capacity').value=String(data.capacity);
  }
} catch { $('error').textContent='A saved plan could not be loaded. Start a new plan below; your previous stored data will only be replaced when you make a change.'; }
render();
