import {renderSVG,kinds,sportOf,infer} from './charts.mjs';
import {sample,parse} from './data.mjs';
import {frame} from './code.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const rows=parse('x,y,note\r\n1,4,"a,b"\n2,5,"hi ""there"""','a.csv');
assert.equal(rows[0].note,'a,b');
assert.equal(rows[1].note,'hi "there"');
assert.equal(parse('x\ty\n1\t0','a.tsv')[0].y,'0');
assert.throws(()=>parse('a,a\n1,2','duplicate.csv'));
assert.throws(()=>parse('[{"x":[1]}]','nested.json'));
assert.equal(infer([{landing_x:.3,landing_y:.7}]).x,'landing_x');
for(const kind in kinds){
  const sport=sportOf(kind),r=kind==='reach'?[{outcome:'hit_green',target_x:100,target_y:200,reaction_ms:650}]:sample(sport==='Data charts'?'Training':['More charts','Multiple variables','Numbers'].includes(sport)?'Performance':sport);
  const svg=renderSVG(r,{kind,start:'start',end:'end',open:'open',close:'close',low:'low',high:'high',target:'target',fields:kind==='venn'?['shot','assist','rebound']:['score','passing','defense']});
  assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
  assert.match(svg,/data-tip/);
  if(process.argv[2])writeFileSync(process.argv[2]+'/'+kind+'.svg',svg);
}
assert.match(renderSVG([{x:0,y:0},{x:1,y:1},{x:'',y:1}],{kind:'heat'}),/1 excluded/);
assert.match(renderSVG([{x:78,y:36},{x:79,y:12}],{kind:'tennis',units:'native'}),/1 excluded/);
assert.match(renderSVG([{x:.2,y:.4,result:'made'},{x:.2,y:.4,result:'miss'}],{kind:'zones'}),/50%/);
assert.match(renderSVG([{x:1,y:1},{x:1,y:1}],{kind:'heat'}),/2 events/);
assert.match(renderSVG([{n:-12,player:'ABC'}],{kind:'bar',value:'n',agg:'sum'}),/-12/);
const bad='</script><script>alert(1)</script>';
assert.ok(!renderSVG([{player:bad}],{title:bad}).includes(bad));
const html=frame({code:bad,imports:'d3=d3@7.9.0'},[{x:bad}]);
assert.ok(!html.includes(bad));
assert.throws(()=>frame({imports:'x=evil.com/foo'},[]));
console.log(Object.keys(kinds).length+' renderers, parsing, boundaries, escaping and imports passed');
import {stats} from './charts.mjs';
const p=stats([1,'2',3,null,' ']);
assert.deepEqual([p.mean,p.median,p.sd,p.missing,p.unique,p.sum],[2,2,1,2,3,6]);
assert.equal(stats([1,2,4,9]).median,3);
assert.equal(stats(['']).mean,null);
assert.equal(stats([1]).sd,null);
const fixture=[{name:'a',v:1,b:3},{name:'a',v:3,b:1},{name:'b',v:4,b:0}];
const make=(kind,opts={})=>renderSVG(fixture,{kind,category:'name',fields:['v','b'],value:'v',...opts});
assert.match(make('groupBar'),/a · v · 2/);
assert.match(make('groupHorizontal',{reduce:'sum'}),/a · v · 4/);
assert.match(make('correlation'),/r -1.00/);
assert.match(make('trend',{x:'v',y:'b'}),/R² 1/);
assert.match(make('number',{metric:'rows'}),/Rows · 3/);
assert.match(make('waterfall'),/Total · 8/);
assert.throws(()=>make('venn'),/membership/);
assert.throws(()=>make('radar'),/three/);
assert.match(renderSVG([{a:1,b:1},{a:0,b:1}],{kind:'venn',fields:['a','b']}),/a ∩ b only · 1/);
assert.match(renderSVG([{name:'event',start:'2026-01-01',end:'2026-01-02'}],{kind:'gantt',start:'start',end:'end'}),/2026-01-01 → 2026-01-02/);
console.log('Numeric summaries, aggregation, dates and multi-series checks passed');
const labeled=make('bar',{xlabel:'Player',ylabel:'Score (pts)',note:'Team <practice>',filterNote:'Player is A & B',showValues:true});
for(const v of ['Player','Score (pts)','Team &lt;practice&gt;','Player is A &amp; B'])assert(labeled.includes(v));
import {reachSummary} from './charts.mjs';
const hit={target_x:960,target_y:540,outcome:'hit_green',reaction_ms:400};
const events=[hit,{...hit,reaction_ms:800},{...hit,outcome:'miss_green'},{...hit,outcome:'hit_red'},{...hit,target_x:-1}];
const reach=parse(JSON.stringify({rounds:[{round:1,events}]}),'game.json');
const zones=reachSummary(reach);
assert.equal(zones.cells[8].median,600);
assert.equal(zones.cells[0].median,null);
assert.equal(zones.all.attempts,3);
assert.equal(zones.all.misses,1);
assert.equal(zones.all.rate,200/3);
assert.equal(reachSummary([{...hit,reaction_ms:''}]).all.median,null);
const targetSVG=renderSVG(reach,{kind:'reach',reachMetric:'targets'});
assert.match(targetSVG,/400 ms/);
assert.match(targetSVG,/800 ms/);
assert.match(targetSVG,/#d40938/);
assert.doesNotMatch(targetSVG,/Target 4/);
const splitSVG=renderSVG([hit,{...hit,target_x:0,reaction_ms:600}],{kind:'reach',reachMetric:'relative'});
assert.match(splitSVG,/100 ms faster/);
assert.match(splitSVG,/100 ms slower/);
const courtSVG=renderSVG(sample('Basketball'),{kind:'basketball',made:'result',x:'x',y:'y'});
assert.match(courtSVG,/Make ·/);
assert.match(courtSVG,/Miss ·/);

const namedRows=[{round:'A',score:3,speed:8},{round:'B',score:7,speed:4}];
const namedOptions={kind:'multiLine',category:'round',fields:['score','speed'],names:new Map([['score','Shots made']])};
for(const legend of [false,true])for(const direct of [false,true]){
  const svg=renderSVG(namedRows,{...namedOptions,legend,direct});
  assert.equal((svg.match(/>Shots made<\/text>/g)||[]).length,+legend + +direct);
}
assert.equal(namedRows[0].score,3);
assert.match(renderSVG(sample('Basketball'),{kind:'bar',category:'player',legend:true}),/viewBox="0 0 840 576"/);
console.log('Independent legend and line labels, wrapped key height and original columns passed');

const ranked=[{name:'C',x:1,y:9},{name:'A',x:2,y:12},{name:'B',x:3,y:1},{name:'D',x:4,y:5}];
const styled=(kind,options)=>renderSVG(ranked,{kind,category:'name',x:'x',y:'y',value:'y',agg:'sum',...options});
for(const kind of ['bar','horizontal']){
  for(const [order,expected] of Object.entries({asc:'BDC',desc:'ACD',source:'CAB',label:'ABC'})){
    const result=styled(kind,{order,barLimit:3});
    assert.equal([...result.matchAll(/data-category="(.)"/g)].map(m=>m[1]).join(''),expected);
  }
}
for(const kind of ['pie','donut','treemap'])assert.match(styled(kind),/data-category="C"/);
assert.match(styled('line',{lineWidth:8,dotScale:200}),/<polyline[^>]*stroke-width="8"/);
assert.match(styled('line',{dotScale:200}),/<circle[^>]* r="6"/);
assert.match(styled('scatter',{dotScale:150}),/<circle[^>]* r="7.5"/);
console.log('Bar sorting and limits, filterable categories, stroke width and point sizes passed');
