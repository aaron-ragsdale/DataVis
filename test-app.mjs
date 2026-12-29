import assert from 'node:assert/strict';
class Element {
  setAttribute(){}
  constructor(){this.children=[];this.value='';this.dataset={}}
  append(...args){this.children.push(...args)}
  add(item){this.append(item)}
  replaceChildren(){this.children=[]}
  addEventListener(){}
  removeAttribute(){}
}
const elements=new Map();
globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},createElement(){return new Element()}};
globalThis.Option=Element;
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
const clickGoal=goal=>elem('tiles').onclick({target:{closest:()=>({dataset:{goal}})}});
elem('source').onchange({target:{value:'Basketball'}});
for(const goal of ['compare','progress','story','location','results']){
  clickGoal(goal);
  assert.ok(elem('plot').innerHTML.startsWith('<svg'),goal+' '+elem('plot').innerHTML.slice(0,100));
  elem('all').onclick();
  assert.equal(elem('library').innerHTML.match(/data-kind=/g).length,46);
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
assert.equal(elem('player').hidden,false);
elem('playRows').onclick();
assert.match(elem('rowCount').textContent,/^1 of /);
elem('playRows').onclick();
elem('position').value=3;
elem('position').oninput();
elem('sceneCaption').value='First <three>';
elem('sceneCaption').oninput();
assert.match(elem('plot').innerHTML,/First &lt;three&gt;/);
assert.match(elem('plot').innerHTML,/3 of \d+ rows/);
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
assert.match(elem('slide').innerHTML,/3 of \d+ rows/);
clickGoal('results');
assert.equal(elem('player').hidden,true);
console.log('Consistency charts, playback, captions and saved story navigation passed');
