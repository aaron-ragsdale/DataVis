import {renderSVG,infer,spatial,sportOf,kinds,catalog,palettes,escapeXML as E} from './charts.mjs';
import {sample,parse} from './data.mjs';
import {setupCode} from './code.mjs';
const $=id=>document.getElementById(id);
const sets=new Map(), defaults={Tennis:'tennisHeat',Basketball:'basketball',Football:'football',Soccer:'soccer',Training:'bar'};
for(const name of Object.keys(defaults)){
  sets.set(name,sample(name));$('source').add(new Option(name+' · Sample',name));
}
let rows,filtered,config,filter='',match='',svg='',pinned=false;
function error(s=''){$('error').hidden=!s;$('error').textContent=s}
function download(name,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function choose(kind){
  if(config.kind==='serve'&&filter==='stroke'&&match==='Serve'){filter=match=''}
  config.kind=kind;config.title='';
  if(kind==='cloud')config.text=infer(rows).text;
  if(kind==='serve'&&rows.some(r=>r.stroke==='Serve')&&!filter){filter='stroke';match='Serve'}
  library();settings();draw();
}
function load(name){
  rows=sets.get(name);filter=match='';
  const cols=Object.keys(rows[0]),guesses=infer(rows);
  config={...guesses,palette:'Lagoon',agg:'count',bins:16,flip:false,units:'normalized'};
  if(name.startsWith('local:')&&guesses.x&&guesses.y){
    const max=rows.reduce((m,r)=>Math.max(m,+r[guesses.x]||0,+r[guesses.y]||0),0);
    if(max>1)config.units='percent';
  }
  const tennis=cols.some(c=>/serve|stroke|rally|tennis/i.test(c));
  choose(Object.hasOwn(defaults,name)?defaults[name]:tennis&&guesses.x&&guesses.y?'tennisHeat':'bar');
}
const icons=['▥','⌁','◩','⁙','◌','▥','⊡','◉','▦','Aa','▧'];
function library(){
  $('library').innerHTML=Object.entries(catalog).map(([sport,types])=>'<details '+(sport===sportOf(config.kind)?'open':'')+'><summary>'+sport+'</summary>'+
    Object.entries(types).map(([id,label],i)=>'<button data-kind="'+id+'" aria-pressed="'+(config.kind===id)+'"><i>'+(sport==='Data charts'?icons[i]:id.endsWith('Heat')?'▧':'◎')+'</i>'+label+'</button>').join('')+'</details>').join('');
  $('badge').textContent=sportOf(config.kind)+' / '+kinds[config.kind];
}
$('library').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.kind)};
function settings(){
  const k=config.kind,cols=Object.keys(rows[0]),court=sportOf(k)!=='Data charts'&&k!=='yards';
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
  if(k==='cloud')select('Text','text');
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
  if(!k.endsWith('Heat')&&!['heat','zones'].includes(k))select('Palette','palette',Object.keys(palettes));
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
const hint='Hover or focus a mark for details. Click to pin it.';
function draw(){
  error();pinned=false;svg='';$('inspect').textContent=hint;
  filtered=filter&&match!==''?rows.filter(r=>String(r[filter]??'')===match):rows;
  $('size').textContent=filtered.length+' / '+rows.length+' rows';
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
  try{
    if(file.size>10*1024*1024)throw Error('File exceeds 10 MiB.');
    const data=parse(await file.text(),file.name),id='local:'+file.name;
    if(!sets.has(id))$('source').add(new Option(file.name,id));
    sets.set(id,data);$('source').value=id;load(id);
  }catch(e){error(e.message)}finally{$('file').value=''}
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
load('Tennis');
