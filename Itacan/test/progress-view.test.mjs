import test from 'node:test';
import assert from 'node:assert/strict';
import {heatLevel,projectReports,rollingStart} from '../renderer/progress/report-projection.js';

test('one Home report per saved owner/day record, including the archive of a subsequently reused path',()=>{
  const day='2024-02-29',owner='Projects/Survey';
  const archived={day,owner,score:4,summary:'Earlier Project',updated:'2024-02-29T10:00:00Z',removed:true,removedWorkspace:true};
  const live={day,owner,score:0,summary:'',updated:'2024-02-29T11:00:00Z'};
  const reflected={day,owner:'Resources/Research',score:null,summary:'Revised collection method',updated:'2024-02-29T12:00:00Z'};
  const records=[archived,live,reflected];
  assert.deepEqual(projectReports(records).byDay.get(day),[reflected,live,archived]);
  assert.deepEqual(projectReports(records,owner).byDay.get(day),[live]);
  assert.deepEqual(projectReports(records,'Resources/Research').byDay.get(day),[reflected]);
  assert.equal(heatLevel([live,reflected]),0);
  assert.equal(heatLevel([archived,live,reflected]),4);
  assert.equal(heatLevel([{score:2},{score:2}]),3);
  assert.deepEqual(records,[archived,live,reflected]);
});

test('the rolling grid takes thirty consecutive local calendar dates across leap years and year boundaries',()=>{
  assert.equal(rollingStart('2024-03-01'),'2024-02-01');
  assert.equal(rollingStart('2025-03-01'),'2025-01-31');
  assert.equal(rollingStart('2027-01-01'),'2026-12-03');
  assert.equal(rollingStart('2026-04-04'),'2026-03-06');
});
