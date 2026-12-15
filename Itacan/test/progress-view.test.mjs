import test from 'node:test';
import assert from 'node:assert/strict';
import {heatLevel,projectReports,monthlySummary} from '../renderer/progress/report-projection.js';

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

test('calendar summaries count each eligible report through today, including neutral records',()=>{
  const project='Projects/Survey',resource='Resources/Research';
  const saved=[
    {owner:project,day:'2024-01-31',score:4},
    {owner:project,day:'2024-02-01',score:0},
    {owner:resource,day:'2024-02-01',score:null,summary:'Winter notes'},
    {owner:project,day:'2024-02-29',score:2},
    {owner:project,day:'2024-02-29',score:0,removed:true}
  ];
  const february=new Date(2024,1,1).toLocaleString(undefined,{calendar:'gregory',month:'long'});
  const summary=(day,owner)=>monthlySummary(projectReports(saved,owner).reports,day);
  assert.equal(summary('2024-02-01'),'2 reports in '+february);
  assert.equal(summary('2024-02-28',project),'1 report in '+february);
  assert.equal(summary('2024-02-29',project),'2 reports in '+february);
  assert.equal(summary('2024-02-29'),'4 reports in '+february);
  assert.match(summary('2024-03-01'),/^0 reports in /);
  assert.match(summary('2025-01-01'),/^0 reports in /);
});
