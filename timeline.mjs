// Build ordered groups once per filter or axis change. Never infer time from a duration.
const clean=s=>s.replace(/[ _-]/g,'').toLowerCase();
const number=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(+v);
const pretty=s=>s.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
export function parseStep(v){
  const s=String(v??'').trim();
  if(number(s))return ['number',+s];
  if(/^\d{4}-\d\d-\d\d(?:[T ].*)?$/.test(s)&&Number.isFinite(Date.parse(s)))return ['date',Date.parse(s)];
  if(/^\d{4}[-/]\d{2,4}$/.test(s))return ['season',+s.slice(0,4)];
  const clock=s.match(/^(?:(\d+):)?(\d{1,2}):(\d\d(?:\.\d+)?)$/);
  if(clock)return ['clock',+(clock[1]||0)*3600+60*clock[2]+Number(clock[3])];
  const m=s.match(/^(session|round|week|day|rep|trial|attempt|game|match|period|quarter|q|half|set)\s*#?\s*(\d+)$/i);
  if(m)return [m[1].toLowerCase(),+m[2]];
}
export function axes(rows){
  if(!rows.length)return [];
  const order=['year','season','game','gameid','match','matchid','quarter','half','set','session','sessionid','round','week','date','day','timestamp','datetime','elapsedms','elapsed','time','timems','seconds','minute','start','frame','event','trial','trialid','attempt','rep','repetition','index','sample'];
  return Object.keys(rows[0]).filter(k=>order.includes(clean(k))).sort((a,b)=>order.indexOf(clean(a))-order.indexOf(clean(b))).filter(k=>{
    const first=parseStep(rows[0][k]);
    return first&&rows.every(r=>parseStep(r[k])?.[0]===first[0])&&rows.some(r=>parseStep(r[k])[1]!==first[1]);
  });
}
export function timeline(rows,key){
  if(!rows.length)return [];
  if(!key)return rows.map((r,i)=>({name:'Row '+(i+1),rows:[r]}));
  const parent=Object.keys(rows[0]).find(c=>/^(game|gameid|match|matchid)$/.test(clean(c)));
  if(parent&&/^(quarter|half|set)$/.test(clean(key))&&new Set(rows.map(r=>r[parent])).size>1){
    const games=new Map();
    for(const row of rows){
      if(!games.has(row[parent]))games.set(row[parent],[]);
      games.get(row[parent]).push(row);
    }
    return [...games].sort(([a],[b])=>String(a).localeCompare(String(b),'en',{numeric:true})).flatMap(([id,rs])=>
      timeline(rs,key).map(step=>({...step,name:pretty(parent)+' '+id+' · '+step.name})));
  }
  const groups=new Map();
  for(const row of rows){
    const value=parseStep(row[key]);
    if(!value)throw Error('Missing or invalid timeline value.');
    const [type,n]=value;
    const name=type==='date'||!['number','clock'].includes(type)?String(row[key]):
      clean(key)==='elapsedms'?fmt(n/1000)+' s elapsed':pretty(key)+' '+row[key];
    if(!groups.has(n))groups.set(n,{name,rows:[]});
    groups.get(n).rows.push(row);
  }
  return [...groups].sort(([a],[b])=>a-b).map(([,g])=>g);
}
export function measures(rows,numbers,key){
  const cols=Object.keys(rows[0]||{});
  const choices=[];
  if(cols.includes('outcome')&&cols.includes('reaction_ms')){
    choices.push({label:'Mean hit time (ms)',read:r=>r.outcome==='hit_green'&&number(r.reaction_ms)&&+r.reaction_ms>0?+r.reaction_ms:null,unit:' ms'});
  }
  if(cols.includes('Success %'))choices.push({field:'Success %',label:'Success rate',read:r=>number(r['Success %'])?+r['Success %']:null,unit:'%'});
  if(rows.some(r=>r.action==='Shot'))choices.push({label:'Share of shots',read:r=>r.action?100*Number(r.action==='Shot'):null,unit:'%'});
  for(const k of numbers){
    if(k===key||k==='Success %'||(k==='reaction_ms'&&cols.includes('outcome'))||/^(x|y|targetx|targety|event|index|id|session|game|gameid|match|matchid|quarter|half|set|round|elapsedms|timestamp|week|rep|trial|frame)$/.test(clean(k)))continue;
    choices.push({field:k,label:'Mean '+pretty(k).toLowerCase(),read:r=>number(r[k])?+r[k]:null,unit:''});
  }
  choices.push({label:'Row count',read:()=>1,unit:'',count:true});
  return choices;
}
export function series(groups,measure,cumulative){
  let total=0,n=0;
  return groups.map(({rows})=>{
    if(!cumulative){total=0;n=0}
    for(const row of rows){
      const v=measure.read(row);
      if(v!=null){total+=v;n++}
    }
    return measure.count?n:n?total/n:null;
  });
}
export function describe(values,i,unit){
  const v=values[i],prior=values[i-1];
  const delta=v==null||prior==null?null:+(v-prior).toFixed(2);
  return {value:v==null?'No data':fmt(v)+unit,change:i===0?'Starting point':delta==null?'No comparison':delta===0?'No change':
    (delta>0?'+':'−')+fmt(Math.abs(delta))+(unit==='%'?' percentage points':unit)};
}
// Equal spacing represents ordered steps, even when time intervals differ.
export function trace(values,unit){
  let min=unit==='%'?0:Infinity,max=unit==='%'?100:-Infinity;
  for(const v of values)if(v!=null){min=Math.min(v,min);max=Math.max(v,max)}
  if(!isFinite(min))return {svg:'',y:()=>null};
  const x=j=>12+576*j/Math.max(1,values.length-1);
  const y=v=>max===min?35:59-48*(v-min)/(max-min);
  const stride=Math.max(1,Math.ceil(values.length/500));
  let path='',dots='',move=true;
  for(let j=0;j<values.length;j++){
    const v=values[j];
    if(v==null){move=true;continue}
    if(j%stride&&j!==values.length-1)continue;
    path+=(move?'M':'L')+x(j).toFixed(2)+' '+y(v).toFixed(2);
    if(values.length<65||move)dots+='<circle cx="'+x(j)+'" cy="'+y(v)+'" r="3" fill="currentColor"/>';
    move=false;
  }
  const marks='<path d="'+path+'" fill="none" stroke="currentColor" stroke-width="3"/>'+dots;
  return {svg:'<svg viewBox="0 0 600 70" aria-hidden="true">'+marks+'</svg>',y};
}
