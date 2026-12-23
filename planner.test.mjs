import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, csv, dayNumber, dateString } from './planner.mjs';
const task=(id,due,minutes)=>({id,title:id,due,minutes});
test('earliest deadline first, stable ties and exact capacity',()=>{ const p=plan([task('later','2026-12-22',90),task('early','2026-12-20',90)],'2026-12-20',120);assert.deepEqual(p.days[0].sessions.map(s=>[s.id,s.minutes]),[['early',90],['later',30]]);assert.equal(p.days[1].sessions[0].minutes,60);assert.equal(p.unscheduled,0); });
test('overdue work stays unscheduled and does not steal current capacity',()=>{const p=plan([task('past','2026-12-19',60),task('today','2026-12-20',100)],'2026-12-20',120);assert.equal(p.unscheduled,60);assert.equal(p.tasks[0].overdue,true);assert.equal(p.days[0].sessions[0].id,'today');});
test('overflow is reported without exceeding capacity or deadline',()=>{const p=plan([task('a','2026-12-20',200),task('b','2026-12-21',100)],'2026-12-20',120);assert.equal(p.unscheduled,80);assert.equal(p.days[0].sessions[0].minutes,120);assert.equal(p.days[1].sessions[0].id,'b');});
test('rejects invalid dates and estimates',()=>{for(const due of ['2027-02-29','2026-13-01','bad'])assert.throws(()=>plan([task('a',due,30)],'2026-12-20',120));for(const minutes of [0,-1,1.5,Infinity,30001])assert.throws(()=>plan([task('a','2026-12-20',minutes)],'2026-12-20',120));assert.throws(()=>plan([],'2026-12-20',0));});
test('empty plan has zero totals',()=>{const p=plan([],'2026-12-20',120);assert.equal(p.total,0);assert.equal(p.unscheduled,0);assert.deepEqual(p.days,[]);});
test('date-only math survives DST and leap years',()=>{assert.equal(dateString(dayNumber('2028-02-28')+1),'2028-02-29');assert.equal(dateString(dayNumber('2027-03-13')+2),'2027-03-15');});
test('CSV escapes quotes and formula-like task names',()=>{const p=plan([{id:'a',title:'=SUM(1,2) "test"',due:'2026-12-20',minutes:30}],'2026-12-20',120);assert.match(csv(p),/"'=SUM\(1,2\) ""test"""/);});
test('conserves all work across varied workloads',()=>{for(let n=1;n<=30;n++){const tasks=Array.from({length:n},(_,i)=>task(String(i),dateString(dayNumber('2026-12-20')+i%7),(i*73)%400+1));const p=plan(tasks,'2026-12-20',90);assert.equal(p.total,p.unscheduled+p.days.flatMap(d=>d.sessions).reduce((s,t)=>s+t.minutes,0));for(const day of p.days)assert.ok(day.sessions.reduce((s,t)=>s+t.minutes,0)<=90);for(const t of p.tasks)for(const s of t.sessions)assert.ok(s.date<=t.due);}});


test('CSV is a scheduled-session report when some work cannot fit',()=>{
  const p=plan([task('Already overdue','2026-12-22',45),task('Partial project','2026-12-23',90)],'2026-12-23',30);
  assert.equal(p.total,135);
  assert.equal(p.unscheduled,105);
  assert.equal(p.tasks.find(t=>t.id==='Partial project').unscheduled,60);
  assert.equal(csv(p),'"Date","Task","Minutes"\r\n"2026-12-23","Partial project","30"');
});

test('A fully overdue workspace has no scheduled CSV data rows',()=>{
  const p=plan([task('Past essay','2026-12-21',60),task('Past lab','2026-12-22',120)],'2026-12-23',120);
  assert.equal(p.total,180);
  assert.equal(p.unscheduled,180);
  assert.deepEqual(p.days,[]);
  assert.equal(csv(p),'"Date","Task","Minutes"');
});
