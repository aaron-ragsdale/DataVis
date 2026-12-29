import {setupBuilder,binding,roleName,explain,filmBindings,filmHelp} from './builder.mjs?v=24';
import {nbaName,nbaRows,buildGrowing} from './growing.mjs?v=23';
import {sliceModes,buildSlices,sliceIndex} from './slices.mjs?v=21';
import {sports3D,flightFields,buildFlights,spinOffset} from './flights.mjs?v=19';
import {scoreDefaults,scoreRows,sports} from './scores.mjs?v=19';
import {csv} from './prepare.mjs?v=15';
import {setupWorkspace} from './workspace.mjs?v=17';
import {skyline} from './skyline.mjs?v=13';
import {templates as baseTemplates,buildMovie} from './motion.mjs?v=14';
import {axes,timeline,measures,series,describe,trace} from './timeline.mjs?v=22';
import {metrics,reachMeasures,renderSVG,spatial,sportOf,kinds,catalog,palettes,escapeXML as E} from './charts.mjs?v=24';
import {sample,parse} from './data.mjs?v=19';
import {setupCode} from './code.mjs?v=13';
const templates={growing:'Growing line',...baseTemplates,...sliceModes,...Object.fromEntries(Object.entries(sports3D).map(([key,s])=>[key,s.title])),skyline:'3D skyline'};
const $=id=>document.getElementById(id);
import {goals,tableOnly,suggest,outcomeTable,matches,bySession,report} from './sources.mjs?v=18';
import {icon} from './icons.mjs?v=17';
palettes.Play=['#7751dc','#069fca','#e7517e','#12ad88','#ef981b','#4352ae'];
const sets=new Map(),names=['Basketball','Tennis','Football','Soccer','Training','Performance','Movement'];
for(const name of names){
  const data=name==='Movement'?Array.from({length:96},(_,i)=>({
    player:['Avery','Blair','Casey'][i%3],session:Math.floor(i/12)+1,rep:Math.floor(i%12/3)+1,
    jump_height_cm:Math.round(26+3*Math.sin(i)+i%3*4+i*.12),balance_seconds:Math.round(12+i*.1+4*Math.cos(i))
  })):sample(name);
  sets.set(name,outcomeTable(data));$('source').add(new Option(name+' · Sample',name));
}
// Invented per-season totals with several changes of leader.
const players=['River','Avery','Sam','Frankie','Devon','Billie','Ellis','Quinn'];
sets.set('Playmakers',Array.from({length:72},(_,i)=>{
  const year=Math.floor(i/8),id=i%8;
  return {player:players[id],year:2018+year,assists:Math.round(460+160*Math.sin(.82*year+id*2.4)+65*Math.cos(.47*year+id))};
}));
$('source').add(new Option('Playmakers · Sample','Playmakers'));
sets.set(nbaName,nbaRows);
$('source').add(new Option('NBA 3PA · 1979–2026',nbaName));
let active='location',plan,showAll=false,busy=false,source='',rules=[],saved=[],rows,filtered,config,svg='',pinned=false;
function tiles(){
  $('tiles').innerHTML=Object.entries(goals).map(([id,[title,desc,img]],i)=>{
    const off=!plan.lists[id].length;
    return '<div class="tile '+['table','text','image','audio','video'][i]+'"><button class="pick" data-goal="'+id+'" aria-pressed="'+(active===id)+'" '+(off?'disabled':'')+'>'+icon(img)+'<span>'+title+'<small>'+(off?(id==='location'?'Needs two numbers':'Needs measurements'):desc)+'</small></span></button></div>';
  }).join('');
}
$('upload').onclick=()=>{if(!busy)$('file').click()};
$('tiles').onclick=e=>{
  const id=e.target.closest('button')?.dataset.goal;
  if(id&&plan.lists[id].length){showAll=false;setGoal(id)}
};
function isThreePointSeries(){
  const cols=Object.keys(rows[0]);
  return cols.some(c=>/^(season|year)$/i.test(c))&&cols.some(c=>/^(3pa|fg3a)/i.test(c));
}
function setGoal(id){
  frameKey=null;
  active=id;
  const palette=config?.palette||'Play';
  config={names:new Map(),...plan.mappings,palette,agg:'count',bins:16,flip:false,units:'normalized',title:'',note:'',xlabel:'',ylabel:''};
  const n=plan.numbers,cols=Object.keys(rows[0]);
  for(const [i,key] of ['start','end','open','close','low','high','target'].entries())config[key]??=cols.find(c=>c.toLowerCase()===key)||n[i%n.length];
  if(plan.x&&plan.y&&rows.some(r=>+r[plan.x]>1||+r[plan.y]>1))config.units='percent';
  if(id==='compare'&&plan.measure)config.agg='mean';
  if(id==='progress')config.category=plan.time||plan.group;
  if(id==='story'&&plan.lists.story.includes('reach'))config.reachMetric='targets';
  selectMode(id==='story'?(isThreePointSeries()?'growing':plan.lists.location.includes('reach')?'shots':'bars'):'',true);
  tiles();
  choose(id==='story'&&!plan.x&&plan.measure?'cards':plan.lists[id][0]);
}
function error(s=''){$('error').hidden=!s;$('error').textContent=s}
function download(name,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
const renderBuilder=setupBuilder();
let fieldBindings=[],edits=[],initialEdit,lastEdit;
function chartState(){
  return structuredClone({config,rules,active,source,sport:$('sportChoice').value});
}
function trackEdit(){
  if(active==='story')return;
  const signature=JSON.stringify([config,rules],(_,v)=>v instanceof Map?[...v]:v);
  if(lastEdit?.signature===signature)return;
  if(lastEdit)edits.push(lastEdit);
  if(edits.length>30)edits.shift();
  lastEdit={signature,state:chartState()};
  initialEdit??=lastEdit;
  $('undoChart').disabled=!edits.length;
  $('resetChart').disabled=signature===initialEdit.signature;
}
function restoreEdit(edit){
  lastEdit=edit;
  ({config,rules}=structuredClone(edit.state));
  settings();library();draw();
  $('undoChart').disabled=!edits.length;
  $('resetChart').disabled=edit.signature===initialEdit.signature;
}
$('undoChart').onclick=()=>{if(edits.length)restoreEdit(edits.pop())};
$('resetChart').onclick=()=>{if(initialEdit){edits.push(lastEdit);restoreEdit(initialEdit)}};
$('swapAxes').onclick=()=>{
  [config.x,config.y]=[config.y,config.x];
  [config.xlabel,config.ylabel]=[config.ylabel,config.xlabel];
  settings();draw();
};
function updateBuilder(){
  $('swapAxes').hidden=!!mode||!fieldBindings.some(b=>b.key==='x')||!fieldBindings.some(b=>b.key==='y');
  $('undoChart').hidden=$('resetChart').hidden=active==='story';
  const sample=filtered.length?filtered:rows;
  renderBuilder(mode?filmBindings(mode):fieldBindings,sample,mode?filmHelp(mode):explain(config,sample));
}
function choose(kind){
  edits=[];initialEdit=lastEdit=null;
  rules=rules.filter(r=>!r.serve);
  if(kind==='serve'&&rows.some(r=>r.stroke==='Serve')&&!rules.some(r=>r.key==='stroke'))rules.push({key:'stroke',op:'is',value:'Serve',serve:true});
  const cols=Object.keys(rows[0]);
  const find=(re,alt)=>cols.find(c=>re.test(c))||alt;
  const prior=config.kind;
  config.kind=kind;
  if(kind==='boxScore'&&active==='story'){setGoal('results');choose('boxScore');return}
  if(kind==='boxScore'&&!config.scoreConfig)config.scoreConfig=scoreDefaults(rows,$('sportChoice').value==='auto'?source:plan.sport);
  if(prior!==kind){config.legend=config.direct=undefined;config.labelField='';config.names=new Map();config.title='';config.note='';config.xlabel='';config.ylabel=''}
  if(['line','area'].includes(kind)&&active==='progress'){
    config.x=plan.time||plan.numbers[0];config.y=plan.measure;config.average=true;
  }else config.average=false;
  if(['location','story'].includes(active)&&plan.x&&plan.y){config.x=plan.x;config.y=plan.y}
  if(kind==='bar')config.agg=active==='compare'&&plan.measure?'mean':'count';
  if(kind==='horizontal'&&active==='compare'&&plan.measure)config.agg='mean';
  if(Object.hasOwn(catalog['Multiple variables'],kind)){
    if(!Object.hasOwn(catalog['Multiple variables'],prior)||kind==='venn'||prior==='venn'||(kind==='correlation'&&config.fields.length<2)){
      config.fields=kind==='venn'?plan.flags.slice(0,3):kind==='correlation'?plan.numbers.slice(0,6):(plan.metrics.length>=2?plan.metrics:plan.numbers).filter(c=>c!==config.category).slice(0,3);
    }
    config.reduce='mean';
  }
  if(kind==='diverging'){config.value=find(/^(change|delta|gain|yards)$/i,config.value);config.agg='sum'}
  if(kind==='waterfall')config.value=find(/^(change|delta|gain|yards)$/i,config.value);
  if(kind==='bullet'){config.value=find(/^(actual|score|points)$/i,config.value);config.reduce='mean'}
  if(['pictogram','pyramid','pie'].includes(kind))config.agg='count';
  if(kind==='cloud')config.text=plan.mappings.text||config.category;
  library();settings();draw();
}
function load(name){
  rows=sets.get(name);rules=[];showAll=false;source=name;
  plan=suggest(rows,name.startsWith('local:')?'':name);
  $('sportChoice').value='auto';
  $('autoSport').textContent=['Basketball','Tennis','Football','Soccer'].includes(plan.sport)?'Auto · '+plan.sport:'Auto';
  setGoal(name==='Playmakers'||isThreePointSeries()?'story':plan.goal);
}
$('sportChoice').onchange=()=>{
  plan=suggest(rows,source.startsWith('local:')?'':source,$('sportChoice').value);
  choose(plan.lists.location[0]);
};
function library(){
  $('sportPicker').hidden=showAll||active!=='location';
  const choice=id=>'<button data-kind="'+id+'" aria-pressed="'+(config.kind===id)+'">'+icon(id)+'<span>'+kinds[id]+'</span></button>';
  $('auto').setAttribute('aria-pressed',String(!showAll));
  $('all').setAttribute('aria-pressed',String(showAll));
  $('why').textContent=showAll?'Browse all '+Object.keys(kinds).length+' views.':({results:'See totals, averages and consistency.',compare:'Choose a group and a measurement.',progress:plan.time==='game'?'Track changes across games.':'Track changes over time.',location:'Check the X and Y units.',story:'Pick an order and a measure. Purple shows your progress. Gray shows what comes next.'})[active];
  $('library').innerHTML=showAll?Object.entries(catalog).map(([sport,types])=>'<details '+(sport===sportOf(config.kind)?'open':'')+'><summary>'+sport+'</summary><div class="choices">'+Object.keys(types).map(choice).join('')+'</div></details>').join(''):'<div class="choices">'+plan.lists[active].map(choice).join('')+'</div>';
  $('badge').textContent=kinds[config.kind];
}
$('auto').onclick=()=>{showAll=false;if(!plan.lists[active].includes(config.kind))choose(plan.lists[active][0]);else library()};
$('all').onclick=()=>{showAll=true;library()};
$('library').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.kind)};
let scoreGames=[];
function scoreSettings(host,field){
  const opt=config.scoreConfig,cols=Object.keys(rows[0]);
  const pick=(label,key,list,empty='')=>{
    const el=field(label,document.createElement('select'));
    if(empty)el.add(new Option(empty,''));
    for(const item of list){
      const [v,t]=Array.isArray(item)?item:[item,item];
      el.add(new Option(t,v));
    }
    el.value=opt[key]||'';
    el.onchange=()=>{
      if(key==='sport')config.scoreConfig=scoreDefaults(rows,el.value);
      else opt[key]=el.value;
      if(key==='game'||key==='sport')config.gameId='';
      settings();draw();
    };
    return el;
  };
  pick('Sport','sport',sports);
  pick('What did you record?','mode',[['shots','One row per shot'],['totals','Stats or totals per row']]);
  const note=document.createElement('p');
  note.textContent=opt.mode==='shots'?'Only makes earn the shot value. Shot % includes all recorded attempts.':'Use one row per player per period or game. Leave out subtotal rows to avoid counting twice.';
  host.append(note);
  pick(opt.mode==='shots'?'Shot value':'Points scored','points',cols,'No points recorded');
  if(opt.mode==='shots')pick('Make or miss','result',cols,'Choose a field');
  pick('Group games by','game',cols,'One game');
  pick('Period','period',cols,'Whole game');
  pick('Team','team',cols,'No teams');
  pick('Player','player',cols,'Team stats only');
  if(opt.mode==='totals'){
    pick('Makes','makes',cols,'None');
    pick('Misses','misses',cols,'None');
    pick('Attempts','attempts',cols,'From makes + misses');
  }
  pick('Count by event','event',cols,'None');
  const details=document.createElement('details'),heading=document.createElement('summary');
  heading.textContent='More stats to total';details.append(heading);host.append(details);
  for(const col of plan.numbers){
    if([opt.game,opt.period,opt.team,opt.player,opt.event,opt.points,opt.makes,opt.misses,opt.attempts,opt.result].includes(col))continue;
    const input=document.createElement('input');input.type='checkbox';input.checked=opt.stats.includes(col);
    input.onchange=()=>{opt.stats=input.checked?[...opt.stats,col]:opt.stats.filter(k=>k!==col);draw()};
    field(col,input,details);
  }
}
function syncGames(games,game){
  scoreGames=games;
  const label=game.sport==='Tennis'?'Match ':'Game ';
  config.gameId=game.id;
  options('scoreGame',games.map(g=>[g.id,/^(game|match)\s/i.test(g.id)?g.id:label+g.id]),game.id);
  $('scoreCount').textContent=games.length+' '+(game.sport==='Tennis'?(games.length===1?'match':'matches'):(games.length===1?'game':'games'));
  $('scoreDownload').disabled=$('scoreData').disabled=!game.used;
}
$('scoreGame').onchange=()=>{config.gameId=$('scoreGame').value;draw()};
$('scoreDownload').onclick=()=>{
  const game=scoreGames.find(g=>g.id===config.gameId);
  if(game?.used)download('Box score '+game.id+'.csv',new Blob([csv(scoreRows([game]))],{type:'text/csv;charset=utf-8'}));
};
$('scoreData').onclick=()=>{
  const totals=scoreRows(scoreGames);
  if(totals.length){
    saveData(source.replace(/^local:/,'')+' totals',totals);
    $('prepare').onclick();
  }
};
$('openScores').onclick=()=>{setGoal('results');choose('boxScore')};
function settings(){
  const k=config.kind,cols=Object.keys(rows[0]),court=['Tennis','Basketball','Football','Soccer'].includes(sportOf(k))&&k!=='yards';
  $('scoreBar').hidden=k!=='boxScore';
  $('openScores').hidden=k==='boxScore';
  const tabs=$('reachTabs');
  tabs.replaceChildren();tabs.className=k==='reach'?'tabs':'';
  if(k==='reach'){
    for(const [key,label] of [['targets','Target chart'],['relative','Faster or slower?'],['median','Heat map']]){
      const button=document.createElement('button');
      button.textContent=label;
      button.setAttribute('aria-pressed',String(key==='median'?!['targets','relative'].includes(config.reachMetric):key===config.reachMetric));
      button.onclick=()=>{config.reachMetric=key;settings();draw()};
      tabs.append(button);
    }
  }
  const host=$('settings');host.replaceChildren();fieldBindings=[];
  function field(label,el,parent=host){
    const l=document.createElement('label');l.append(label,el);parent.append(l);return el;
  }
  function select(label,key,values=cols,empty=''){
    if(!values.includes(config[key]))config[key]=empty?'':values[0];
    const choices=empty?[[ '',empty ],...values]:values;
    if(values===cols||key==='agg'||key==='reduce'){
      fieldBindings.push(binding(roleName(k,key,label),key,config[key],choices,values===cols,v=>{
        config[key]=v;
        if(key==='agg')config.reduce=v==='mean'?'mean':'sum';
        if(key==='x'||key==='y')config[key+'label']='';
        if(key==='category'||key==='group')config.names=new Map();
        if(key==='made'){config.group='';config.names=new Map()}
        settings();draw();
      }));
    }else{
      const el=field(label,document.createElement('select'));
      for(const v of values)el.add(new Option(v,v));
      el.value=config[key];
      el.onchange=()=>{config[key]=el.value;draw()};
    }
  }
  const title=field('Chart title',document.createElement('input'));title.id='chartName';
  title.placeholder=titleFor(config);title.value=config.title;title.maxLength=62;title.oninput=()=>{config.title=title.value;draw()};
  if(active!=='story')caption('note','Caption',88);
  if(sliceModes[k]&&!mode){
    const animate=document.createElement('button');
    animate.className='accent';animate.textContent='▶ Animate slices';
    animate.onclick=()=>{
      const prior=config,filters=rules.slice();
      setGoal('story');selectMode(k);
      rules=filters;config.names=prior.names;config.note=prior.note;
      $('movieTitle').value=prior.title;
      $('sliceBy').value=prior.category;$('sliceCalc').value=prior.agg;
      if(prior.agg!=='count')$('sliceValue').value=prior.value;
      library();settings();draw();
      if(!$('playRows').disabled)$('playRows').onclick();
    };
    host.append(animate);
  }
  if(k==='boxScore'){scoreSettings(host,field);filtersUI();return}
  if(['bar','histogram','yards'].includes(k)){
    const b=document.createElement('input');b.type='checkbox';b.checked=config.showValues??true;config.showValues=b.checked;
    field('Show numbers',b);b.onchange=()=>{config.showValues=b.checked;draw()};
  }
  function measure(){select('Measure','agg',['count','sum','mean']);config.reduce=config.agg==='mean'?'mean':'sum';if(config.agg!=='count')select('Value','value')}
  if(k==='reach'){
    if(config.reachMetric==='targets'){
      const labels=field('Show times in open space',document.createElement('input'));
      labels.type='checkbox';labels.checked=config.targetLabels!==false;
      labels.onchange=()=>{config.targetLabels=labels.checked;draw()};
    }else{
    if(config.reachMetric!=='relative'){
    const mode=field('Map color',document.createElement('select'));
    for(const [key,name] of Object.entries(reachMeasures))if(!['targets','relative'].includes(key))mode.add(new Option(name,key));
    mode.value=config.reachMetric||'median';
    mode.onchange=()=>{config.reachMetric=mode.value;draw()};
    }
    const grid=field('Screen zones',document.createElement('select'));
    for(const n of [3,4,6])grid.add(new Option(n+' × '+(n===6?4:3),n));
    grid.value=config.grid||3;grid.onchange=()=>{config.grid=+grid.value;draw()};
    }
    const note=document.createElement('p');
    note.textContent=(config.reachMetric==='targets'?'Tap a target for its time and hand. Labels hide when crowded or above 100 targets. ':config.reachMetric==='relative'?'Each zone compares its median with the median of all visible timed hits. ':'')+'960 × 540 game screen. Times use successful green hits only. Gray cells have no value. A hand filter removes misses without a recorded hand.';
    host.append(note);
  }else if(k==='profile'){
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
    if(['line','area'].includes(k)){
      const b=document.createElement('input');b.type='checkbox';b.checked=config.average;
      field('Average by X',b);b.onchange=()=>{config.average=b.checked;draw()};
    }
    if(k==='bubble')select('Bubble size','value');
    if(k==='zones')select('Shot result','made');
    if(k==='basketball')select('Shot result','made',cols,'Use group colors');
    if(court){
      select('Coordinates','units',['normalized','percent','native']);
      const hint=document.createElement('p');
      hint.textContent='0–1 normalized · 0–100 percent · native '+({Tennis:'78 × 36 ft',Basketball:'50 × 50 ft half court',Football:'120 × 53⅓ yd',Soccer:'105 × 68 m'})[sportOf(k)]+'. Origin at top left.';
      host.append(hint);
      const b=document.createElement('button');b.textContent=config.flip?'Y origin ↑ Bottom':'Y origin ↓ Top';
      b.onclick=()=>{config.flip=!config.flip;settings();draw()};host.append(b);
    }
    if(!(k==='basketball'&&config.made)&&!k.endsWith('Heat')&&!['reach','heat','zones','area','line'].includes(k))select('Color by','group',cols,'Single color');
  }else{
    if(k!=='histogram')select('Category','category');
    if(['bar','donut','treemap'].includes(k))select('Measure','agg',['count','sum','mean']);
    if(config.agg!=='count'||['box','histogram','yards'].includes(k))select(k==='yards'?'Yards':'Value','value');
  }
  if(['bar','horizontal','yards'].includes(k)){
    const order=field('Order bars',document.createElement('select'));
    for(const [v,name] of [['desc','Highest first'],['asc','Lowest first'],['label','Name or number'],['source','Table order']])order.add(new Option(name,v));
    order.value=config.order||(k==='horizontal'?'source':'desc');
    order.onchange=()=>{config.order=order.value;draw()};
    const limit=field('Show up to',document.createElement('select'));
    for(const n of [3,5,8,10,12,...(k==='horizontal'?[]:[16])])limit.add(new Option(n+' bars',String(n)));
    limit.value=String(Math.min(config.barLimit||16,k==='horizontal'?12:16));
    limit.onchange=()=>{config.barLimit=+limit.value;draw()};
  }
  function styleSize(key,label,min,max,base){
    const input=field(label,document.createElement('input'));
    input.type='range';input.min=min;input.max=max;input.value=config[key]??base;
    input.oninput=()=>{config[key]=+input.value;draw()};
  }
  if(['line','area','multiLine','combo','trend'].includes(k))styleSize('lineWidth','Line thickness',1,9,3);
  if(['basketball','football','tennis','serve','soccer','scatter','trend','bubble','line','area'].includes(k))styleSize('dotScale','Marker size',50,200,100);
  if(['zones','heat','histogram'].includes(k)||k.endsWith('Heat')){
    const b=field('Bins across · '+config.bins,document.createElement('input'));b.type='range';b.min=3;b.max=50;b.value=config.bins;
    b.oninput=()=>{config.bins=+b.value;b.parentElement.firstChild.nodeValue='Bins across · '+b.value;draw()};
  }
  if(!(k==='basketball'&&config.made)&&!k.endsWith('Heat')&&!['heat','zones','correlation','profile','reach'].includes(k)){
    const swatches=document.createElement('div');swatches.className='swatches';
    const group=document.createElement('div');group.className='colors';group.append('Colors',swatches);host.append(group);
    for(const [name,colors] of Object.entries(palettes)){
      const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);
      b.setAttribute('aria-pressed',String(name===config.palette));
      b.innerHTML=colors.slice(0,4).map(c=>'<i style="background:'+c+'"></i>').join('');
      b.onclick=()=>{config.palette=name;settings();draw()};swatches.append(b);
    }
  }
  function caption(key,name,max){
    const el=field(name,document.createElement('input'));
    el.value=config[key]||'';el.maxLength=max;el.oninput=()=>{config[key]=el.value;draw()};
  }
  if(['line','area','scatter','trend','heat','bubble','bar','histogram','box','multiLine','groupBar','stackBar','combo','stackArea','stream','diverging','waterfall'].includes(k)){
    caption('xlabel','X label',36);caption('ylabel','Y label',36);
  }
  filtersUI();
}
const ops={is:'is',not:'is not',contains:'contains',min:'at least',max:'at most',blank:'is blank'};
function filtersUI(){
  const wrap=$('filters'),cols=Object.keys(rows[0]);
  wrap.replaceChildren();
  rules.forEach((r,i)=>{
    const row=document.createElement('div');row.className='rule';
    const add=(tag,name)=>{const el=document.createElement(tag);el.setAttribute('aria-label',name+' '+(i+1));row.append(el);return el};
    const field=add('select','Filter column');
    cols.forEach(c=>field.add(new Option(c,c)));field.value=r.key;
    field.onchange=()=>{r.serve=false;r.key=field.value;r.value='';filtersUI();draw()};
    const op=add('select','Condition');
    for(const [key,label] of Object.entries(ops))op.add(new Option(label,key));
    op.value=r.op;op.onchange=()=>{r.serve=false;r.op=op.value;r.value='';filtersUI();draw()};
    if(r.op!=='blank'){
      const vals=[...new Set(rows.map(x=>String(x[r.key]??'').trim()).filter(Boolean))];
      const menu=['is','not'].includes(r.op)&&vals.length<=150;
      const v=add(menu?'select':'input','Filter value');
      if(menu){v.add(new Option('Choose value',''));for(const a of vals)v.add(new Option(a,a))}
      else{
        v.placeholder='Enter value';const list=add('datalist','Values');list.id='vals'+i;v.setAttribute('list',list.id);
        vals.slice(0,250).forEach(a=>list.append(new Option(a,a)));
      }
      v.value=r.value;v.oninput=()=>{r.serve=false;r.value=v.value;draw()};v.onchange=v.oninput;
    }
    const remove=add('button','Remove filter');remove.textContent='×';remove.onclick=()=>{rules.splice(i,1);filtersUI();draw()};
    wrap.append(row);
  });
  $('clear').hidden=!rules.length;
}
$('addFilter').onclick=()=>{
  const cols=Object.keys(rows[0]),key=[plan.group,plan.time,config.made,...cols].find(c=>c&&!rules.some(r=>r.key===c))||cols[0];
  rules.push({key,op:'is',value:''});filtersUI();
};
$('clear').onclick=()=>{rules=[];filtersUI();draw()};
function filterText(){
  return rules.filter(r=>r.value.trim()||r.op==='blank').map(r=>r.key+' '+ops[r.op]+' '+r.value).join(' · ');
}
function titleFor(c){
  if(c.title?.trim())return c.title.trim();
  if(c.kind==='boxScore')return 'Box score'+(c.gameId?' · '+c.gameId:'');
  if(c.kind==='reach')return 'REACH! · '+reachMeasures[c.reachMetric||'median'];
  if(c.kind==='bar')return c.agg==='count'?'Attempts by '+c.category:(c.agg==='mean'?'Average ':'Total ')+c.value+' by '+c.category;
  if(['line','area'].includes(c.kind))return (c.average?'Average ':'')+c.y+' by '+c.x;
  if(c.kind==='cards')return c.value+' summary';
  if(c.kind==='number')return ['columns','rows'].includes(c.metric)?metrics[c.metric]:(metrics[c.metric]||'Mean')+' · '+c.value;
  if(c.kind==='box')return c.value+' by '+c.category;
  return kinds[c.kind];
}
function labelEditor(spec){
  const panel=$(mode?'movieLabels':'chartLabels');
  panel.hidden=!spec;
  if(!spec)return;
  const {names,legend,inline,points}=spec;
  const signature=JSON.stringify([mode,config.kind,spec,config.group,config.category,config.reachMetric]);
  if(panel.dataset.signature===signature&&panel.aliases===config.names)return;
  panel.dataset.signature=signature;
  panel.aliases=config.names;
  panel.replaceChildren();
  const summary=document.createElement('summary');
  summary.textContent=mode?'Edit labels':'Labels & legend';
  panel.append(summary);
  const repaint=()=>mode?movieFrame(position):paintFrame();
  function field(name,input){
    const row=document.createElement('label');
    row.append(name,input);panel.append(row);
  }
  function toggle(name,key,initial){
    const box=document.createElement('input');
    box.type='checkbox';box.checked=config[key]??initial;
    box.onchange=()=>{config[key]=box.checked;repaint()};
    field(name,box);
  }
  if(legend!=null)toggle('Show legend','legend',legend);
  if(inline)toggle('Label on chart','direct',config.kind==='treemap');
  if(points){
    const select=document.createElement('select');
    select.add(new Option('Series or result',''));
    for(const name of Object.keys(rows[0]))select.add(new Option(name,name));
    select.value=config.labelField||'';
    select.onchange=()=>{
      config.labelField=select.value;config.direct=true;
      panel.dataset.signature='';repaint();
    };
    field('Label points with',select);
  }
  const help=document.createElement('p');
  help.textContent='Rename for display only. Clear to reset.'+(inline?' Crowded labels may be skipped.':'');
  panel.append(help);
  const list=document.createElement('div');list.className='aliasList';panel.append(list);
  for(const name of names){
    const row=document.createElement('label'),input=document.createElement('input');
    input.placeholder=name;input.value=config.names.get(name)||'';input.maxLength=32;
    input.oninput=()=>{
      const value=input.value.trim();
      if(value)config.names.set(name,value);else config.names.delete(name);
      repaint();
    };
    row.append(name,input);list.append(row);
  }
}
function renderView(frame){
  const c={...config,storyColors:active==='story'?storyColors:null,title:titleFor(config),filterNote:[summary,filterText()].filter(Boolean).join(' · ')};
  if(active==='story'&&$('scope').value==='total'&&steps.length){
    c.latest=new Set(steps[+$('position').value-1].rows);
  }
  let data=frame;
  if(c.average&&['line','area'].includes(c.kind)){
    if(c.x===c.y)throw Error('Choose different time and measurement columns.');
    const agg=bySession(frame,c.x,c.y);data=agg.data;c.tickLabels=agg.labels;c.originalCount=frame.length;
  }
  if(active==='story'&&c.kind==='reach'&&data.length&&!data.some(r=>['hit_green','miss_green'].includes(r.outcome))){
    throw Error('No green targets in this step. The target map shows green hits and misses only.');
  }
  if(c.kind==='boxScore'){
    c.onScores=syncGames;c.title=config.title;
    if(!data.length){scoreGames=[];$('scoreGame').replaceChildren();$('scoreCount').textContent='No games'}
  }
  let spec;
  const output=renderSVG(data,{...c,onLabels:value=>{spec=value}});
  labelEditor(spec);
  return output;
}
const hint='Tap a part of the chart to see its numbers.';
function draw(){
  if($('chartName'))$('chartName').placeholder=titleFor(config);
  error();pinned=false;$('markActions').hidden=true;svg='';$('inspect').textContent=hint;
  filtered=rules.length?rows.filter(r=>matches(r,rules)):rows;
  $('size').textContent=filtered.length.toLocaleString()+' of '+rows.length.toLocaleString()+' rows';
  $('caption').textContent='Data preview · first '+Math.min(filtered.length,25)+' matching rows';
  const cols=Object.keys(rows[0]);
  $('table').innerHTML='<table><thead><tr>'+cols.map(c=>'<th>'+E(c)+'</th>').join('')+'</tr></thead><tbody>'+filtered.slice(0,25).map(r=>'<tr>'+cols.map(c=>'<td>'+E(r[c])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  pauseRows();
  const story=active==='story';
  $('player').hidden=!story;
  $('keep').textContent=story?'＋ Save scene':'＋ Add to my charts';
  $('sceneCaption').value=config.note;
  const key=JSON.stringify([source,rules,filtered.length]);
  if(story)storyColors=[...new Set(filtered.map(r=>String(r[config.group]??'')))];
  if(story&&frameKey!==key){
    const keys=axes(filtered);
    const prior=frameKey&&$('orderBy').value;
    const selected=prior!=null&&(!prior||keys.includes(prior))?prior:keys[0]||'';
    options('orderBy',[...keys.map(k=>[k,k.replaceAll('_',' ')]),['','File order']],selected);
    if(!frameKey||selected!==prior)$('scope').value=defaultScope(selected);
    setupSteps();
  }
  frameKey=key;
  prepareMovie();paintFrame();
  $('output').hidden=true;$('output').removeAttribute('srcdoc');
}
let graph,storyColors,timer=null,frameKey=null,steps=[],choices=[],values=[],measure,summary='';
function options(id,pairs,value){
  const el=$(id);el.replaceChildren();
  for(const [key,label] of pairs)el.add(new Option(label,key));
  el.value=value;
}
function defaultScope(key){
  return !key||/^(event|elapsed_?ms|frame)$/i.test(key)?'total':'step';
}
function setupSteps(){
  const key=$('orderBy').value;
  steps=mode==='growing'||sports3D[mode]||sliceModes[mode]?[]:mode==='skyline'?Array.from({length:7},(_,i)=>({name:i===0?'Build':i===6?'Finish':'Stage '+i,rows:[]})):timeline(filtered,key);
  const prior=measure?.label;
  choices=measures(filtered,plan.numbers,key);
  const index=frameKey?Math.max(0,choices.findIndex(c=>c.label===prior)):0;
  options('watch',choices.map((c,i)=>[String(i),c.label]),String(index));
  $('position').max=Math.max(1,steps.length);
  $('position').value=mode==='skyline'?steps.length:1;
  $('restartMovie').disabled=$('position').disabled=$('playRows').disabled=steps.length<2;
  $('firstStep').textContent=steps[0]?.name||'';
  $('lastStep').textContent=steps.length>1?steps.at(-1).name:'';
  $('orderHint').textContent=key?'Grouped by '+key.replaceAll('_',' ')+' · Equal time per step':
    'File order only · One row per step · No time scale';
  recalculate();
}
function recalculate(){
  measure=choices[+$('watch').value];
  if(active==='story'&&config.kind==='cards'&&measure.field&&config.value!==measure.field){
    config.value=measure.field;settings();
    $('chartName').placeholder=titleFor(config);
  }
  values=series(steps,measure,$('scope').value==='total');
  graph=trace(values,measure.unit);
  $('future').innerHTML=$('history').innerHTML=graph.svg;
  $('trace').hidden=!graph.svg;
}
let mode='',movie=null,animation=null,position=0;
function selectMode(next,reset=false){
  pauseRows();
  const keepSlices=sliceModes[mode]&&sliceModes[next]&&!reset;
  if(mode!==next&&!keepSlices)config.names=new Map();
  const wasGrowing=mode==='growing';
  const priorFlight=sports3D[mode];
  mode=next;
  const flight=sports3D[mode];
  $('workspace').dataset.slices=String(!!sliceModes[mode]);
  if(sliceModes[mode]&&!keepSlices){
    $('sliceView').value='3d';$('sliceYaw').value=-22;$('sliceTilt').value=38;
    const cols=Object.keys(rows[0]);
    const category=cols.find(k=>/^(play_type|stroke|action|result|outcome)$/i.test(k))||plan.group||cols[0];
    options('sliceBy',cols.map(k=>[k,k]),category);
    options('sliceValue',cols.map(k=>[k,k]),plan.measure);
    $('sliceCalc').value='count';
  }
  $('workspace').dataset.flight=String(!!flight);
  if(flight||priorFlight||wasGrowing){
    options('pace',flight?[['3000','0.5×'],['1500','1×'],['750','2×'],['375','4×']]:[['3000','3 s / step'],['1500','1.5 s / step'],['500','0.5 s / step'],['150','0.15 s / step']],'1500');
    $('yaw').value=flight?.angle??32;$('tilt').value=30;$('spin').checked=true;
  }
  position=0;
  frameKey=reset?null:'switch';
  $('mapExample').hidden=true;
  $('workspace').dataset.motion=mode;
  $('workspace').dataset.story=String(active==='story');
  if(active!=='story')return;
  if(!mode){
    $('watchLabel').hidden=false;
    $('orderHint').textContent=$('orderBy').value?'Grouped by '+$('orderBy').value+' · Equal time per step':'File order only · One row per step · No time scale';
    $('inspect').textContent=hint;
  }
  if(reset||priorFlight&&!flight){
    const cols=Object.keys(rows[0]);
    const group=cols.find(c=>/^(player|athlete|team|participant|name|hand)$/i.test(c))||(!plan.numbers.includes(plan.group)&&plan.group!==plan.time?plan.group:'');
    options('racer',[['','Everyone'],...cols.map(c=>[c,c])],group);
    const result=cols.find(c=>/^(result|made|outcome|success|hit|shotmadeflag)$/i.test(c))||'';
    options('verdict',[['','Unclassified'],...cols.map(c=>[c,c])],result);
    const pairs=plan.numbers.map(c=>[c,c]);
    const height=plan.numbers.find(k=>/^(assists|score|speed|yards|reaction_ms|jump_height_cm|points)$/i.test(k))||plan.measure||plan.numbers[0];
    options('heightKey',pairs,height);
    options('mx',pairs,plan.x||plan.numbers[0]||'');
    options('my',pairs,plan.y||plan.numbers[1]||'');
    const screen=plan.lists.location.includes('reach');
    $('surface').value=screen?'Screen':['Tennis','Basketball','Soccer','Football'].includes(plan.sport)?plan.sport:'Grid';
    $('coords').value=screen?'native':config.units;
    $('movieTitle').value='';
    $('aggregate').value=source==='Playmakers'?'sum':'mean';$('rank').value='high';
  }
  if(flight){
    const mapping=flightFields(rows,mode,source===flight.sport);
    const cols=Object.keys(rows[0]).map(k=>[k,k]);
    for(const [id,key] of [['mx','x'],['my','y'],['endX','x2'],['endY','y2']]){
      options(id,[['','Choose a field'],...cols],mapping[key]);
    }
    options('verdict',[['','Unclassified'],...cols],mapping.outcome);
    options('rallyKey',[['','One continuous rally'],...cols],mapping.rally);
    $('coords').value=mapping.units;
  }
  if(mode==='growing'){
    const cols=Object.keys(rows[0]),pairs=cols.map(c=>[c,c]);
    const time=cols.find(c=>/^(season|year)$/i.test(c))||axes(rows)[0]||plan.time||'';
    const value=cols.find(c=>/^(3pa|fg3a)/i.test(c))||[plan.measure,...plan.numbers].find(c=>c&&c!==time);
    options('growTime',[['','File order'],...pairs],time);
    options('growValue',pairs,value);
    options('growEvent',[['','None'],...pairs],cols.find(c=>/^(milestone|annotation|note|event_label)$/i.test(c))||'');
    $('growCalc').value='mean';$('growThreshold').value='0.5';$('growSharp').value='1.5';
    options('pace',[['1500','1.5 s / step'],['700','0.7 s / step'],['320','0.32 s / step'],['150','0.15 s / step']],'320');
  }
  const missing=plan.numbers.length<2;
  $('templates').innerHTML=Object.entries({...templates,classic:'Chart playback'}).map(([id,name])=>{
    const disabled=id==='skyline'?!plan.numbers.length:missing&&['shots','heat'].includes(id);
    const art={growing:'line',pie:'pie',donut:'donut',bars:'horizontal',lines:'multiLine',shots:'basketball',arcs:'basketball',throws:'football',rallies:'tennis',heat:'heat',skyline:'skyline',classic:'story'}[id];
    return '<button data-template="'+id+'" aria-pressed="'+((mode||'classic')===id)+'" '+(disabled?'disabled title="Needs numeric data"':'')+'>'+icon(art)+'<span>'+name+'</span></button>';
  }).join('');
}
$('templates').onclick=e=>{
  const item=e.target.closest('button');if(!item||item.disabled)return;
  const next=item.dataset.template==='classic'?'':item.dataset.template;
  const resume=animation!==null||timer!==null;
  const example=sports3D[next]?.sport;
  if(example&&!source.startsWith('local:')&&source!==example){
    $('source').value=example;load(example);setGoal('story');
  }
  selectMode(next);
  library();settings();draw();
  if(resume&&!$('playRows').disabled)$('playRows').onclick();
};
$('nbaExample').onclick=()=>{$('source').value=nbaName;load(nbaName)};
$('mapExample').onclick=()=>{
  const next=mode;
  const example=sports3D[next]?.sport||'Basketball';
  $('source').value=example;load(example);setGoal('story');
  selectMode(next);library();settings();draw();
};
function prepareMovie(){
  movie=null;
  if(mode)labelEditor(null);
  if(active==='story'){
    const total=mode&&$('aggregate').value==='sum';
    options('watch',choices.map((c,i)=>[String(i),total&&!c.unit?c.label.replace(/^Mean /,'Total '):c.label]),$('watch').value);
  }
  updateBuilder();
  if(!mode)return;
  const flight=sports3D[mode],spatial=!!flight||['heat','shots'].includes(mode),sky=mode==='skyline';
  $('surfaceLabel').hidden=!!flight;
  $('passEnd').hidden=mode!=='throws';$('rallyLabel').hidden=mode!=='rallies';
  $('flightHelp').hidden=!flight;
  $('mapExample').textContent='Try '+(flight?.sport||'Basketball')+' sample';
  $('heightLabel').hidden=!sky;$('spinLabel').hidden=!sky&&!flight;
  $('mapExample').hidden=true;
  $('badge').textContent=templates[mode];
  $('mapSettings').hidden=!spatial;
  $('verdictLabel').hidden=!['shots','arcs','throws'].includes(mode);
  $('cameraSettings').hidden=mode!=='heat'&&!sky&&!flight;
  const slices=!!sliceModes[mode];
  $('sliceSettings').hidden=!slices;
  syncSliceView();
  $('sliceField').hidden=$('sliceCalc').value==='count';
  const growing=mode==='growing';
  $('growSettings').hidden=!growing;
  $('nbaExample').hidden=source===nbaName;
  $('raceSettings').hidden=spatial||sky||slices||growing;
  $('rankLabel').hidden=mode!=='bars';
  $('aggregate').disabled=!!(measure.count||measure.unit);
  $('aggregateLabel').hidden=$('aggregate').disabled;
  $('watchLabel').hidden=spatial;
  $('orderHint').textContent=($('orderBy').value?'Equal steps by '+$('orderBy').value:'File order · No time scale')+
    ({bars:' · Bars move between measured ranks.',lines:' · Lines follow each group over time.',heat:' · Taller columns mean more events.',shots:' · Gold marks the latest attempt.'})[mode];
  if(sky)$('orderHint').textContent='Each tower is one row. Heights rise in file order. Drag to spin.';
  const x=$('mx').value,y=$('my').value;
  if(flight){
    const hint={arcs:'One row per shot. Green means made, red means missed.',throws:'One start and end pair per pass. Green means complete, red means incomplete.',rallies:'Ordered hits. Rally ID separates points. Colors alternate by hit.'}[mode];
    $('flightHelp').textContent=hint+' X across, Y down. Native size '+Number(flight.w.toFixed(2))+' × '+flight.h+' '+flight.unit+'.';
    $('orderHint').textContent='File order · Estimated paths and timing';
    steps=[];
  }
  if(slices){
    steps=[];
    $('orderHint').textContent='One slice per step. Change the speed below the chart.';
  }
  if(growing){
    steps=[];
    $('orderHint').textContent='The axes expand as new values arrive. Colors compare consecutive observations.';
  }
  try{
    if(growing){
      const sequence=buildGrowing(filtered,{time:$('growTime').value,value:$('growValue').value,event:$('growEvent').value,
        sum:$('growCalc').value==='sum',nba:source===nbaName&&$('growValue').value==='3PA',
        threshold:$('growThreshold').value,sharp:$('growSharp').value});
      movie=sequence.render;steps=sequence.steps;
    }else if(slices){
      const calc=$('sliceCalc').value;
      const sequence=buildSlices(filtered,{kind:mode,category:$('sliceBy').value,
        value:calc==='count'?'':$('sliceValue').value,mean:calc==='mean',names:config.names});
      movie=sequence.render;steps=sequence.steps;
      labelEditor({names:steps.map(s=>s.name)});
      if(sequence.note)$('orderHint').textContent+=' · '+sequence.note;
    }else if(flight){
      const sequence=buildFlights(filtered,mode,{x,y,x2:$('endX').value,y2:$('endY').value,rally:$('rallyKey').value,outcome:$('verdict').value,units:$('coords').value},rows);
      movie=sequence.render;steps=sequence.steps;
      if(sequence.note)$('orderHint').textContent+=' · '+sequence.note;
    }else{
      if(spatial&&(!x||!y||x===y))throw Error('Choose two different numeric coordinates.');
      if(spatial&&source==='Playmakers'&&x==='year'&&y==='assists')throw Error('Playmakers has assists by year but no court locations. Choose a table with X and Y positions.');
      movie=sky?skyline(filtered,$('heightKey').value):buildMovie(steps,{names:config.names,onNames:names=>labelEditor({names}),kind:mode,total:$('scope').value==='total',measure,group:$('racer').value,
        sum:!$('aggregate').disabled&&$('aggregate').value==='sum',low:$('rank').value==='low',
        order:$('orderBy').value?'By '+$('orderBy').value+' · Equal steps':'',
        x,y,result:$('verdict').value,sport:$('surface').value,units:$('coords').value});
    }
  }catch(e){$('mapExample').hidden=!spatial;$('plot').innerHTML='<p class="empty">'+E(e.message)+'</p>'}
  if(flight||slices||growing){
    $('position').max=Math.max(1,steps.length);$('position').value=1;
    $('position').disabled=!movie;
    $('firstStep').textContent=steps[0]?.name||'';
    $('lastStep').textContent=steps.at(-1)?.name||'';
  }
  $('recordStatus').textContent='';
  $('playRows').disabled=!movie||steps.length<2;
  $('record').disabled=$('playRows').disabled;
  $('restartMovie').disabled=$('playRows').disabled;
}
function raisedSlices(){
  return !!sliceModes[mode]&&$('sliceView').value==='3d';
}
function syncSliceView(){
  $('sliceCamera').hidden=!raisedSlices();
  $('workspace').dataset.raised=String(raisedSlices());
}
$('sliceView').onchange=()=>{pauseRows();syncSliceView();movieFrame(position)};
function movieOptions(){
  return {flat:!raisedSlices(),sliceYaw:+$('sliceYaw').value,sliceTilt:+$('sliceTilt').value,spin:$('spin').checked,yaw:+$('yaw').value,tilt:+$('tilt').value,title:$('movieTitle').value.trim(),caption:config.note,filter:filterText()};
}
function movieFrame(p){
  position=p;
  const i=Math.max(0,sliceModes[mode]?sliceIndex(p):Math.floor(p));
  $('position').value=i+1;
  if(animation===null)$('playRows').textContent=i===steps.length-1&&steps.length>1&&movie?'↻ Replay':'▶ Play';
  $('rowCount').textContent=sports3D[mode]?steps[i]?.name||'':steps.length?(i+1)+' of '+steps.length:'0 of 0';
  const stepName=j=>(sliceModes[mode]&&config.names.get(steps[j]?.name))||steps[j]?.name||'';
  if(sliceModes[mode]){
    $('firstStep').textContent=stepName(0);
    $('lastStep').textContent=steps.length>1?stepName(steps.length-1):'';
  }
  $('position').setAttribute('aria-valuetext',stepName(i));
  $('previous').disabled=i<=0;
  $('next').disabled=i>=steps.length-1;
  svg=movie?movie(p,movieOptions()):'';
  if(svg)$('plot').innerHTML=svg;
  $('keep').disabled=$('svg').disabled=$('png').disabled=!svg;
  if(mode==='growing'){
    $('inspect').textContent=!movie?'':steps.length===1?'Only one time step. Check your filters or time column.':'Tap the chart to replay from the beginning.';
    return;
  }
  $('inspect').textContent=raisedSlices()&&movie?'Drag to rotate. Tap a slice or label to pause there.':sliceModes[mode]?(steps.length===1?'One positive category. Choose a different grouping to play more slices.':movie?'Tap a slice or label to pause there.':''):sports3D[mode]?'Drag to rotate. Dashed lines show the projected path. Faded lines show recent plays.':mode==='skyline'?'Drag to rotate. Hover over a tower to see its row and value.':mode==='heat'?'Hover over a column for its count.':steps.length===1?'One step available. Choose another time field or File order.':'';
}
$('plot').addEventListener('click',e=>{
  if(!sliceModes[mode]||!movie||recording)return;
  if(rotatedSlice){rotatedSlice=false;return}
  const item=e.target.closest('[data-slice]');
  if(item){pauseRows();movieFrame(Number(item.dataset.slice))}
});
$('sliceBy').onchange=()=>{config.names=new Map();pauseRows();prepareMovie();paintFrame()};
for(const id of ['growTime','growValue','growEvent','growCalc','growThreshold','growSharp','sliceValue','sliceCalc','heightKey','mx','my','endX','endY','rallyKey','verdict','surface','coords','aggregate','rank','racer']){
  $(id).onchange=()=>{pauseRows();prepareMovie();paintFrame()};
}
let drag=null,rotatedSlice=false;
$('plot').onpointerdown=e=>{
  rotatedSlice=false;
  if(raisedSlices()&&movie&&!recording){
    drag={x:e.clientX,angle:+$('sliceYaw').value,id:e.pointerId,slice:true};
    return;
  }
  if((mode!=='skyline'&&!sports3D[mode])||!movie||recording)return;
  const angle=+$('yaw').value+($('spin').checked?(sports3D[mode]?spinOffset(position,sports3D[mode]):position*.20*180/Math.PI):0);
  drag={x:e.clientX,angle,id:e.pointerId};
  $('spin').checked=false;
  $('plot').setPointerCapture(e.pointerId);
  rotate(e);
};
function rotate(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.slice){
    if(!raisedSlices()||!movie||recording)return;
    if(!rotatedSlice){
      if(Math.abs(e.clientX-drag.x)<5)return;
      rotatedSlice=true;pauseRows();$('plot').setPointerCapture(e.pointerId);
    }
    $('sliceYaw').value=Math.round(((drag.angle-(e.clientX-drag.x)*.55+180)%360+360)%360-180);
    movieFrame(position);
    return;
  }
  $('yaw').value=((drag.angle+(e.clientX-drag.x)*.45+180)%360+360)%360-180;
  movieFrame(position);
}
$('plot').onpointermove=rotate;
$('plot').onpointerup=$('plot').onpointercancel=$('plot').onlostpointercapture=()=>{drag=null};
for(const id of ['yaw','tilt','movieTitle','spin','sliceYaw','sliceTilt'])$(id).oninput=()=>{pauseRows();movieFrame(position)};
function stepDuration(){
  return (+$('pace').value||1500)*(sports3D[mode]?sports3D[mode].gap/1500:1);
}
function playMovie(){
  if(animation!==null){pauseRows();return}
  if(!movie||steps.length<2)return;
  const intro=mode==='shots'&&steps[0].rows.length>1?-1:0;
  const start=position===0||position>=steps.length-1?intro:position;
  const time=performance.now(),duration=stepDuration();
  const run=++generation;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('playRows').textContent='Ⅱ Pause';
  let last=-100;
  function animate(now){
    if(run!==generation)return;
    const p=Math.min(steps.length-1,start+Math.max(0,now-time)/duration);
    if(now-last>=32||p===steps.length-1){
      const base=Math.floor(p),u=Math.min(1,(p-base)/.78);
      try{movieFrame(reduce?Math.max(0,base):(mode==='growing'||mode==='skyline'||sports3D[mode]||sliceModes[mode])?p:Math.min(steps.length-1,base+u))}
      catch(e){pauseRows();error(e.message);return}
      last=now;
    }
    if(p>=steps.length-1)return pauseRows();
    animation=requestAnimationFrame(animate);
  }
  animation=requestAnimationFrame(animate);
}
$('pace').onchange=()=>{if(animation!==null){pauseRows();playMovie()}};
let recording=false,stopRecording=false;
$('record').onclick=async()=>{
  if(recording){stopRecording=true;return}
  if(!mode||!movie)return;
  pauseRows();
  const status=$('recordStatus'),button=$('record');
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){
    status.textContent='Video recording is unavailable here. Save a scene as PNG or SVG.';return;
  }
  const render=movie,opts=movieOptions(),last=steps.length-1,pace=stepDuration();
  const intro=mode==='shots'&&steps[0].rows.length>1?1:0;
  const canvas=document.createElement('canvas');canvas.width=1260;canvas.height=900;
  const ctx=canvas.getContext('2d'),chunks=[];
  let stream,rec;
  const controls=[...document.querySelectorAll('button:not(#record),input,select,textarea')].filter(el=>!el.disabled);
  try{
    recording=true;stopRecording=false;
    controls.forEach(el=>el.disabled=true);button.textContent='Cancel recording';
    status.textContent='Preparing video… Keep this tab open.';
    const image=new Image();
    const drawVideo=async p=>{
      const url=URL.createObjectURL(new Blob([render(p,opts).replace('<svg ','<svg width="1260" height="900" ')],{type:'image/svg+xml'}));
      try{image.src=url;await image.decode();ctx.drawImage(image,0,0,1260,900)}
      finally{URL.revokeObjectURL(url)}
    };
    await drawVideo(-intro);
    stream=canvas.captureStream(30);
    const mimeType=['video/webm;codecs=vp8','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    rec=new MediaRecorder(stream,mimeType?{mimeType}:{});
    const done=new Promise(resolve=>{rec.onstop=resolve});
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.start(1000);
    const start=performance.now();
    while(!stopRecording){
      const elapsed=performance.now()-start;
      const p=Math.max(-intro,Math.min(last,(elapsed-500)/pace-intro)),base=Math.floor(p);
      await drawVideo((mode==='growing'||mode==='skyline'||sports3D[mode]||sliceModes[mode])?p:base+Math.min(1,(p-base)/.78));
      status.textContent='Recording '+Math.round(100*(p+intro)/(last+intro))+'% · Keep this tab open';
      if(elapsed>(last+intro)*pace+1300)break;
      await new Promise(resolve=>setTimeout(resolve,28));
    }
    rec.stop();await done;
    if(stopRecording){status.textContent='Recording canceled.';return}
    if(!chunks.length)throw Error('Empty recording');
    download('DataVis-'+mode+(rec.mimeType.includes('mp4')?'.mp4':'.webm'),new Blob(chunks,{type:rec.mimeType}));
    status.textContent='Video ready.';
  }catch{status.textContent='Could not record video in this browser. Try PNG or SVG.'}
  finally{
    if(rec?.state==='recording')rec.stop();
    stream?.getTracks().forEach(track=>track.stop());
    recording=false;controls.forEach(el=>el.disabled=false);button.textContent='Save video';
  }
};
let generation=0;
function pauseRows(){
  generation++;
  if(animation!==null){cancelAnimationFrame(animation);animation=null}
  clearTimeout(timer);timer=null;$('playRows').textContent=mode&&steps.length>1&&position>=steps.length-1?'↻ Replay':'▶ Play';
}
function paintFrame(){
  trackEdit();
  if(mode)return movieFrame(Math.max(0,+$('position').value-1));
  let frame=filtered;
  summary='';
  if(active==='story'){
    const i=+$('position').value-1,step=steps[i],total=$('scope').value==='total';
    $('previous').disabled=i<=0;
    $('next').disabled=i>=steps.length-1;
    $('rowCount').textContent=(step?i+1:0)+' of '+steps.length;
    $('moment').textContent=step?.name||'No matching rows';
    $('position').setAttribute('aria-valuetext',$('moment').textContent);
    const {value,change}=describe(values,i,measure.unit);
    const miss=measure.unit===' ms'&&step?.rows.length===1&&!total&&step.rows[0].outcome==='miss_green';
    $('reading').textContent=miss?'Miss':value;
    $('difference').textContent=step?change+(i?' vs '+steps[i-1].name:''):'';
    const progress=2+96*i/Math.max(1,steps.length-1);
    $('history').style.clipPath='inset(0 '+(100-progress)+'% 0 0)';
    $('cursor').style.left=progress+'%';
    $('focusDot').hidden=values[i]==null;
    if(values[i]!=null)$('focusDot').style.top=(100*graph.y(values[i])/70)+'%';
    if(step){
      frame=total?steps.slice(0,i+1).flatMap(g=>g.rows):step.rows;
      const context=(total?'Through ':'Only ')+step.name+' · '+frame.length+' rows';
      summary=context+' · '+measure.label+' '+$('reading').textContent+(i?' · '+change+' vs prior':'');
      const event=step.rows.length===1?step.rows[0]:null;
      const outcome=event?.outcome;
      const detail=outcome==='hit_green'?'Hit'+(+event.reaction_ms>0?' · '+event.reaction_ms+' ms':''):
        outcome==='miss_green'?'Miss':outcome==='hit_red'?'Red target':'';
      $('scopeText').textContent=(detail?detail+' · ':'')+(total?'All steps so far':'This step')+' · '+frame.length+(frame.length===1?' row':' rows');
    }else $('scopeText').textContent='';
  }
  pinned=false;$('markActions').hidden=true;svg='';$('inspect').textContent=hint;
  try{svg=renderView(frame);$('plot').innerHTML=svg}
  catch(e){if(config.kind==='boxScore')$('scoreDownload').disabled=$('scoreData').disabled=true;labelEditor(null);$('plot').innerHTML='<p class="empty">'+E(e.message)+'</p>'}
  $('keep').disabled=$('svg').disabled=$('png').disabled=!svg;
}
$('orderBy').onchange=()=>{
  pauseRows();$('scope').value=defaultScope($('orderBy').value);setupSteps();prepareMovie();paintFrame();
};
$('watch').onchange=$('scope').onchange=()=>{pauseRows();recalculate();prepareMovie();paintFrame()};
$('position').oninput=()=>{pauseRows();paintFrame()};
$('previous').onclick=()=>{pauseRows();$('position').value=Math.max(1,+$('position').value-1);paintFrame()};
$('next').onclick=()=>{pauseRows();$('position').value=Math.min(steps.length,+$('position').value+1);paintFrame()};
$('sceneCaption').oninput=()=>{pauseRows();config.note=$('sceneCaption').value;mode?movieFrame(position):paintFrame()};
$('restartMovie').onclick=()=>{
  pauseRows();$('position').value=1;paintFrame();
  if(!$('playRows').disabled)$('playRows').onclick();
};
$('playRows').onclick=()=>{
  if(mode)return playMovie();
  if(timer!==null)return pauseRows();
  const slider=$('position'),total=steps.length;
  if(total<2)return;
  if(+slider.value>=total)slider.value=1;
  $('playRows').textContent='Ⅱ Pause';
  function tick(){
    paintFrame();
    if(+slider.value>=total)return pauseRows();
    timer=setTimeout(()=>{
      slider.value=+slider.value+1;
      tick();
    },+$('pace').value);
  }
  tick();
};
for(const event of ['pointerover','focusin','click'])$('plot').addEventListener(event,e=>{
  if(mode==='growing'){
    if(event==='click'&&movie&&!recording)$('restartMovie').onclick();
    return;
  }
  const mark=e.target.closest('[data-tip]');
  if(event==='click'){
    pinned=mark&&pinned!==mark?mark:false;
    const value=pinned?.dataset?.category;
    $('markActions').hidden=!!mode||!value?.trim()||value==='(blank)';
  }
  $('inspect').textContent=(pinned?'Pinned · ':'')+((pinned||mark)?.dataset.tip||hint);
});
for(const [id,op] of [['keepGroup','is'],['hideGroup','not']]){
  $(id).onclick=()=>{
    const value=pinned?.dataset?.category;
    if(!mode&&value&&config.category){
      rules.push({key:config.category,op,value});filtersUI();draw();
    }
  };
}
$('source').onchange=e=>{load(e.target.value);refreshWorkspace()};
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(busy)return;
  busy=true;$('source').disabled=true;$('upload').disabled=true;
  try{
    tableOnly(file.name);
    if(file.size>10*1024*1024)throw Error('File exceeds 10 MiB.');
    const data=outcomeTable(parse(await file.text(),file.name)),id='local:'+file.name;
    if(!sets.has(id))$('source').add(new Option(file.name,id));
    sets.set(id,data);$('source').value=id;load(id);refreshWorkspace();
  }catch(e){
    error(e.message);
    if($('chartsPage').hidden){$('prepStatus').textContent=e.message;$('prepStatus').dataset.error='true'}
  }finally{$('file').value='';busy=false;$('upload').disabled=false;$('source').disabled=false}
};
function snapshot(){
  return {svg,title:mode?movieOptions().title||templates[mode]:titleFor(config),source:(source.startsWith('local:')?source.slice(6):source+' sample')+(filterText()?' · '+filterText():'')};
}
function exportChart(item,format){
  const name=item.title.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,70)||'chart';
  const height=2*Number(item.svg.match(/viewBox="0 0 840 (\d+)"/)?.[1]||552);
  const blob=new Blob([item.svg.replace('<svg ','<svg width="1680" height="'+height+'" ')],{type:'image/svg+xml'});
  if(format==='svg')return download(name+'.svg',blob);
  const img=new Image(),url=URL.createObjectURL(blob);
  img.onload=()=>{
    try{
      const canvas=document.createElement('canvas');canvas.width=1680;canvas.height=height;
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      canvas.toBlob(b=>b?download(name+'.png',b):error('Try SVG instead.'));
    }finally{URL.revokeObjectURL(url)}
  };
  img.onerror=()=>{URL.revokeObjectURL(url);error('Try SVG instead.')};
  img.src=url;
}
for(const fmt of ['png','svg'])$(fmt).onclick=()=>exportChart(snapshot(),fmt);
function shelf(){
  $('saved').hidden=!saved.length;
  $('savedCount').textContent='My charts ('+saved.length+')';
  $('shots').innerHTML=saved.map((item,i)=>'<article><div class="mini" inert>'+item.svg+'</div><strong>'+E(item.title)+'</strong><small>'+E(item.source)+'</small><div>'+[...(item.edit?['Edit']:[]),'PNG','SVG','Remove'].map(action=>'<button data-action="'+action+'" data-index="'+i+'">'+action+'</button>').join(' ')+'</div></article>').join('');
}
$('keep').onclick=()=>{
  pauseRows();const item=snapshot();if(active!=='story'){item.edit=chartState();item.data=rows}saved.push(item);shelf();$('inspect').textContent='Added to My charts below. Change a filter or chart and add another.';
};
$('shots').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {action,index}=b.dataset;
  if(action==='Edit'){
    const item=saved[index],state=structuredClone(item.edit);
    let id=state.source;
    if(sets.get(id)!==item.data){
      id='local:Saved table '+(+index+1);
      while(sets.has(id))id+=' copy';
      sets.set(id,item.data);$('source').add(new Option(id.slice(6),id));
    }
    $('source').value=id;load(id);
    $('sportChoice').value=state.sport;
    plan=suggest(rows,id.startsWith('local:')?'':id,state.sport);
    active=state.active;selectMode('',true);config=state.config;rules=state.rules;
    showAll=!plan.lists[active].includes(config.kind);
    edits=[];initialEdit=lastEdit=null;
    tiles();library();settings();draw();
    $('chartsPage').scrollIntoView?.({block:'start'});
    $('inspect').textContent='Editing a copy. Add it to My charts to keep both versions.';
  }else if(action==='Remove'){saved.splice(+index,1);shelf()}
  else exportChart(saved[index],action.toLowerCase());
};
let scene=0;
function showScene(i){
  scene=i;
  $('slide').innerHTML=saved[i].svg;
  $('slideNumber').textContent=(i+1)+' / '+saved.length;
  $('prevSlide').disabled=i===0;
  $('nextSlide').disabled=i===saved.length-1;
}
$('present').onclick=()=>{pauseRows();showScene(0);$('presentation').showModal()};
$('prevSlide').onclick=()=>showScene(scene-1);
$('nextSlide').onclick=()=>showScene(scene+1);
$('endStory').onclick=()=>$('presentation').close();
$('report').onclick=()=>download('My-charts.html',new Blob([report(saved)],{type:'text/html'}));
const refreshWorkspace=setupWorkspace({
  current(){
    pauseRows();
    return {rows,filtered,kind:config.kind,title:source.replace(/^local:/,'')};
  },
  sample:name=>sets.get(name),
  download,
  save:saveData
});
function saveData(name,data,view){
    let label=name;
    for(let i=2;sets.has('local:'+label)||sets.has(label);i++)label=name+' ('+i+')';
    const id='local:'+label;
    sets.set(id,data);
    $('source').add(new Option(label,id));
    $('source').value=id;load(id);
    if(view){
      setGoal(view.kind==='bar'?'compare':view.kind==='line'?'progress':'results');
      choose(view.kind);
      Object.assign(config,view);
      settings();draw();
    }
  }
setupCode(()=>filtered,download,error);
const demo=new URLSearchParams(globalThis.location?.search).get('demo');
$('source').value=demo==='growing'?nbaName:demo==='playmakers'?'Playmakers':demo==='skyline'?'Football':'Basketball';
load($('source').value);
if(demo==='skyline'){setGoal('story');selectMode('skyline');library();settings();draw()}
if(Object.hasOwn(sliceModes,demo)){
  $('source').value='Football';load('Football');setGoal('story');selectMode(demo);library();settings();draw();
}
if(Object.hasOwn(sports3D,demo)){
  const name=sports3D[demo].sport;
  $('source').value=name;load(name);setGoal('story');selectMode(demo);library();settings();draw();
}
if(demo==='growing'&&globalThis.requestAnimationFrame&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)$('playRows').onclick();
if(demo==='boxscore')$('openScores').onclick();

refreshWorkspace();
