import {starter as skylineStarter} from './skyline.mjs?v=13';
const starters={
  '3D skyline':['',skylineStarter],
  JavaScript:['',`const title = document.createElement('strong')
title.textContent = data.length + ' matching rows'
root.append(title)
for (const field of Object.keys(data[0] || {})) {
  const p = document.createElement('p')
  p.textContent = field + ' · ' + new Set(data.map(row => row[field])).size + ' distinct values'
  root.append(p)
}`],
  D3:['d3=d3@7.9.0',`const field = Object.keys(data[0])[0]
const counts = d3.rollups(data, group => group.length, d => d[field]).slice(0,10)
const width = d3.scaleLinear().domain([0,d3.max(counts,d=>d[1])]).range([0,340])
const svg = d3.select(root).append('svg').attr('viewBox','0 0 550 340')
const row = svg.selectAll('g').data(counts).join('g')
  .attr('transform', (_,i) => 'translate(0,' + (i*33+5) + ')')
row.append('rect').attr('x',130).attr('width',d=>width(d[1]))
  .attr('height',24).attr('rx',5).attr('fill','#08796b')
  .on('mouseover',function(){ d3.select(this).attr('fill','#ef783d') })
  .on('mouseout',function(){ d3.select(this).attr('fill','#08796b') })
row.append('text').attr('y',17).text(d=>String(d[0]).slice(0,14))
row.append('text').attr('x',d=>140+width(d[1])).attr('y',17).text(d=>d[1])`],
  'Observable Plot':['Plot=@observablehq/plot@0.6.17',`const field = Object.keys(data[0])[0]
root.append(Plot.plot({
  marginLeft: 110, width: root.clientWidth,
  marks: [Plot.barX(data, Plot.groupY({x:'count'}, {y:field, fill:'#08796b', tip:true}))]
}))`],
  Svelte:['',`<script>
  export let data
  export let libs
  let field = Object.keys(data[0])[0]
  $: labels = [...new Set(data.map(r => r[field]))]
</script>
<select bind:value={field}>
  {#each Object.keys(data[0]) as key}<option>{key}</option>{/each}
</select>
<h2>{labels.length} distinct values</h2>
{#each labels.slice(0,8) as label}
  <p>{label} <meter max={data.length} value={data.filter(r=>r[field]===label).length}></meter></p>
{/each}
<style>meter { width: 50% } p { font-weight: 600 }</style>`]
};
export function frame(project,data){
  const imports=[];
  for(const line of project.imports.split('\n').map(x=>x.trim()).filter(Boolean)){
    const m=line.match(/^([A-Za-z_$][\w$]*)=((?:@[a-z0-9-]+\/)?[a-z0-9_.-]+@\d+\.\d+\.\d+)$/i);
    if(!m||['root','data','libs','__proto__'].includes(m[1]))throw Error('Use one import per line such as d3=d3@7.9.0');
    imports.push([m[1],'https://esm.sh/'+m[2]+'?bundle']);
  }
  const payload=JSON.stringify({project,data,imports}).replaceAll('<','\\u003c');
  return `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://esm.sh; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<script type="importmap">{"imports":{"svelte":"https://esm.sh/svelte@4.2.19","svelte/":"https://esm.sh/svelte@4.2.19/"}}</script>
<div id="root">Starting…</div><pre id="err" style="white-space:pre-wrap"></pre>
<script type="application/json" id="payload">${payload}</script>
<script type="module">
const {project,data,imports}=JSON.parse(document.getElementById('payload').textContent);
const root=document.getElementById('root');
const show=e=>document.getElementById('err').textContent=String(e?.message||e);
window.onerror=show;
try{
 const style=document.createElement('style');style.textContent=project.css;document.head.append(style);
 const libs=Object.create(null);
 for(const [key,url] of imports)libs[key]=await import(url);
 root.replaceChildren();
 if(project.starter==='Svelte'){
   const {compile}=await import('https://esm.sh/svelte@4.2.19/compiler?bundle');
   const {js}=compile(project.code,{generate:'dom',css:'injected',discloseVersion:false});
   const url=URL.createObjectURL(new Blob([js.code],{type:'text/javascript'}));
   const App=(await import(url)).default;
   new App({target:root,props:{data,libs}});
   URL.revokeObjectURL(url);
 }else{
   const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
   await new AsyncFunction('data','root','libs',...Object.keys(libs),project.code)(data,root,libs,...Object.values(libs));
 }
}catch(e){root.replaceChildren();show(e)}
</script>`;
}
export function setupCode(getData,download,error){
  const $=id=>document.getElementById(id);
  const fields=['starter','code','css','imports'];
  const project=()=>Object.fromEntries(fields.map(k=>[k,$(k).value]));
  const stop=()=>{$('output').removeAttribute('srcdoc');$('output').hidden=true};
  const reset=()=>{stop();[$('imports').value,$('code').value]=starters[$('starter').value]};
  reset();
  $('reset').onclick=()=>{if(confirm('Replace code and imports with the selected starter?'))reset()};
  $('starter').onchange=()=>{if(Object.values(starters).some(s=>s[1]===$('code').value))reset()};
  $('stop').onclick=stop;
  $('run').onclick=()=>{
    stop();error();
    try{
      if(!getData().length)throw Error('No matching data');
      $('output').srcdoc=frame(project(),getData());$('output').hidden=false;
    }catch(e){error(e.message)}
  };
  $('saveCode').onclick=()=>download('visualization.json',new Blob([JSON.stringify(project(),null,2)],{type:'application/json'}));
  $('openCode').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      const p=JSON.parse(await file.text());
      if(!Object.hasOwn(starters,p.starter)||fields.some(k=>typeof p[k]!=='string'))throw Error('Choose a DataVis code file.');
      stop();for(const k of fields)$(k).value=p[k];
    }catch(e){error(e.message)}finally{$('openCode').value=''}
  };
}
