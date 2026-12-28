import {metrics,renderSVG,spatial,sportOf,kinds,catalog,palettes,escapeXML as E} from './charts.mjs';
import {sample,parse} from './data.mjs';
import {setupCode} from './code.mjs';
const $=id=>document.getElementById(id);
import {types,detectFile,suggest,readMedia,words} from './sources.mjs';
import {fileIcons,icon} from './icons.mjs';
palettes.Play=['#7751dc','#069fca','#e7517e','#12ad88','#ef981b','#4352ae'];
const sets=new Map(), defaults={Performance:'multiLine',Tennis:'tennisHeat',Basketball:'basketball',Football:'football',Soccer:'soccer',Training:'bar'};
const current={table:'Performance',text:'Story',image:'Colors',audio:'Sound',video:'Clip'};
const sourceType=new Map();
for(const name of Object.keys(defaults)){
  sets.set(name,sample(name));$('source').add(new Option(name+' · Sample',name));
}
const examples={
  text:words('We play together. We pass the ball. We learn together. Play, pass, move, jump. Play together. We move fast. Pass the ball. Play together.'),
  image:Array.from({length:200},(_,i)=>({color:['Purple','Pink','Blue','Yellow','Purple','Blue','Blue','Green'][i%8],brightness:Math.round(128+80*Math.sin(i))})),
  audio:Array.from({length:120},(_,i)=>({seconds:i/20,volume:Math.abs(.53*Math.sin(i/13)+.28*Math.sin(i/4))})),
  video:Array.from({length:40},(_,i)=>({seconds:i/4,brightness:Math.round(120+65*Math.sin(i/8)+14*Math.sin(i/2)),motion:Math.round(40+32*Math.sin(i/3))}))
};
for(const [type,rs] of Object.entries(examples)){
  const key=current[type];sourceType.set(key,type);sets.set(key,rs);$('source').add(new Option(key+' · Sample',key));
}
let activeType='table',plan,showAll=false,busy=false;
function tiles(){
  $('tiles').innerHTML=Object.entries(types).map(([id,[title,formats]])=>
    '<div class="tile '+id+'"><button class="pick" data-type="'+id+'" aria-pressed="'+(activeType===id)+'" title="Show '+title.toLowerCase()+' and matching charts">'+fileIcons[id]+'<span>'+title+'<small>'+formats+'</small></span></button>'+
    '<button class="plus" data-add="'+id+'" aria-label="Open '+title.toLowerCase()+' file" title="Open '+title.toLowerCase()+' file">+</button></div>').join('');
}
function browse(type){
  if(busy)return;
  $('file').accept=type?types[type][2]:Object.values(types).map(t=>t[2]).join(',');
  $('file').click();
}
$('upload').onclick=()=>browse();
$('tiles').onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.dataset.add)browse(b.dataset.add);
  if(b.dataset.type){const key=current[b.dataset.type];$('source').value=key;load(key)}
};
let rows,filtered,config,filter='',match='',svg='',pinned=false;
function error(s=''){$('error').hidden=!s;$('error').textContent=s}
function download(name,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function choose(kind){
  if(config.kind==='serve'&&filter==='stroke'&&match==='Serve'){filter=match=''}
  const cols=Object.keys(rows[0]);
  const find=(re,alt)=>cols.find(c=>re.test(c))||alt;
  const prior=config.kind;
  config.kind=kind;config.title='';
  if(Object.hasOwn(catalog['Multiple variables'],kind)){
    if(!Object.hasOwn(catalog['Multiple variables'],prior)||kind==='venn'||prior==='venn'||(kind==='correlation'&&config.fields.length<2)){
      config.fields=kind==='venn'?plan.flags.slice(0,3):kind==='correlation'?plan.numbers.slice(0,6):plan.numbers.filter(c=>c!==config.category).slice(0,3);
    }
    config.reduce='mean';
  }
  if(kind==='diverging'){config.value=find(/^(change|delta|gain|yards)$/i,config.value);config.agg='sum'}
  if(kind==='waterfall')config.value=find(/^(change|delta|gain|yards)$/i,config.value);
  if(kind==='bullet'){config.value=find(/^(actual|score|points)$/i,config.value);config.reduce='mean'}
  if(['horizontal','pictogram','pyramid','pie'].includes(kind))config.agg='count';
  if(kind==='cloud')config.text=plan.mappings.text||config.category;
  if(kind==='serve'&&rows.some(r=>r.stroke==='Serve')&&!filter){filter='stroke';match='Serve'}
  library();settings();draw();
}
function load(name){
  rows=sets.get(name);filter=match='';
  activeType=sourceType.get(name)||'table';current[activeType]=name;showAll=false;
  plan=suggest(rows,activeType,name.startsWith('local:')?'':name);tiles();
  const cols=Object.keys(rows[0]),guesses=plan.mappings;
  config={...guesses,palette:'Play',agg:'count',bins:16,flip:false,units:'normalized'};
  const n=plan.numbers;
  for(const [i,key] of ['start','end','open','close','low','high','target'].entries())config[key]??=cols.find(c=>c.toLowerCase()===key)||n[i%n.length];
  if(name.startsWith('local:')&&guesses.x&&guesses.y){
    const max=rows.reduce((m,r)=>Math.max(m,+r[guesses.x]||0,+r[guesses.y]||0),0);
    if(max>1)config.units='percent';
  }
  choose(defaults[name]||plan.ids[0]);
}
function library(){
  const choice=id=>'<button data-kind="'+id+'" aria-pressed="'+(config.kind===id)+'">'+icon(id)+'<span>'+kinds[id]+'</span></button>';
  $('auto').setAttribute('aria-pressed',String(!showAll));
  $('all').setAttribute('aria-pressed',String(showAll));
  $('why').textContent=showAll?'Browse all '+Object.keys(kinds).length+' views.':plan.reason;
  $('library').innerHTML=showAll?Object.entries(catalog).map(([sport,types])=>'<details '+(sport===sportOf(config.kind)?'open':'')+'><summary>'+sport+'</summary><div class="choices">'+Object.keys(types).map(choice).join('')+'</div></details>').join(''):'<div class="choices">'+plan.ids.map(choice).join('')+'</div>';
  $('badge').textContent=activeType==='table'?sportOf(config.kind):types[activeType][0];
}
$('auto').onclick=()=>{showAll=false;if(!plan.ids.includes(config.kind))choose(plan.ids[0]);else library()};
$('all').onclick=()=>{showAll=true;library()};
$('library').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.kind)};
function settings(){
  const k=config.kind,cols=Object.keys(rows[0]),court=['Tennis','Basketball','Football','Soccer'].includes(sportOf(k))&&k!=='yards';
  const host=$('settings');host.replaceChildren();
  function field(label,el,parent=host){
    const l=document.createElement('label');l.append(label,el);parent.append(l);return el;
  }
  function select(label,key,values=cols,empty=''){
    const el=field(label,document.createElement('select'));
    if(empty)el.add(new Option(empty,''));
    for(const v of values)el.add(new Option(v,v));
    if(!values.includes(config[key])&&!empty)config[key]=values[0];
    el.value=config[key]??'';
    el.onchange=()=>{config[key]=el.value;if(key==='agg')settings();draw()};
  }
  const title=field('Chart title',document.createElement('input'));
  title.placeholder=kinds[k];title.value=config.title;title.maxLength=62;title.oninput=()=>{config.title=title.value;draw()};
  function measure(){select('Measure','agg',['count','sum','mean']);config.reduce=config.agg==='mean'?'mean':'sum';if(config.agg!=='count')select('Value','value')}
  if(k==='profile'){
    const pages=Math.ceil(cols.length/9);
    if(pages>1){
      const p=field('Columns',document.createElement('select'));
      for(let i=0;i<pages;i++)p.add(new Option((i*9+1)+'–'+Math.min(cols.length,i*9+9),i));
      p.value=config.page||0;p.onchange=()=>{config.page=+p.value;draw()};
    }
  }else if(k==='number'||k==='cards'){
    if(k==='number'){
      const p=field('Statistic',document.createElement('select'));
      for(const [key,val] of Object.entries(metrics))p.add(new Option(val,key));
      p.value=config.metric||'mean';p.onchange=()=>{config.metric=p.value;settings();draw()};
    }
    if(k==='cards'||!['rows','columns'].includes(config.metric))select('Column','value');
  }else if(Object.hasOwn(catalog['Multiple variables'],k)){
    if(!['venn','correlation'].includes(k)){
      select(k==='radar'?'Compare groups':'Horizontal groups','category');
      select('Summarize by','reduce',['mean','sum']);
    }
    const note=document.createElement('p');
    note.textContent=k==='venn'?'Choose 2–3 yes/no columns.':k==='combo'?'First checked column is bars. Others are lines on the same scale.':k==='radar'?'Select 3–6 measures with comparable units.':'Choose 2–6 columns. Series follow column order.';
    host.append(note);
    const list=document.createElement('div');list.className='fieldlist';host.append(list);
    for(const c of cols){
      const b=document.createElement('input');b.type='checkbox';b.checked=config.fields.includes(c);
      field(c,b,list);
      b.onchange=()=>{config.fields=cols.filter((_,i)=>list.children[i].lastChild.checked);draw()};
    }
  }else if(['horizontal','diverging','pictogram','pyramid','waterfall','gantt','bullet','candle','pie'].includes(k)){
    select(k==='gantt'?'Task':'Category','category');
    if(k==='gantt'){select('Start · date or number','start');select('End · date or number','end')}
    else if(k==='candle'){for(const c of ['open','close','low','high'])select(c.toUpperCase(),c)}
    else if(k==='bullet'){select('Actual','value');select('Target','target');select('Summarize by','reduce',['mean','sum'])}
    else if(k==='waterfall')select('Change per row','value');
    else{
      measure();
      if(k==='pie'){
        const b=document.createElement('input');b.type='checkbox';b.checked=config.explode;
        field('Offset largest slice',b);b.onchange=()=>{config.explode=b.checked;draw()};
      }
    }
  }else if(k==='cloud')select('Text','text');

  else if(spatial(k)||['line','area'].includes(k)){
    select('Horizontal · X','x');select('Vertical · Y','y');
    if(k==='bubble')select('Bubble size','value');
    if(k==='zones')select('Shot result','made');
    if(court){
      select('Coordinates','units',['normalized','percent','native']);
      const hint=document.createElement('p');
      hint.textContent='0–1 normalized · 0–100 percent · native '+({Tennis:'78 × 36 ft',Basketball:'50 × 50 ft half court',Football:'120 × 53⅓ yd',Soccer:'105 × 68 m'})[sportOf(k)]+'. Origin at top left.';
      host.append(hint);
      const b=document.createElement('button');b.textContent=config.flip?'Y origin ↑ Bottom':'Y origin ↓ Top';
      b.onclick=()=>{config.flip=!config.flip;settings();draw()};host.append(b);
    }
    if(!k.endsWith('Heat')&&!['heat','zones','area','line'].includes(k))select('Color by','group',cols,'Single color');
  }else{
    if(k!=='histogram')select('Category','category');
    if(['bar','donut','treemap'].includes(k))select('Measure','agg',['count','sum','mean']);
    if(config.agg!=='count'||['box','histogram','yards'].includes(k))select(k==='yards'?'Yards':'Value','value');
  }
  if(['zones','heat','histogram'].includes(k)||k.endsWith('Heat')){
    const b=field('Bins across · '+config.bins,document.createElement('input'));b.type='range';b.min=3;b.max=50;b.value=config.bins;
    b.oninput=()=>{config.bins=+b.value;b.parentElement.firstChild.nodeValue='Bins across · '+b.value;draw()};
  }
  if(!k.endsWith('Heat')&&!['heat','zones','correlation','profile'].includes(k)){
    const swatches=document.createElement('div');swatches.className='swatches';
    const group=document.createElement('div');group.className='colors';group.append('Colors',swatches);host.append(group);
    for(const [name,colors] of Object.entries(palettes)){
      const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);
      b.setAttribute('aria-pressed',String(name===config.palette));
      b.innerHTML=colors.slice(0,4).map(c=>'<i style="background:'+c+'"></i>').join('');
      b.onclick=()=>{config.palette=name;settings();draw()};swatches.append(b);
    }
  }
  const filters=$('filters');filters.replaceChildren();
  const f=field('Column',document.createElement('select'),filters);
  f.add(new Option('All rows',''));cols.forEach(c=>f.add(new Option(c,c)));f.value=filter;
  f.onchange=()=>{filter=f.value;match='';settings();draw()};
  if(filter){
    const v=field('Exact value',document.createElement('input'),filters),list=document.createElement('datalist');
    list.id='choices';v.setAttribute('list',list.id);v.value=match;
    for(const item of [...new Set(rows.map(r=>String(r[filter]??'')))].slice(0,500))list.append(new Option(item,item));
    filters.append(list);v.oninput=()=>{match=v.value;draw()};
  }
}
$('clear').onclick=()=>{filter=match='';settings();draw()};
const hint='Tap a part of the chart to see its numbers.';
function draw(){
  error();pinned=false;svg='';$('inspect').textContent=hint;
  filtered=filter&&match!==''?rows.filter(r=>String(r[filter]??'')===match):rows;
  $('size').textContent=filtered.length.toLocaleString()+' of '+rows.length.toLocaleString()+' rows';
  $('caption').textContent='Data preview · first '+Math.min(filtered.length,25)+' matching rows';
  const cols=Object.keys(rows[0]);
  $('table').innerHTML='<table><thead><tr>'+cols.map(c=>'<th>'+E(c)+'</th>').join('')+'</tr></thead><tbody>'+filtered.slice(0,25).map(r=>'<tr>'+cols.map(c=>'<td>'+E(r[c])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  try{svg=renderSVG(filtered,config);$('plot').innerHTML=svg}
  catch(e){$('plot').innerHTML='<p class="empty">'+E(e.message)+'</p>'}
  $('svg').disabled=$('png').disabled=!svg;
  $('output').hidden=true;$('output').removeAttribute('srcdoc');
}
for(const event of ['pointerover','focusin','click'])$('plot').addEventListener(event,e=>{
  const mark=e.target.closest('[data-tip]');
  if(event==='click')pinned=mark&&pinned!==mark?mark:false;
  $('inspect').textContent=(pinned?'Pinned · ':'')+((pinned||mark)?.dataset.tip||hint);
});
$('source').onchange=e=>load(e.target.value);
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(busy)return;
  busy=true;$('source').disabled=true;$('upload').disabled=true;
  try{
    const type=detectFile(file.name);
    error('Reading '+file.name+'…');
    if(file.size>25*1024*1024)throw Error('Choose a media file under 25 MiB.');
    if(['table','text'].includes(type)&&file.size>10*1024*1024)throw Error('File exceeds 10 MiB.');
    const data=type==='table'?parse(await file.text(),file.name):await readMedia(file,type),id='local:'+file.name;
    if(!data.length)throw Error('No usable data found.');
    sourceType.set(id,type);
    if(!sets.has(id))$('source').add(new Option(file.name,id));
    sets.set(id,data);$('source').value=id;load(id);
  }catch(e){error(e.message)}finally{$('file').value='';busy=false;$('upload').disabled=false;$('source').disabled=false}
};
$('svg').onclick=()=>download(config.kind+'.svg',new Blob([svg],{type:'image/svg+xml'}));
$('png').onclick=async()=>{
  const img=new Image(),url=URL.createObjectURL(new Blob([svg.replace('<svg ','<svg width="1680" height="1104" ')],{type:'image/svg+xml'}));
  const kind=config.kind;
  try{
    img.src=url;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=1680;canvas.height=1104;
    canvas.getContext('2d').drawImage(img,0,0);
    canvas.toBlob(blob=>blob?download(kind+'.png',blob):error('PNG unavailable'));
  }catch{error('PNG export unavailable. Try SVG.')}finally{URL.revokeObjectURL(url)}
};
setupCode(()=>filtered,download,error);
load('Performance');
