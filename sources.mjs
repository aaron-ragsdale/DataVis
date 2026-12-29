import {infer,escapeXML} from './charts.mjs?v=17';
export const goals={
  results:['Results','Scores & consistency','cards'],
  compare:['Compare','Players & teams','groupBar'],
  progress:['Progress','Over time','multiLine'],
  location:['Location','Where did it happen?','pin'],
  story:['Animations','What story does it tell?','story']
};
export function tableOnly(name){
  if(!/\.(csv|tsv|json)$/i.test(name))throw Error('Open a CSV, TSV or JSON table. For video or audio, use a table of measurements.');
}
export function outcomeTable(data){
  const keys=Object.keys(data[0]),result=keys.find(k=>/^(made|shotmadeflag|success|result|outcome|hit)$/i.test(k.replace(/[ _-]/g,'')));
  if(!result||keys.includes('Success %'))return data;
  const code=v=>{
    const x=String(v??'').trim().toLowerCase();
    if(/^(1|true|made|make|yes|hit|success|win|won)$/.test(x))return 100;
    if(/^(0|false|miss|missed|no|failure|loss|lost)$/.test(x))return 0;
    return null;
  };
  if(!data.some(r=>code(r[result])!==null))return data;
  return data.map(r=>({...r,'Success %':code(r[result])}));
}
export function suggest(rows,sample='',sportOverride='auto'){
  const sub=rows.slice(0,500),cols=Object.keys(rows[0]);
  const has=(re,keys=cols)=>keys.find(c=>re.test(c.replace(/[ _-]/g,'')));
  const numbers=[],flags=[],labels=[];
  for(const c of cols){
    const v=sub.map(r=>String(r[c]??'').trim()).filter(Boolean);
    if(!v.length)continue;
    if(v.every(x=>/^(1|0|true|false|yes|no)$/i.test(x)))flags.push(c);
    if(v.filter(x=>Number.isFinite(+x)).length>=v.length*.85)numbers.push(c);
    else labels.push(c);
  }
  const x=has(/^(x|targetx|startx|ballx|landingx|shotx|locx|servex|bouncex|xcoordinate|xcoord|xposition|lon|longitude)$/i,numbers);
  const y=has(/^(y|targety|starty|bally|landingy|shoty|locy|servey|bouncey|ycoordinate|ycoord|yposition|lat|latitude)$/i,numbers);
  const time=has(/^(game|gameid|match|matchid|session|sessionid|date|day|week|round|trial|trialid|attempt|rep|repetition|frame|seconds|timestamp|time|timems|elapsed|minute|sample|index)$/i);
  const group=has(/^(player|playerid|participant|participantid|athlete|athleteid|team|name|category|condition|drill|activity|stroke|playtype|type|label)$/i)||labels.find(c=>c!==time)||time||cols[0];
  const metrics=numbers.filter(c=>![x,y,time,group].includes(c)&&!/^(id|index|playerid|sessionid|game|quarter|half|set|match)$/i.test(c));
  const measure=has(/^success%$/i,metrics)||has(/^(score|points|speed|velocity|yards|distance|height|duration|accuracy|accuracy%|latency|angle|balance|power|jumpheight|reactiontimems|reps)/i,metrics)||metrics[0]||numbers.find(c=>c!==time)||numbers[0];
  const reach=['target_x','target_y','outcome','reaction_ms'].every(f=>cols.includes(f));
  const detected=reach?'':sample||(has(/tennis|stroke|serve|rally/i)?'Tennis':has(/basket|shot|points|hoop|made/i)?'Basketball':has(/yards|football|playtype/i)?'Football':has(/soccer|pitch|goal/i)?'Soccer':'');
  const sport=sportOverride==='auto'?detected:sportOverride;
  const map={Tennis:['tennisHeat','tennis','serve'],Basketball:['basketball','basketHeat',...(infer(sub).made?['zones']:[])],Football:['football','fieldHeat'],Soccer:['soccer','pitchHeat']}[sport]||[];
  const mappings={...infer(sub),category:group,value:measure||group,metric:measure?'mean':'count'};
  if(x&&y)Object.assign(mappings,{x,y});
  else if(numbers.length>=2)Object.assign(mappings,{x:numbers[0],y:numbers[1]});
  for(const part of ['start','end'])mappings[part]=has(new RegExp('^'+part+'(date|time)?$','i'));
  // A generic score or points column alone can also describe grades or a survey.
  const sportsSample=['Basketball','Football','Soccer','Tennis','Playmakers'].includes(sample);
  const sportsFields=has(/^(fgm|fga|3pm|3pa|ftm|fta|rebounds?|assists?|shotvalue|shotmadeflag|shotresult|touchdowns?|passingyards|rushingyards|playtype|goals?|saves|aces|doublefaults|innings?|rbi|homeruns?)$/i);
  const identity=has(/^(player|athlete|team|club|game|match)(id|name|number)?$/i);
  const recordedStats=has(/^(points|pts|score|makes?|misses|attempts|yards|shots?|runs|hits|winners|result|outcome|stroke|action|quarter|qtr|period|set)$/i);
  const suggestBox=!reach&&(sportsSample||['Basketball','Football','Soccer','Tennis'].includes(sportOverride)||
    sportsFields||identity&&(recordedStats||has(/^(game|match)(id|number)?$/i)&&metrics.length)||
    has(/^(made|makes)$/i)&&has(/^(misses|missed|attempts)$/i));
  const lists={
    results:[...(measure?['cards']:[]),...(suggestBox?['boxScore']:[]),'number','profile','bar','donut','pie',...(labels.length?['cloud']:[])],
    compare:['bar','horizontal',...(metrics.length>=2?['groupBar','groupHorizontal','combo']:[]),...(metrics.length>=3?['radar']:[]),...(measure?['box']:[]),'donut','treemap'],
    progress:[...(time&&measure&&time!==measure?['line','area']:[]),...(metrics.length>=2?['multiLine','groupBar','combo']:[]),...(mappings.start&&mappings.end?['gantt']:[]),...(measure?['waterfall']:[])],
    location:[...map,...(reach?['reach']:[]),'heat','scatter',...(metrics.length?['bubble']:[])],
    story:[...(reach?['reach']:[]),...(x&&y?[...map,'scatter','heat']:[]),'bar','number',...(measure?['cards','histogram']:[]),'donut']
  };
  lists.compare.push('boxScore');
  if(measure)lists.results.push('histogram','box',...(numbers.length>=2?['scatter','trend','correlation']:[]));
  if(numbers.length<2)lists.location=[];
  const goal=x&&y?'location':time&&measure&&time!==measure?'progress':measure&&group!==measure&&labels.length?'compare':'results';
  return {lists,goal,group,measure,time,x,y,numbers,flags,metrics,mappings,sport};
}
export function matches(r,rules){
  return rules.every(({key,op,value})=>{
    const raw=String(r[key]??'').trim(),v=value.trim();
    if(op==='blank')return raw==='';
    if(!v)return true;
    if(op==='contains')return raw.toLowerCase().includes(v.toLowerCase());
    if(op==='not')return raw!==v;
    if(op==='is')return raw===v;
    if(!raw)return false;
    const a=Number(raw),b=Number(v);
    if(Number.isFinite(a)&&Number.isFinite(b))return op==='min'?a>=b:a<=b;
    if(/^\d{4}-\d\d-\d\d/.test(raw)&&/^\d{4}-\d\d-\d\d/.test(v))return op==='min'?raw.slice(0,10)>=v:raw.slice(0,10)<=v;
    return false;
  });
}
export function bySession(rows,x,y){
  const sums=new Map();
  for(const r of rows){
    const key=String(r[x]??'').trim();
    if(!key||String(r[y]??'').trim()===''||!Number.isFinite(+r[y]))continue;
    const pair=sums.get(key)||[0,0];pair[0]+=+r[y];pair[1]++;sums.set(key,pair);
  }
  const values=[...sums];
  if(values.every(([v])=>Number.isFinite(+v)))values.sort((a,b)=>+a[0]-+b[0]);
  else if(values.every(([v])=>/^\d{4}-\d\d-\d\d/.test(v)))values.sort(([a],[b])=>a.localeCompare(b));
  const numeric=values.every(([v])=>Number.isFinite(+v));
  return {data:values.map(([key,[sum,n]],i)=>({[x]:numeric?+key:i+1,[y]:sum/n})),labels:numeric?null:values.map(([key])=>key)};
}
export function report(items){
  return '<!doctype html><meta charset="utf-8"><title>My charts</title><style>body{font:16px system-ui;color:#31285b;max-width:960px;margin:auto}article{break-inside:avoid;padding:16px}svg{width:100%}p{overflow-wrap:anywhere}@media print{article{break-after:page}article:last-child{break-after:auto}}</style>'+
    items.map(i=>'<article>'+i.svg+'<p>'+escapeXML(i.source)+'</p></article>').join('');
}
