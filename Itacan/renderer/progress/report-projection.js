import reporting from '../../contracts/report-evidence.cjs';
export const {isArchivedReport}=reporting;

// Each saved workspace/day record contributes once, including reflections with
// an unset rating. Historical records for a removed workspace remain on Home.
export function projectReports(records,owner) {
  const reports=records.filter(report=>!owner || report.owner===owner && !isArchivedReport(report))
    .sort((a,b)=>b.day.localeCompare(a.day) || (b.updated || '').localeCompare(a.updated || '') || a.owner.localeCompare(b.owner));
  const byDay=new Map();
  for (const report of reports) {
    if (!byDay.has(report.day)) byDay.set(report.day,[]);
    byDay.get(report.day).push(report);
  }
  return {reports,byDay};
}

export function heatLevel(reports) {
  const positive=reports.map(report=>report.score).filter(score=>score>0).sort((a,b)=>b-a);
  if (!positive.length) return 0;
  const [best,...others]=positive;
  return Math.round(best+(4-best)*0.5*(1-others.reduce((product,score)=>product*(1-score/4),1)));
}

const monthName=new Intl.DateTimeFormat(undefined,{calendar:'gregory',timeZone:'UTC',month:'long'});
export function monthlySummary(reports,today) {
  const first=today.slice(0,7)+'-01';
  const count=reports.filter(r=>r.day>=first && r.day<=today).length;
  return count+' report'+(count===1?'':'s')+' in '+monthName.format(new Date(first+'T00:00:00Z'));
}
