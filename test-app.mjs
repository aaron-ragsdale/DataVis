import assert from 'node:assert/strict';
class Element {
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
assert.ok(elem('plot').innerHTML.includes('Court heat map'));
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
