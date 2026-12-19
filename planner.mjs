// Calendar dates are handled as UTC date-only values to avoid DST shifts.
export function dayNumber(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Use a valid calendar date.');
  const [y, m, d] = value.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  if (new Date(ms).toISOString().slice(0, 10) !== value) throw new Error('Use a valid calendar date.');
  return ms / 86400000;
}
export function dateString(day) { return new Date(day * 86400000).toISOString().slice(0, 10); }
export function plan(tasks, start, capacity) {
  const first = dayNumber(start);
  if (!Number.isInteger(capacity) || capacity < 15 || capacity > 720) throw new Error('Daily capacity must be 15–720 minutes.');
  const sorted = tasks.map((task, index) => {
    if (!task.title?.trim() || task.title.length > 120) throw new Error('Tasks need a title of 1–120 characters.');
    if (!Number.isInteger(task.minutes) || task.minutes < 1 || task.minutes > 30000) throw new Error('Estimates must be 1–30,000 whole minutes.');
    const due = dayNumber(task.due);
    if (due > first + 365) throw new Error('Use deadlines within the next year.');
    return { ...task, dueDay: due, index };
  }).sort((a, b) => a.dueDay - b.dueDay || a.index - b.index);
  const days = new Map(), results = [];
  for (const task of sorted) {
    let remaining = task.minutes;
    const sessions = [];
    for (let day = first; day <= task.dueDay && remaining > 0; day++) {
      const allocated = days.get(day) || [];
      const available = capacity - allocated.reduce((sum, s) => sum + s.minutes, 0);
      const minutes = Math.min(remaining, available);
      if (minutes > 0) {
        const session = { id: task.id, title: task.title.trim(), minutes, date: dateString(day) };
        allocated.push(session); days.set(day, allocated); sessions.push(session); remaining -= minutes;
      }
    }
    results.push({ ...task, sessions, unscheduled: remaining, overdue: task.dueDay < first });
  }
  return { tasks: results, days: [...days].map(([day, sessions]) => ({ date: dateString(day), sessions })),
    total: sorted.reduce((sum, task) => sum + task.minutes, 0),
    unscheduled: results.reduce((sum, task) => sum + task.unscheduled, 0) };
}
export function csv(planResult) {
  const cell = value => {
    let text = String(value);
    // Prevent spreadsheet formula execution in user-entered task names.
    if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return [['Date', 'Task', 'Minutes'], ...planResult.days.flatMap(day => day.sessions.map(s => [s.date, s.title, s.minutes]))]
    .map(row => row.map(cell).join(',')).join('\r\n');
}
