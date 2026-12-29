// Project the supplied shot, throw and rally paths into the same SVG frame format
// as the other DataVis movies. All motion is a pure function of the playhead.
import {escapeXML as E} from './charts.mjs?v=17';
export const sports3D={
  arcs:{sport:'Basketball',title:'3D shot arcs',unit:'ft',w:50,h:47,limit:200,gap:180,span:1100/180,angle:22,noun:'Shot'},
  throws:{sport:'Football',title:'3D football throws',unit:'yd',w:160/3,h:120,limit:150,gap:350,span:4,angle:67,noun:'Pass'},
  rallies:{sport:'Tennis',title:'3D tennis rallies',unit:'ft',w:36,h:78,limit:200,gap:700,span:1,angle:55,noun:'Hit'}
};
const valid=v=>String(v??'').trim()!==''&&Number.isFinite(+v);
const field=k=>k.toLowerCase().replace(/[ _-]/g,'');
const good=/^(1|true|made|make|goal|hit|yes|score|scored|complete|completed|caught|td|touchdown)$/i;
const bad=/^(0|false|miss|missed|no|incomplete|incompleted|dropped|intercepted|interception|int|uncaught)$/i;
const result=v=>good.test(String(v).trim())?1:bad.test(String(v).trim())?-1:0;
const clip=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':s;
const round=v=>+v.toFixed(2);
export function flightFields(rows,kind,sideways=false){
  const cols=Object.keys(rows[0]||{}),find=re=>cols.find(k=>re.test(field(k)))||'';
  const start=a=>find(new RegExp('^(shot|throw|pass|start|hit|ball|loc|landing|release)'+a+'$|^'+a+'(start|throw|coord|coordinate|1)$'))||find(a==='x'?/^(x|across)$/:/^(y|down)$/);
  const end=a=>find(new RegExp('^(end|target|catch|receive|landing)'+a+'$|^'+a+'(end|target|catch|2)$'));
  const x=sideways?'y':'x',y=sideways?'x':'y';
  const fields={x:start(x),y:start(y),x2:end(x),y2:end(y),outcome:find(/^(completion|complete|completed|caught|passresult|outcome|result|made|shotmadeflag|shotresult|success|hit)$/),rally:find(/^(rally(id|number|num|no)?|point(id|number|num|no)?)$/)};
  const axes=[fields.x,fields.y,...(kind==='throws'?[fields.x2,fields.y2]:[])];
  fields.units=rows.some(r=>axes.some(k=>valid(r[k])&&+r[k]>1))?'percent':'normalized';
  return fields;
}
export function buildFlights(rows,kind,fields,original=rows){
  const spec=sports3D[kind],{w,h,limit,span,noun}=spec;
  const basket=kind==='arcs',tennis=kind==='rallies',football=kind==='throws';
  const {x,y,x2,y2,units,rally,outcome}=fields;
  const keys=football?[x,y,x2,y2]:[x,y];
  if(!keys.every(Boolean)||new Set(keys).size!==keys.length)throw Error(football?'Choose four different columns for the start and end of each pass.':'Choose two different columns for X and Y.');
  const factor=units==='percent'?100:1;
  const point=(r,a,b)=>units==='native'?[+r[a],+r[b]]:[+r[a]*w/factor,+r[b]*h/factor];
  const inside=([a,b])=>a>=0&&a<=w&&b>=0&&b<=h;
  const cols=Object.keys(rows[0]||{}),find=re=>cols.find(k=>re.test(field(k)));
  const player=find(/^(player|athlete|name|passer|shooter|playername)$/);
  const boundaries=cols.filter(k=>/^(match|game|set|quarter|period)(id|number)?$/.test(field(k)));
  const indexes=new Map(original.map((r,i)=>[r,i]));
  const flights=[];
  let previous=null,excluded=0,available=0;
  for(const row of rows){
    const a=point(row,x,y),b=football?point(row,x2,y2):null,index=indexes.get(row);
    if(!keys.every(k=>valid(row[k]))||!inside(a)||b&&!inside(b)||tennis&&rally&&!String(row[rally]??'').trim()){
      previous=null;excluded++;continue;
    }
    const group=JSON.stringify([...boundaries.map(k=>row[k]),tennis&&rally?row[rally]:null]);
    const context=boundaries.map(k=>k+' '+row[k]).join(' · ');
    if(!tennis||previous&&previous.group===group&&index===previous.index+1){
      available++;
      if(flights.length<limit){
        const r=tennis?previous.row:row;
        const verdict=tennis||!outcome?0:result(row[outcome]);
        const i=flights.length;
        const color=tennis?(i%2?'#e8ff4a':'#6fe3ff'):verdict===1?'#4be3a8':verdict===-1?'#ff6b79':'#ffc857';
        // The dataset does not include actual miss endpoints. Draw misses at
        // the near edge of the rim so a miss doesn't pass through the center.
        const rim=[25,5.25];
        if(basket&&verdict<0){
          const direction=Math.atan2(a[1]-rim[1],a[0]-rim[0]);
          rim[0]+=.85*Math.cos(direction);rim[1]+=.85*Math.sin(direction);
        }
        flights.push({a:tennis?previous.a:a,b:basket?rim:tennis?a:b,group,color,verdict,
          label:[context,tennis&&rally?'Rally '+row[rally]:'',player?r[player]:''].filter(Boolean).join(' · ')});
      }
    }
    previous={a,row,index,group};
  }
  const n=flights.length;
  if(!n)throw Error(tennis?'Use consecutive hits in the same rally. Check the rally field and coordinate units.':'No usable '+noun.toLowerCase()+' locations. Check the columns, units and filters.');
  const last=n-1+Math.ceil(span);
  const steps=Array.from({length:last+1},(_,i)=>({name:i<n?noun+' '+(i+1):i===last?'Finish':'In flight',rows:[]}));
  const note=[available>limit?'First '+limit+' of '+available:'',excluded?excluded+' rows skipped':''].filter(Boolean).join(' · ');
  const render=(p,opts={})=>draw(spec,flights,Math.min(last,Math.max(0,p)),opts);
  return {steps,render,note};
}
export function spinOffset(p,spec){
  return 26*Math.sin(p*spec.gap/6000);
}
function path(f,t,spec){
  const [x,y]=f.a,dx=f.b[0]-x,dy=f.b[1]-y,d=Math.hypot(dx,dy);
  let z;
  if(spec.sport==='Basketball')z=7+3*t+(4+d*.3)*4*t*(1-t);
  else if(spec.sport==='Football')z=2+d*t*(1-t);
  else{
    const u=t<.75?t/.75:(t-.75)/.25;
    z=t<.75?3*(1-u)+24*u*(1-u):3*u+6*u*(1-u);
  }
  return [x+dx*t,y+dy*t,z];
}
const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const text=(x,y,s,size,fill='#ecfbfa',align='start')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" text-anchor="'+align+'" font-size="'+size+'" font-weight="650">'+E(s)+'</text>';
function draw(spec,flights,p,{yaw=spec.angle,tilt=30,spin=false,title,caption,filter}){
  const {w,h,noun,span,sport}=spec,tennis=sport==='Tennis',basket=sport==='Basketball';
  const latest=Math.min(flights.length-1,Math.floor(p)),focus=flights[latest];
  const a=(yaw+(spin?spinOffset(p,spec):0))*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);
  const elev=tilt*Math.PI/180;
  const scale=Math.min(750/Math.hypot(w,h),425/(Math.hypot(w,h)*Math.sin(elev)+ (basket?13:6)));
  const project=([x,y,z=0])=>{
    const u=x-w/2,v=y-h/2;
    return [round(420+(u*cos-v*sin)*scale),round((basket?346:309)+scale*((u*sin+v*cos)*Math.sin(elev)-z*Math.cos(elev)))];
  };
  const pts=arr=>arr.map(v=>project(v).join(',')).join(' ');
  const line=(arr,color='#a6d6cc',width=1.6,more='')=>'<polyline points="'+pts(arr)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+more+'/>';
  const flat=(x,y,u,v,c,sw)=>line([[x,y],[u,v]],c,sw);
  const dot=(xyz,r,c,more='')=>{const [x,y]=project(xyz);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+more+'/>'};
  const circle=(x,y,z,r,start=0,end=Math.PI*2)=>range(48,t=>[x+r*Math.cos(start+t*(end-start)),y+r*Math.sin(start+t*(end-start)),z]);
  const court=[[0,0],[w,0],[w,h],[0,h],[0,0]];
  let scene='<polygon points="'+pts(court)+'" fill="'+(basket?'#25494b':tennis?'#19546c':'#195543')+'"/>'+line(court,'#c8ede2',2);
  if(basket){
    scene+=line([[17,0],[17,19],[33,19],[33,0]])+line(circle(25,19,0,6));
    scene+=line([[3,0],[3,5.25],...circle(25,5.25,0,22,Math.PI,0),[47,0]]);
    scene+=line([[25,4],[25,4,10]],'#a6d6cc',4)+line([[22,4,9],[28,4,9],[28,4,13],[22,4,13],[22,4,9]],'white',2);
  }else if(tennis){
    for(const x of [4.5,31.5])scene+=flat(x,0,x,78);
    for(const y of [18,60])scene+=flat(4.5,y,31.5,y);
    scene+=flat(18,18,18,60)+line([[0,39],[0,39,3.5],[18,39,3],[36,39,3.5],[36,39]],'white',3);
    for(let x=1;x<36;x+=1)scene+=line([[x,39],[x,39,3]],'#afcfd5',.6);
  }else{
    for(const y of [0,110])scene+='<polygon points="'+pts([[0,y],[w,y],[w,y+10],[0,y+10]])+'" fill="#37756d" opacity=".7"/>';
    for(let y=10;y<120;y+=10)scene+=flat(0,y,w,y,y===10||y===110?'white':'#99c9b9',y===10||y===110?2.5:1.3);
    let hashes='';
    for(let y=11;y<110;y++)for(const x of [w*.36,w*.64])hashes+='M'+project([x-.45,y])+'L'+project([x+.45,y]);
    scene+='<path d="'+hashes+'" stroke="#82b6a5"/>';
  }
  let balls='',made=0,miss=0;
  for(let i=0;i<=latest;i++){
    const f=flights[i],t=Math.min(1,(p-i)/span);
    if(t===1){made+=+(f.verdict===1);miss+=+(f.verdict===-1)}
    if(i<latest-36||tennis&&f.group!==focus.group)continue;
    const color=f.color;
    if(t===1){
      scene+=line(range(18,u=>path(f,u,spec)),color,2,'opacity=".2"')+dot(f.a,3,color,'opacity=".85"');
      if(!basket)scene+=dot(f.b,3,color);
      continue;
    }
    const tail=Math.max(0,t-.4),ball=path(f,t,spec);
    scene+=line(range(24,u=>path(f,u,spec)),color,1.6,'opacity=".56" stroke-dasharray="4 6"')+dot(f.a,4,color);
    scene+=line(range(16,u=>path(f,tail+(t-tail)*u,spec)),color,3);
    balls+=dot(ball.slice(0,2),5,'#071a21','opacity=".5"')+dot(ball,10,color,'opacity=".23"')+dot(ball,5.5,color,'stroke="white" stroke-width="1.4"');
  }
  if(basket)scene+=line(circle(25,5.25,10,.75),'#ff9d54',4);
  const progress=Math.min(1,p/(flights.length-1+span));
  const legend=tennis?text(24,545,'●  Hits alternate colors within each rally',17,'#aeeeff'):
    text(24,545,'●  '+(basket?'Made':'Complete')+'  '+made,17,'#4be3a8')+text(204,545,'●  '+(basket?'Missed':'Incomplete')+'  '+miss,17,'#ff8291')+
    (flights.some(f=>!f.verdict)?text(400,545,'●  Unknown',16,'#ffc857'):'');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" font-family="system-ui,sans-serif" role="img" aria-label="'+E((title||spec.title)+' · '+focus.label)+'">'+
    '<rect width="840" height="600" rx="16" fill="#10272c"/><g>'+text(24,36,clip(title||spec.title,36),24)+
    text(816,36,noun+' '+(latest+1)+' / '+flights.length,21,'#ffffff','end')+
    text(24,65,clip(focus.label||'File order',52),16,'#acd4ce')+text(816,65,'Illustrative flight paths',15,'#acd4ce','end')+
    '<rect x="24" y="80" width="792" height="4" rx="2" fill="#305458"/><rect x="24" y="80" width="'+round(progress*792)+'" height="4" rx="2" fill="#68e4c9"/>'+
    scene+balls+legend+text(816,545,progress===1?'Finished':'Drag to rotate',16,'#c1d9da','end')+
    text(24,577,clip([caption,filter].filter(Boolean).join(' · ')||'File order · Heights and timing are estimated',90),15,'#acd4ce')+'</g></svg>';
}
