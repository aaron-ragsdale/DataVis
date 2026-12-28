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
assert.ok(elem('plot').innerHTML.includes('Multi-line'));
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
import {suggest,volume,picture,words,detectFile} from './sources.mjs';
for(const [type,preset] of Object.entries({text:'cloud',audio:'line',image:'bar',video:'line',table:'multiLine'})){
  elem('tiles').onclick({target:{closest:()=>({dataset:{type}})}});
  assert.ok(elem('library').innerHTML.includes('data-kind="'+preset+'" aria-pressed="true"'),type);
  assert.ok(elem('plot').innerHTML.startsWith('<svg'),type);
  elem('all').onclick();
  assert.equal(elem('library').innerHTML.match(/data-kind=/g).length,45);
  elem('auto').onclick();
  assert.ok(elem('library').innerHTML.match(/data-kind=/g).length<=8);
}
assert.equal(suggest([{comments:'I like playing a lot'}]).ids[0],'cloud');
assert.equal(suggest([{made:'Made',x:0.21,y:0.2}]).ids[0],'basketball');
assert.equal(suggest([{x:0.21,y:0.2,stroke:'Serve'}]).ids[0],'tennisHeat');
assert.equal(suggest([{start:'2026-01-01',end:'2026-02-01'}]).ids[0],'gantt');
assert.equal(suggest([{temperature:0}]).ids[0],'histogram');
assert.equal(suggest([{seconds:0,value:4}]).ids[0],'line');
assert.equal(suggest([{country:'Cameroon'}]).ids[0],'bar');
assert.equal(suggest([{country:'Cameroon'}]).mappings.metric,'count');
assert.deepEqual(words('Play, play!').map(r=>r.word),['play','play']);
assert.equal(detectFile('Photo.JPG'),'image');
assert.equal(picture(new Uint8ClampedArray([255,0,0,255,0,0,0,0]))[0].color,'Red');
assert.equal(volume({length:2,numberOfChannels:1,sampleRate:5,getChannelData:()=>[-.4,.5]})[0].volume,.4);
console.log('Tile navigation, chart matching and media feature tests passed');
