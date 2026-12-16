import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjusted,dayAt,drill,intervals,markerGroups,monthAt,navigate,ordinal,
  phaseHues,placedBar,viewport
} from '../renderer/roadmap/timeline-geometry.js';

const today='2026-12-10';
test('phase colours resolve collisions and survive a rename, new dates and appended phases',()=>{
  const phases=Array.from('AIQYaiqy',id=>({id,title:'Project work'}));
  const initial=phaseHues(phases);
  assert.equal(new Set(initial.values()).size,8);
  const changed=phaseHues([...phases.map(p=>({...p,title:p.id,start:today})),{id:'later'}]);
  for(const [id,hue] of initial)assert.equal(changed.get(id),hue);
});
const view=(state,items=[],dated=[])=>viewport({items,today,history:{dated},state});
test('fit includes attributed work, targets, dates and today, excluding undated items',()=>{
  const domain=view({},[{start:'2025-01-02'},{start:'2027-01-02',end:'2028-07-08'}],[{day:'1997-01-05'}]);
  assert.ok(domain.left<ordinal('1997-01-05')&&domain.right>ordinal('2028-07-08'));
  const sparse=view({});
  assert.equal(sparse.days,31);
  assert.equal(dayAt(sparse.left),'2026-12-01');
  assert.equal(dayAt(sparse.right-1),'2026-12-31');
  assert.ok(navigate(sparse,0,-1).center<today);
  assert.ok(navigate(sparse,0,1).center>today);
});

test('Gregorian month drill-down reaches every date, including days 29–31, on narrow and desktop tracks',()=>{
  for(const center of ['2024-02-29','2026-03-29','2026-10-25','2027-12-31']){
    const month=view({center,zoom:-1});
    assert.equal(month.left,monthAt(ordinal(center)));
    for(const width of [168,512,1100]){
      const ranges=intervals(month,width);
      let cursor=month.left;
      for(const [a,b] of ranges){
        assert.equal(a,cursor);
        assert.ok(b>a);
        if(b>a+1){
          const zoom=view(drill(a,b));
          assert.ok(zoom.left<=a&&zoom.right>=b);
          assert.equal(intervals(zoom,width).length,zoom.days);
        }
        cursor=b;
      }
      assert.equal(cursor,month.right);
    }
  }
});

test('long sparse fit draws bounded intervals and progressively narrows to the chosen date',()=>{
  for(const width of [168,340,1700]){
    const target=ordinal('1904-02-29');
    let domain=view({},[{start:'2200-10-12'}],[{day:dayAt(target)}]);
    for(let i=0;i<8;i++){
      const parts=intervals(domain,width);
      assert(parts.length<80);
      const [a,b]=parts.find(([a,b])=>target>=a&&target<b);
      if(b-a===1)break;
      const next=view(drill(a,b));
      assert.ok(next.days<domain.days);
      domain=next;
    }
    assert.ok(domain.days<=31);
  }
});

test('clipped and open phases stay inclusive, one day is visible, gestures preserve actual dates and unrelated properties',()=>{
  const domain=view({zoom:-1,center:'2026-03-29'});
  const single={start:'2026-03-29',end:'2026-03-29'};
  assert.ok(Math.abs(placedBar(single,domain).width-100/31)<1e-8);
  assert.equal(placedBar({start:'2026-04-01'},domain),null);
  const clipped=placedBar({start:'2025-12-01'},domain);
  assert.deepEqual(clipped,{left:0,width:100,startGrip:false,endGrip:true});
  assert.deepEqual(adjusted({start:'2026-03-01'},'phase',12,10,today),{start:'2026-02-27'});
  assert.deepEqual(adjusted(single,'start',10,12,today),single);
  assert.deepEqual(adjusted(single,'end',10,11,today),{...single,end:'2026-03-30'});
  const mark={title:'Route',start:'2026-10-25',achieved:true,achievedDay:'2026-10-20'};
  assert.deepEqual(adjusted(mark,'milestone',24,25,today),{...mark,start:'2026-10-26'});
});

test('same-day and crowded targets remain discoverable within three caption lanes',()=>{
  const domain=view({zoom:-1});
  const rows=Array.from({length:42},(_,i)=>({title:'Occurrence '+i,start:dayAt(domain.left+Math.floor(i/2))}));
  for(const width of [170,760,1450]){
    const groups=markerGroups(rows,domain,width,()=>138);
    assert.deepEqual(groups.flatMap(g=>g.items),rows);
    assert(groups.every(g=>g.lane<3&&g.left>=0&&g.left+g.size<=width+.01));
    assert(groups.every(g=>g.items.length>=2));
  }
});
