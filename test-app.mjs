import assert from 'node:assert/strict';
class Element {
  setAttribute(){}
  focus(){}
  constructor(){this.style={};this.children=[];this.value='';this.dataset={}}
  append(...args){this.children.push(...args)}
  add(item){this.append(item)}
  replaceChildren(){this.children=[]}
  addEventListener(event,handler){(this.listeners??={})[event]=handler}
  removeAttribute(){}
}
const elements=new Map();
globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},createElement(){return new Element()}};
globalThis.Option=class extends Element {constructor(label,value){super();this.label=label;this.value=value}};
document.getElementById('starter').value='JavaScript';
await import('./app.mjs');
const elem=id=>document.getElementById(id);
assert.ok(elem('plot').innerHTML.includes('Shot chart'));
elem('source').onchange({target:{value:'Basketball'}});
assert.ok(elem('plot').innerHTML.includes('Shot chart'));
const csv='stroke,x,y\nServe,.4,.5\nBackhand,.6,.8';
await elem('file').onchange({target:{files:[{name:'test.csv',text:async()=>csv}]}});
assert.ok(elem('plot').innerHTML.includes('2 rows'));
for(const starter of ['JavaScript','D3','Svelte','Observable Plot']){
  elem('starter').value=starter;elem('starter').onchange();elem('run').onclick();
  assert.ok(elem('output').srcdoc.includes('test.csv')===false);
  const src=elem('output').srcdoc.split('<script type="module">')[1].split('</script>')[0];
  new (Object.getPrototypeOf(async function(){}).constructor)(src);
}
console.log('Application initialization, synthetic upload and code frame generation passed');
import {catalog} from './charts.mjs';
elem('source').onchange({target:{value:'Performance'}});
for(const category of ['Multiple variables','Numbers','More charts']){
  for(const kind of Object.keys(catalog[category])){
    elem('library').onclick({target:{closest:()=>({dataset:{kind}})}});
    assert.ok(elem('plot').innerHTML.startsWith('<svg'),kind+' '+elem('plot').innerHTML.slice(0,90));
  }
}
console.log('Performance preset and control switching passed');
import {suggest,outcomeTable,tableOnly,matches,bySession,report} from './sources.mjs';
const selectTemplate=template=>elem('templates').onclick({target:{closest:()=>({dataset:{template}})}});
const clickGoal=goal=>elem('tiles').onclick({target:{closest:()=>({dataset:{goal}})}});
elem('source').onchange({target:{value:'Basketball'}});
for(const goal of ['compare','progress','story','location','results']){
  clickGoal(goal);
  assert.ok(elem('plot').innerHTML.startsWith('<svg'),goal+' '+elem('plot').innerHTML.slice(0,100));
  elem('all').onclick();
  assert.equal(elem('library').innerHTML.match(/data-kind=/g).length,47);
  elem('auto').onclick();
}
elem('keep').onclick();
assert.ok(elem('shots').innerHTML.includes('Success %'));
elem('addFilter').onclick();
const rule=elem('filters').children.at(-1);
rule.children[2].value='Avery';rule.children[2].oninput();
assert.match(elem('size').textContent,/60 of 360/);
clickGoal('compare');
assert.match(elem('plot').innerHTML,/player is Avery/);
elem('addFilter').onclick();
const second=elem('filters').children.at(-1);
second.children[2].value='1';second.children[2].oninput();
assert.match(elem('size').textContent,/10 of 360/);
elem('clear').onclick();
assert.match(elem('size').textContent,/360 of 360/);
assert.equal(suggest([{x:0.21,y:0.2,stroke:'Serve'}]).lists.location[0],'tennisHeat');
assert.throws(()=>tableOnly('photo.jpg'));
assert.throws(()=>tableOnly('sound.wav'));
assert.throws(()=>tableOnly('clip.mp4'));
assert.deepEqual(outcomeTable([{result:'Miss'},{result:'Made'},{result:'unknown'}]).map(r=>r['Success %']),[0,100,null]);
assert.ok(matches({points:3,name:'Team A'},[{key:'points',value:'2',op:'min'},{key:'name',value:'eam',op:'contains'}]));
const avg=bySession([{a:2,b:4},{a:1,b:2},{a:2,b:8}],'a','b');
assert.deepEqual(avg.data,[{a:1,b:2},{a:2,b:6}]);
assert.equal(bySession([{a:'2025-06-02',b:1},{a:'2025-06-01',b:0}],'a','b').labels[0],'2025-06-01');
assert.match(report([{source:'<tag>',svg:'<svg/>'}]),/&lt;tag&gt;/);
console.log('Goals, multi-filter interaction, saved chart, session averages and imports passed');
await elem('file').onchange({target:{files:[{name:'game.csv',size:100,text:async()=> 'target_x,target_y,outcome,reaction_ms\n400,250,hit_green,610\n400,250,miss_green,'}]}});
assert.match(elem('plot').innerHTML,/Overall\s+610 ms/);
elem('reachTabs').children[0].onclick();
assert.match(elem('plot').innerHTML,/Target chart/);
assert.match(elem('plot').innerHTML,/610 ms/);
elem('reachTabs').children[1].onclick();
assert.match(elem('plot').innerHTML,/Where were you faster/);
elem('reachTabs').children[2].onclick();
assert.match(elem('plot').innerHTML,/Median reaction time/);

elem('source').onchange({target:{value:'Basketball'}});
assert.match(elem('tiles').innerHTML,/Where did it happen/);
assert.equal(elem('autoSport').textContent,'Auto · Basketball');
assert.equal(elem('sportPicker').hidden,false);
for(const [sport,first] of Object.entries({Tennis:'tennisHeat',Football:'football',Soccer:'soccer',general:'heat',Basketball:'basketball',auto:'basketball'})){
  elem('sportChoice').value=sport;
  elem('sportChoice').onchange();
  assert.equal(elem('library').innerHTML.match(/data-kind="([^"]+)"/)[1],first);
  assert.match(elem('plot').innerHTML,/^<svg/);
  if(sport==='general')assert.doesNotMatch(elem('library').innerHTML,/basketball|soccer|football|tennis/);
}
elem('all').onclick();
assert.equal(elem('sportPicker').hidden,true);
clickGoal('compare');
assert.equal(elem('sportPicker').hidden,true);
elem('source').onchange({target:{value:'Tennis'}});
assert.equal(elem('sportChoice').value,'auto');
assert.equal(elem('autoSport').textContent,'Auto · Tennis');
console.log('Location sport suggestions passed');
const targetRows=[{target_x:320,target_y:190,outcome:'hit_green',reaction_ms:410,points:2}];
assert.equal(suggest(targetRows).lists.location[0],'reach');
assert.equal(suggest(targetRows,'','general').lists.location[0],'reach');
assert.equal(suggest(targetRows,'','Soccer').lists.location[0],'soccer');

clickGoal('results');
for(const kind of ['box','histogram','scatter','trend','correlation']){
  assert.ok(elem('library').innerHTML.includes('data-kind="'+kind+'"'));
}
clickGoal('story');
selectTemplate('classic');
assert.equal(elem('player').hidden,false);
elem('playRows').onclick();
assert.match(elem('rowCount').textContent,/^1 of /);
elem('playRows').onclick();
elem('position').value=3;
elem('position').oninput();
elem('sceneCaption').value='First <three>';
elem('sceneCaption').oninput();
assert.match(elem('plot').innerHTML,/First &lt;three&gt;/);
assert.match(elem('plot').innerHTML,/Only Match 3 · 60 rows/);
elem('keep').onclick();
elem('position').value=5;
elem('position').oninput();
elem('sceneCaption').value='Five shots';
elem('sceneCaption').oninput();
elem('keep').onclick();
elem('presentation').showModal=()=>{};
elem('present').onclick();
while(!elem('nextSlide').disabled)elem('nextSlide').onclick();
assert.match(elem('slide').innerHTML,/Five shots/);
elem('prevSlide').onclick();
assert.match(elem('slide').innerHTML,/First &lt;three&gt;/);
assert.match(elem('slide').innerHTML,/Only Match 3 · 60 rows/);
clickGoal('results');
assert.equal(elem('player').hidden,true);
console.log('Consistency charts, playback, captions and saved story navigation passed');

import {axes,timeline,measures,series,describe,trace} from './timeline.mjs';
const events=[{session:10,score:9},{session:2,score:1},{session:2,score:5}];
const timelineSteps=timeline(events,'session');
assert.deepEqual(timelineSteps.map(s=>s.name),['Session 2','Session 10']);
const tracked=measures(events,['score'],'session')[0];
assert.deepEqual(series(timelineSteps,tracked,false),[3,9]);
assert.deepEqual(series(timelineSteps,tracked,true),[3,5]);
assert.equal(describe([40,65],1,'%').change,'+25 percentage points');
assert.equal(describe([null,300],1,' ms').change,'No comparison');
assert.deepEqual(axes([{duration_s:4,reaction_ms:350},{duration_s:2,reaction_ms:300}]),[]);
assert.deepEqual(axes([{time:'09:00'},{time:'10:00'}]),['time']);
assert.deepEqual(axes([{time:'09:00'},{time:''}]),[]);
assert.equal(timeline([{date:'2026-01-05'},{date:'2026-01-02'}],'date')[0].name,'2026-01-02');
assert.ok(!trace([0,null,25],'%').svg.includes('NaN'));
elem('source').onchange({target:{value:'Basketball'}});
clickGoal('story');
selectTemplate('classic');
assert.equal(elem('moment').textContent,'Game 1');
assert.equal(elem('rowCount').textContent,'1 of 6');
elem('next').onclick();
assert.match(elem('difference').textContent,/vs Game 1/);
elem('scope').value='total';elem('scope').onchange();
assert.match(elem('plot').innerHTML,/Through Game 2 · 120 rows/);
assert.equal(elem('plot').innerHTML.match(/class="newMark"/g).length,60);
elem('previous').onclick();
assert.equal(elem('moment').textContent,'Game 1');
elem('source').onchange({target:{value:'Football'}});
clickGoal('story');
selectTemplate('classic');
elem('orderBy').value='';elem('orderBy').onchange();
assert.equal(elem('moment').textContent,'Row 1');
elem('source').onchange({target:{value:'Movement'}});
clickGoal('story');
selectTemplate('classic');
assert.match(elem('plot').innerHTML,/jump_height_cm summary/);
console.log('Session order, cumulative views, rate changes, date parsing, missing values and file fallback passed');

import {buildMovie} from './motion.mjs';
elem('source').onchange({target:{value:'Playmakers'}});
assert.match(elem('plot').innerHTML,/Year 2018/);
assert.match(elem('plot').innerHTML,/Total assists/);
assert.equal(elem('watch').children[0].label,'Total assists');
elem('aggregate').value='mean';elem('aggregate').onchange();
assert.equal(elem('watch').children[0].label,'Mean assists');
elem('aggregate').value='sum';elem('aggregate').onchange();
elem('next').onclick();
assert.match(elem('plot').innerHTML,/Year 2019/);
selectTemplate('lines');
assert.match(elem('plot').innerHTML,/Line chart race/);
elem('source').onchange({target:{value:'Basketball'}});
clickGoal('story');
elem('yaw').value=32;elem('tilt').value=37;
for(const template of ['bars','lines','shots','heat']){
  selectTemplate(template);
  assert.doesNotMatch(elem('plot').innerHTML,/NaN|undefined|Infinity/);
  assert.match(elem('plot').innerHTML,/Game 1/);
  elem('next').onclick();
  assert.match(elem('plot').innerHTML,/Game 2/);
  elem('previous').onclick();
}
const geometry=elem('plot').innerHTML;
elem('yaw').value=100;elem('yaw').oninput();
assert.notEqual(geometry,elem('plot').innerHTML);
selectTemplate('shots');
assert.match(elem('plot').innerHTML,/ATTEMPTS/);
let pending;
globalThis.window={matchMedia:()=>({matches:false})};
globalThis.requestAnimationFrame=fn=>{pending=fn;return 1};
globalThis.cancelAnimationFrame=()=>pending=null;
elem('pace').value=1500;
elem('playRows').onclick();
pending(performance.now()+500);
assert.match(elem('plot').innerHTML,/Latest event/);
elem('playRows').onclick();
assert.equal(pending,null);
const groups=timeline([{year:2020,player:'<A>',v:3},{year:2020,player:'B',v:4},{year:2021,player:'<A>',v:9},{year:2021,player:'B',v:2}],'year');
for(const kind of ['bars','lines']){
 const draw=buildMovie(groups,{kind,group:'player',measure:{label:'Value',read:r=>r.v}});
 assert.match(draw(.5),/Transition between measurements/);
 assert.match(draw(.5),/&lt;A&gt;/);
 assert.doesNotMatch(draw(.5),/NaN|undefined|Infinity/);
 assert.notEqual(draw(0),draw(.5));
 assert.notEqual(draw(1),draw(.5));
}
console.log('Animation templates, year playback, interpolation, replay, escaping and rotation passed');

import {skyline,starter} from './skyline.mjs';
const towers=skyline([{v:8},{v:0},{v:-2},{v:''}],'v');
assert.doesNotMatch(towers(2),/NaN|undefined|Infinity/);
assert.match(towers(2),/3 bars/);
assert.notEqual(towers(2),towers(2,{yaw:90}));
assert.match(towers(2,{title:'<unsafe>'}),/&lt;unsafe&gt;/);
assert.throws(()=>skyline([{v:''}],'v'));
new Function('data','root',starter);
const finish=()=>{
  assert.equal(typeof pending,'function');
  pending(performance.now()+1000000);
  assert.equal(pending,null);
  assert.match(elem('playRows').textContent,/Replay/);
};
elem('source').onchange({target:{value:'Playmakers'}});
elem('playRows').onclick();finish();
elem('playRows').onclick();finish();
selectTemplate('lines');
assert.match(elem('plot').innerHTML,/Year 2018/);
elem('playRows').onclick();finish();
selectTemplate('heat');
assert.match(elem('plot').innerHTML,/no court locations/);
elem('mapExample').onclick();
assert.equal(elem('playRows').disabled,false);
for(const template of ['bars','lines','shots','heat','skyline']){
  selectTemplate(template);
  assert.equal(elem('playRows').disabled,false);
  elem('playRows').onclick();
  const f=pending;
  f(performance.now()+900);
  assert.match(elem('plot').innerHTML,/^<svg/);
  finish();
  elem('playRows').onclick();finish();
  elem('restartMovie').onclick();finish();
}
elem('plot').setPointerCapture=()=>{};
const beforeSpin=elem('plot').innerHTML;
elem('plot').onpointerdown({clientX:10,pointerId:1});
elem('plot').onpointermove({clientX:150,pointerId:1});
elem('plot').onpointerup();
assert.notEqual(elem('plot').innerHTML,beforeSpin);
elem('playRows').onclick();
const stale=pending;
selectTemplate('bars');
const fresh=pending;
assert.notEqual(stale,fresh);
stale(performance.now()+500);
assert.equal(pending,fresh);
finish();
console.log('Repeated playback, restart, template switching, drag rotation and stale frames passed');

elem('source').onchange({target:{value:'Basketball'}});
const editor=elem('chartLabels');
assert.equal(editor.hidden,false);
const control=name=>editor.children.find(row=>row.children[0]===name).children[1];
const rename=editor.children.at(-1).children.find(row=>row.children[0]==='Make').children[1];
rename.value='Bucket & <one>';
rename.oninput();
assert.match(elem('plot').innerHTML,/Bucket &amp; &lt;one&gt;/);
control('Show legend').checked=false;
control('Show legend').onchange();
assert.doesNotMatch(elem('plot').innerHTML,/Bucket &amp;/);
control('Label points with').value='player';
control('Label points with').onchange();
assert.match(elem('plot').innerHTML,/>Avery<|>Blair<|>Casey<|>Devon<|>Eli<|>Finn</);
control('Show legend').checked=true;
control('Show legend').onchange();
elem('keep').onclick();
assert.match(elem('shots').innerHTML,/Bucket &amp; &lt;one&gt;/);
console.log('Custom shot legend, direct player labels, escaping and saved SVG passed');

globalThis.location={hash:''};
globalThis.history={pushState:(_s,_t,hash)=>{location.hash=hash}};
elem('prepare').onclick();
elem('recipe').value='points';elem('startLesson').onclick();
elem('prepApply').onclick();
assert.match(elem('sheet').innerHTML,/earned_points/);
elem('operation').value='summary';elem('operation').onchange();
elem('prepName').value='points_per_attempt';
elem('prepApply').onclick();
assert.match(elem('rowStats').textContent,/6 rows · 2 columns/);
elem('prepUndo').onclick();
assert.match(elem('rowStats').textContent,/360 rows/);
elem('prepApply').onclick();
elem('prepSend').onclick();
assert.match(elem('plot').innerHTML,/points_per_attempt/);
assert.match(elem('plot').innerHTML,/6 rows/);
elem('prepare').onclick();
elem('recipe').value='fit';elem('startLesson').onclick();elem('prepApply').onclick();
assert.match(elem('prepStatus').textContent,/96 pairs/);
elem('prepSend').onclick();
assert.match(elem('plot').innerHTML,/Least squares/);
elem('source').onchange({target:{value:'Basketball'}});
assert.doesNotMatch(elem('table').innerHTML,/earned_points/);
console.log('Practice tables, formula to summary to chart, undo, regression and source preservation passed');
elem('prepare').onclick();
elem('recipe').value='jump';elem('startLesson').onclick();elem('prepApply').onclick();elem('prepSend').onclick();
assert.match(elem('plot').innerHTML,/average_cm by session/);
assert.match(elem('plot').innerHTML,/8 rows/);

elem('source').onchange({target:{value:'Basketball'}});
elem('prepare').onclick();
assert.equal(location.hash,'#data');
assert.equal(elem('chartsPage').hidden,true);
assert.equal(elem('prep').hidden,false);
elem('addColumn').onclick();
assert.equal(elem('operation').value,'formula');
assert.equal(elem('mathBox').hidden,false);
elem('tryFormula').onclick();
assert.equal(elem('prepName').value,'earned_points');
assert.match(elem('calcPreview').textContent,/Row 1 +0/);
elem('expression').value='=[points] × 2';
elem('prepName').value='double_points';elem('expression').oninput();
assert.match(elem('calcPreview').textContent,/Row 1 +6/);
elem('prepClose').onclick();
assert.equal(location.hash,'#charts');
elem('prepare').onclick();
assert.equal(elem('expression').value,'=[points] × 2');
elem('prepApply').onclick();
assert.match(elem('sheet').innerHTML,/class="added" title="double_points"/);
assert.match(elem('sheet').innerHTML,/double_points row 1"[^>]+value="6"/);
elem('addColumn').onclick();
assert.equal(elem('expression').value,'');
elem('useBlank').onclick();
assert.equal(elem('operation').value,'add');
elem('useFormula').onclick();
elem('expression').value='[bad] + 1';elem('expression').oninput();
assert.equal(elem('calcPreview').dataset.error,'true');
elem('prepSend').onclick();
assert.equal(location.hash,'#charts');
assert.equal(elem('prep').hidden,true);
assert.match(elem('plot').innerHTML,/Distribution of double_points/);
console.log('Data workspace navigation, draft, column modes, preview and chart handoff passed');

elem('source').onchange({target:{value:'Basketball'}});
elem('openScores').onclick();
assert.equal(elem('scoreBar').hidden,false);
assert.equal(elem('scoreCount').textContent,'6 games');
assert.match(elem('plot').innerHTML,/Basketball box score/);
assert.match(elem('plot').innerHTML,/>Q4</);
elem('scoreGame').value='2';elem('scoreGame').onchange();
assert.match(elem('plot').innerHTML,/>Game 2</);
assert.doesNotMatch(elem('plot').innerHTML,/>Game 1</);
elem('scoreData').onclick();
assert.match(elem('rowStats').textContent,/36 rows/);
assert.match(elem('sheet').innerHTML,/Shot %/);
elem('scoreTemplate').value='Basketball';elem('newScores').onclick();
elem('sheet').querySelectorAll=()=>Array.from({length:10},()=>({}));
elem('sheet').querySelector=()=>({focus(){}});
const fillStat=(row,col,value)=>elem('sheet').onchange({target:{dataset:{row,col},value}});
['West','Jay','2','3','5'].forEach((v,i)=>fillStat(0,i+2,v));
elem('addRow').onclick();
['2','West','Jay','3','1','7'].forEach((v,i)=>fillStat(1,i+1,v));
elem('buildScores').onclick();
assert.equal(location.hash,'#charts');
assert.equal(elem('scoreCount').textContent,'1 game');
assert.match(elem('plot').innerHTML,/Jay · PTS 12 · Makes 5 · Misses 4 · Att 9 · Shot % 55.6/);
console.log('Game picker, editable totals and manual quarter entry passed');

for(const sport of ['Basketball','Football','Soccer','Tennis','Playmakers']){
  elem('source').onchange({target:{value:sport}});
  clickGoal('results');
  const suggested=[...elem('library').innerHTML.matchAll(/data-kind="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(suggested.slice(0,2),['cards','boxScore']);
  assert.equal(suggested.filter(k=>k==='boxScore').length,1);
  elem('library').onclick({target:{closest:()=>({dataset:{kind:'boxScore'}})}});
  assert.match(elem('plot').innerHTML,/box score/i);
}
for(const row of [{player:'A',team:'B',pts:20},{makes:2,misses:1},{game:1,team:'C',runs:3},{FGM:3,FGA:7}]){
  assert.ok(suggest([row]).lists.results.slice(0,2).includes('boxScore'));
}
for(const row of [{student:'A',points:80},{year:2026,revenue:41},targetRows[0]]){
  assert.ok(!suggest([row]).lists.results.includes('boxScore'));
}
console.log('Sports box scores appear once on the first Results row and open from Suggested');
for(const [key,sport] of [['arcs','Basketball'],['throws','Football'],['rallies','Tennis']]){
  elem('source').value=sport;elem('source').onchange({target:{value:sport}});
  clickGoal('story');selectTemplate(key);
  const startSVG=elem('plot').innerHTML;
  assert.match(startSVG,/Illustrative flight paths/);
  assert.equal(elem('playRows').disabled,false);
  elem('playRows').onclick();
  pending(performance.now()+2880);
  assert.notEqual(elem('plot').innerHTML,startSVG);
  assert.doesNotMatch(elem('plot').innerHTML,/NaN|undefined|Infinity/);
  finish();elem('restartMovie').onclick();finish();
  elem('previous').onclick();
  const beforeDrag=elem('plot').innerHTML;
  elem('plot').onpointerdown({clientX:5,pointerId:5});
  elem('plot').onpointermove({clientX:155,pointerId:5});
  elem('plot').onpointerup();
  assert.notEqual(elem('plot').innerHTML,beforeDrag);
  selectTemplate('bars');
  assert.match(elem('plot').innerHTML,/Bar chart race/);
}
selectTemplate('throws');
assert.equal(elem('source').value,'Football');
assert.match(elem('plot').innerHTML,/3D football throws/);
selectTemplate('arcs');
assert.equal(elem('source').value,'Basketball');
assert.match(elem('plot').innerHTML,/3D shot arcs/);
await elem('file').onchange({target:{files:[{name:'passes.csv',text:async()=>'throw_x,throw_y,catch_x,catch_y,caught\n.2,.1,.4,.6,yes'}]}});
clickGoal('story');selectTemplate('throws');
assert.equal(elem('source').value,'local:passes.csv');
assert.match(elem('plot').innerHTML,/Pass 1 \/ 1/);
elem('playRows').onclick();finish();
assert.match(elem('plot').innerHTML,/Complete  1/);
selectTemplate('rallies');
assert.equal(elem('source').value,'local:passes.csv');
assert.equal(elem('playRows').disabled,true);
elem('mapExample').onclick();
assert.equal(elem('source').value,'Tennis');
assert.match(elem('plot').innerHTML,/3D tennis rallies/);
console.log('Sports templates, replay, dragging, sample switching, upload preservation and single-pass playback passed');

elem('source').onchange({target:{value:'Football'}});
clickGoal('story');
for(const template of ['pie','donut']){
  selectTemplate(template);
  assert.equal(elem('sliceBy').value,'play_type');
  assert.match(elem('plot').innerHTML,/Pass · 144 · 40%/);
  assert.equal(elem('position').max,4);
  elem('pace').value='1500';
  elem('playRows').onclick();
  pending(performance.now()+500);
  assert.match(elem('plot').innerHTML,/Slice 1 of 4/);
  pending(performance.now()+1650);
  assert.match(elem('plot').innerHTML,/Slice 2 of 4/);
  elem('playRows').onclick();
  elem('next').onclick();
  assert.match(elem('plot').innerHTML,/Slice 3 of 4/);
  elem('restartMovie').onclick();finish();
  assert.match(elem('plot').innerHTML,/Slice 4 of 4/);
  elem('playRows').onclick();finish();
}
clickGoal('results');
elem('library').onclick({target:{closest:()=>({dataset:{kind:'donut'}})}});
elem('addFilter').onclick();
const filterRow=elem('filters').children.at(-1);
filterRow.children[2].value='Pass';filterRow.children[2].oninput();
elem('settings').children.find(el=>el.textContent==='▶ Animate slices').onclick();
assert.equal(elem('workspace').dataset.motion,'donut');
assert.match(elem('plot').innerHTML,/play_type is Pass/);
assert.equal(elem('position').max,1);
assert.equal(elem('playRows').disabled,true);
elem('clear').onclick();
assert.equal(elem('playRows').disabled,false);
console.log('Animated pie and donut timing, replay, step controls, static handoff and filters passed');
for(const kind of ['pie','donut']){
  selectTemplate(kind);
  const before=elem('plot').innerHTML;
  assert.match(before,/data-projection="3d"/);
  elem('plot').onpointerdown({clientX:5,pointerId:7});
  elem('plot').onpointermove({clientX:105,pointerId:7});
  elem('plot').onpointerup();
  assert.notEqual(elem('plot').innerHTML,before);
  elem('sliceView').value='flat';elem('sliceView').onchange();
  assert.doesNotMatch(elem('plot').innerHTML,/data-projection/);
  elem('sliceView').value='3d';elem('sliceView').onchange();
  elem('playRows').onclick();finish();
}
console.log('3D slice drag, flat toggle and playback passed');

elem('source').onchange({target:{value:'NBA 3PA'}});
assert.equal(elem('workspace').dataset.motion,'growing');
assert.equal(elem('position').max,47);
assert.equal(elem('pace').value,'320');
elem('playRows').onclick();finish();
assert.match(elem('plot').innerHTML,/2025-26 · 37.0/);
elem('restartMovie').onclick();finish();
const seasonsCSV='Season,FG3A,annotation\n2023-24,34,Final\n2021-22,12,Start\n2022-23,,\n2021-22,18,';
await elem('file').onchange({target:{files:[{name:'seasons.csv',text:async()=>seasonsCSV}]}});
assert.equal(elem('workspace').dataset.motion,'growing');
assert.equal(elem('position').max,2);
assert.match(elem('plot').innerHTML,/2021-22 · 15.0/);
assert.doesNotMatch(elem('plot').innerHTML,/Curry|Final/);
elem('growCalc').value='sum';elem('growCalc').onchange();
assert.match(elem('plot').innerHTML,/2021-22 · 30.0/);
elem('next').onclick();
assert.match(elem('plot').innerHTML,/Final/);
selectTemplate('lines');selectTemplate('growing');
assert.equal(elem('source').value,'local:seasons.csv');
assert.equal(elem('playRows').disabled,false);
console.log('Growing line sample, replay, uploaded season table, custom milestones and switching passed');
await elem('file').onchange({target:{files:[{name:'orders.csv',text:async()=>'week,orders,launch\n1,8,\n4,19,Opening\n5,25,'}]}});
clickGoal('story');selectTemplate('growing');
elem('growTime').value='week';elem('growValue').value='orders';elem('growEvent').value='launch';
elem('growEvent').onchange();elem('playRows').onclick();finish();
assert.match(elem('plot').innerHTML,/Average orders by week/);
assert.match(elem('plot').innerHTML,/text-anchor="start"[^>]*>Opening</);
assert.doesNotMatch(elem('plot').innerHTML,/NBA|3-point/);
console.log('Generic orders CSV with custom milestone column passed');

function pickField(key,name){
  const button=elem('encodingFields').children.find(b=>b.dataset.key===key);
  assert.ok(button,key);
  button.onclick();
  const choice=elem('fieldChooser').children[1].children.find(b=>b.children[0].textContent===name);
  assert.ok(choice,name);
  choice.onclick();
}
pickField('growValue','week');
assert.match(elem('encodingHelp').textContent,/average of week/);
elem('source').onchange({target:{value:'Basketball'}});
const originalShot=elem('plot').innerHTML;
pickField('made','Use group colors');
pickField('group','player');
assert.match(elem('encodingHelp').textContent,/Color groups dots by player/);
assert.notEqual(elem('plot').innerHTML,originalShot);
elem('resetChart').onclick();
assert.equal(elem('plot').innerHTML,originalShot);
elem('swapAxes').onclick();
assert.notEqual(elem('plot').innerHTML,originalShot);
elem('undoChart').onclick();
assert.equal(elem('plot').innerHTML,originalShot);
clickGoal('compare');
pickField('agg','Count rows');
pickField('category','player');
assert.match(elem('encodingHelp').textContent,/number of rows for one player/);
const allPlayers=elem('plot').innerHTML;
assert.match(allPlayers,/data-category="Avery"/);
elem('plot').listeners.click({target:{closest:()=>({dataset:{tip:'Avery',category:'Avery'}})}});
assert.equal(elem('markActions').hidden,false);
elem('keepGroup').onclick();
assert.match(elem('size').textContent,/60 of 360/);
elem('undoChart').onclick();
assert.equal(elem('plot').innerHTML,allPlayers);
elem('keep').onclick();
const savedIndex=Number(elem('savedCount').textContent.match(/\d+/)[0])-1;
elem('source').onchange({target:{value:'Tennis'}});
elem('shots').onclick({target:{closest:()=>({dataset:{action:'Edit',index:savedIndex}})}});
assert.equal(elem('plot').innerHTML,allPlayers);
console.log('Live fields, shot colors, filters, reset, undo, axes and saved chart editing passed');
