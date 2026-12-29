import {escapeXML as E,surface} from './charts.mjs?v=14';
const colors=['#6442cf','#058577','#db4775','#177dce','#b76b09','#9641a5','#477235','#ae4831'];
const ink='#27204a',muted='#625c80',purple=colors[0];
const f=n=>Number(n.toFixed(2)),mix=(a,b,t)=>a+(b-a)*t;
const clip=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':s;
const txt=(x,y,s,size=18,c=ink,weight=600,anchor='start')=>`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="${anchor}">${E(s)}</text>`;
const dot=(x,y,r,c)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`;
const box=(x,y,w,h,c,r=6)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c}"/>`;
const path=(points,c,width=2,fill='none')=>`<path d="M${points.map(p=>p.map(f).join(' ')).join('L')}" stroke="${c}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" fill="${fill}"/>`;
const numeric=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(+v);
const fmt=v=>Number(v.toFixed(1)).toLocaleString('en-US');
export const templates={bars:'Bar chart race',lines:'Line chart race',shots:'Shot replay',heat:'3D heat map'};
export function buildMovie(steps,opt){
  if(!steps.length)throw Error('No matching rows. Try a different filter.');
  const {kind,total,measure,group}=opt;
  const race=kind==='bars'||kind==='lines';
  const ids=new Map(),running=new Map(),frames=[];
  const units={Basketball:[50,50],Tennis:[78,36],Soccer:[105,68],Football:[120,160/3],Screen:[960,540]};
  const [w,h]=opt.units==='native'?units[opt.sport]||[1,1]:opt.units==='percent'?[100,100]:[1,1];
  const grid=8,points=[];
  let lo=0,hi=0,peak=1,work=0,excluded=0,hit=0,miss=0;
  for(const step of steps){
    if(!total){running.clear();hit=miss=0}
    const start=points.length;
    for(const row of step.rows){
      if(race){
        const name=group?String(row[group]??'').trim():'All';
        const v=measure.read(row);
        if(v==null||!name)continue;
        if(!ids.has(name))ids.set(name,ids.size);
        const a=running.get(name)||{sum:0,n:0};
        a.sum+=v;a.n++;running.set(name,a);
      }else{
        const x=+row[opt.x]/w,y=+row[opt.y]/h;
        if(!numeric(row[opt.x])||!numeric(row[opt.y])||x<0||x>1||y<0||y>1){excluded++;continue}
        const result=String(row[opt.result]??'').trim().toLowerCase();
        const outcome=/^(hit_green|hit|made|make|true|1|yes|winner|success)$/.test(result)?1:/^(miss_green|missed|miss|false|0|no|failure)$/.test(result)?-1:0;
        if(outcome>0)hit++;if(outcome<0)miss++;
        points.push({x,y,outcome,hit,miss});
        const key=Math.min(grid-1,Math.floor(x*grid))+grid*Math.min(grid-1,Math.floor(y*grid));
        const n=(running.get(key)||0)+1;running.set(key,n);peak=Math.max(peak,n);
      }
    }
    if((work+=running.size)>1200000)throw Error('Too many groups across steps. Filter players or use a wider time interval.');
    const values=race?[...running].map(([name,a])=>{
      const value=measure.count||opt.sum?a.sum:a.sum/a.n;
      lo=Math.min(lo,value);hi=Math.max(hi,value);
      return {name,value,id:ids.get(name),color:colors[ids.get(name)%colors.length]};
    }).sort((a,b)=>(opt.low?1:-1)*(a.value-b.value)||a.id-b.id):[];
    values.forEach((d,i)=>d.rank=i);
    frames.push({name:step.name,values:new Map(values.map(v=>[v.name,v])),top:values.slice(0,8),
      cells:race?null:new Map(running),start,end:points.length,hit,miss});
  }
  if(race&&!ids.size)throw Error('No measured values. Try another measure or group.');
  if(!race&&!points.length)throw Error('Choose two coordinate columns and check their units.');
  const label=race?(opt.sum?measure.label.replace(/^Mean /,'Total '):measure.label):kind==='heat'?'Events per zone':'Attempts';
  const unit=race&&measure.unit||'';
  if(unit==='%')hi=100;
  if(hi===lo)hi=lo+1;
  const value=v=>fmt(v)+unit;
  const series=[...ids].slice(0,8);
  const alias=name=>opt.names?.get(name)||name;
  if(race)opt.onNames?.(kind==='lines'?series.map(([name])=>name):[...new Set(frames.flatMap(f=>f.top.map(v=>v.name)))]);
  if(kind==='shots')opt.onNames?.(['Hit','Miss','Other']);
  function bars(a,b,t){
    const X=v=>200+510*(v-lo)/(hi-lo),zero=X(0);
    let s=path([[zero,114],[zero,503]],'#cec8e3');
    const names=new Set([...a.top,...b.top].map(r=>r.name));
    const gap=Math.min(63,380/Math.min(8,ids.size));
    for(const name of names){
      const left=a.values.get(name),right=b.values.get(name),d=left||right;
      const opacity=mix(left?.rank<8?1:0,right?.rank<8?1:0,t);
      if(!opacity)continue;
      const rank=mix(Math.min(left?.rank??8,8),Math.min(right?.rank??8,8),t);
      const v=mix((left||right).value,(right||left).value,t),y=145+gap*rank;
      const x=X(v);
      s+='<g opacity="'+opacity+'"><title>'+E(alias(name)+' · '+value(v))+'</title>'+
        txt(29,y+6,(t<.5?left||right:right||left).rank+1,16,muted)+dot(65,y,6,d.color)+txt(82,y+6,clip(alias(name),11),17)+
        box(Math.min(zero,x),y-gap*.32,Math.max(2,Math.abs(x-zero)),gap*.64,d.color,9)+
        txt(Math.max(x,zero)+10,y+7,value(v),19,ink,750)+'</g>';
    }
    return s;
  }
  function lines(i,t){
    const X=j=>88+j*535/Math.max(1,frames.length-1),Y=v=>474-(v-lo)*340/(hi-lo);
    let s='',ends=[];
    for(let k=0;k<=4;k++){
      const n=lo+(hi-lo)*k/4;
      s+=path([[88,Y(n)],[630,Y(n)]],'#ece8f7')+txt(77,Y(n)+5,fmt(n),14,muted,500,'end');
    }
    for(let j=0;j<frames.length;j+=Math.ceil(frames.length/5))s+=txt(X(j),502,clip(frames[j].name,12),13,muted,500,'middle');
    s+=path([[X(i+t),117],[X(i+t),476]],'#c4b8f1',2);
    for(const [name,id] of series){
      const color=colors[id],last=frames[i].values.get(name),next=frames[i+1]?.values.get(name);
      let pts=[];
      const flush=()=>{if(pts.length)s+=pts.length===1?dot(...pts[0],4,color):path(pts,color,4);pts=[]};
      for(let j=0;j<=i;j++){
        const v=frames[j].values.get(name);
        if(!v){flush();continue}
        if(j%Math.max(1,Math.ceil(i/600))===0||j===i||!pts.length)pts.push([X(j),Y(v.value)]);
      }
      if(last){
        const v=mix(last.value,next?.value??last.value,t),x=X(i+(next?t:0)),y=Y(v);
        pts.push([x,y]);ends.push({x,y,name,v,color});
      }
      flush();
    }
    ends.sort((a,b)=>a.y-b.y);
    let prev=96;
    ends.forEach(({x,y,name,v,color},j)=>{
      const yy=prev=Math.min(478-(ends.length-1-j)*40,Math.max(prev+40,y));
      s+=path([[x,y],[642,yy]],color,1)+dot(x,y,9,'white')+dot(x,y,6,color)+txt(653,yy-2,clip(alias(name),17),16,color,750)+txt(653,yy+16,value(v),15);
    });
    return s;
  }
  function shots(a,b,t){
    const reveal=Math.round((b.end-b.start)*t);
    const end=t?b.start+reveal:a.end,begin=total?0:t?b.start:a.start;
    const square=opt.sport==='Basketball',W=square?388:540,H=square?388:310;
    const X=315-W/2,Y=316-H/2;
    let s='<g transform="translate('+X+' '+Y+')">'+surface(opt.sport,W,H);
    for(let j=Math.max(begin,end-1200);j<end;j++){
      const p=points[j],x=p.x*W,y=p.y*H,c=p.outcome<0?'#c90840':p.outcome?'#006a51':purple;
      const last=j===end-1;
      if(last)s+=dot(x,y,16,'#fff6aa')+dot(x,y,12,'#ffc52e');
      s+='<g opacity="'+(j<(t?b:a).start ? .38 : 1)+'">'+dot(x,y,7,'white')+
        (p.outcome<0?path([[x-4,y-4],[x+4,y+4]],c,3)+path([[x+4,y-4],[x-4,y+4]],c,3):dot(x,y,5,c))+'</g>';
    }
    const p=end>begin?points[end-1]:null;
    s+='</g>'+txt(615,179,'ATTEMPTS',15,muted)+txt(615,227,end-begin,44);
    s+=txt(615,277,'●  '+clip(alias('Hit'),10)+'   '+(p?.hit||0),22,'#006a51')+txt(615,317,'×  '+clip(alias('Miss'),10)+'   '+(p?.miss||0),22,'#c90840')+
      txt(615,357,''+clip(alias('Other'),10)+'   '+(end-begin-(p?.hit||0)-(p?.miss||0)),18,muted)+txt(615,425,'Gold ring',16)+txt(615,448,'Latest event',15,muted);
    if(end-begin>1200)s+=txt(615,485,'Last 1,200 shown',14,muted);
    return s;
  }
  function heat(a,b,t,yaw,tilt){
    const angle=yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const zScale=Math.sin(tilt*Math.PI/180),depth=(x,y)=>s*(x-4)+c*(y-4);
    const project=(x,y,h=0)=>[370+49*((x-4)*c-(y-4)*s),375+35*zScale*depth(x,y)-112*h/peak];
    const shape=(pts,fill)=>path([...pts,pts[0]],'#fff',1,fill);
    let out='',blocks=[];
    for(let i=0;i<64;i++){
      const x=i%8,y=Math.floor(i/8),v=mix(a.cells.get(i)||0,b.cells.get(i)||0,t);
      out+=shape([project(x,y),project(x+1,y),project(x+1,y+1),project(x,y+1)],'#ebe8fb');
      if(v)blocks.push({x,y,v,d:depth(x,y)});
    }
    const [ox,oy]=project(0,0);
    if(['Basketball','Soccer','Football','Tennis'].includes(opt.sport)){
      const k=35*zScale;
      out='<g transform="matrix('+[49*c/50,k*s/50,-49*s/50,k*c/50,ox,oy].join(' ')+')">'+surface(opt.sport,400,400)+'</g>'+ '<g opacity=".32">'+out+'</g>';
    }
    out+=dot(ox,oy,5,ink);
    for(const {x,y,v} of blocks.sort((a,b)=>a.d-b.d)){
      const face=(u,w)=>[project(...u),project(...w),project(...w,v),project(...u,v)];
      const l=x+.04,r=x+.96,n=y+.04,m=y+.96,X=s>0?r:l,Y=c>0?m:n;
      const k=v/peak>.66?2:v/peak>.33?1:0;
      out+='<g><title>'+E('Column '+(x+1)+' · Row '+(y+1)+' · '+fmt(v)+' events')+'</title>'+
        shape(face([X,n],[X,m]),['#117775','#48319a','#ab3a66'][k])+
        shape(face([l,Y],[r,Y]),['#23ac9e','#7652d8','#df537a'][k])+
        shape([project(l,n,v),project(r,n,v),project(r,m,v),project(l,m,v)],['#75e1cd','#ad97fc','#ff95b0'][k])+'</g>';
    }
    return out+txt(714,151,'PEAK',15,muted)+txt(714,189,peak,32)+txt(714,212,'events',15,muted)+
      txt(714,235,'per cell',15,muted)+txt(714,440,'8 × 8',20)+txt(714,461,'zones',15,muted);
  }
  return function render(position,{yaw=32,tilt=37,title='',caption='',filter=''}={}){
    const intro=position<0&&kind==='shots';
    const i=Math.max(0,Math.min(frames.length-1,Math.floor(position))),a=frames[i],b=intro?a:frames[i+1]||a;
    const raw=intro?Math.max(.00001,position+1):b===a?0:position-i,t=raw*raw*(3-2*raw);
    const time=kind==='shots'&&raw?b.name:raw?clip(a.name,16)+' → '+clip(b.name,16):a.name;
    const detail=race?(kind==='lines'&&ids.size>8?'First 8 groups · ':kind==='bars'&&ids.size>8?'Top 8 · ':'')+(group||'All rows')+(kind==='bars'?(opt.low?' · Lowest first':' · Highest first'):''):
      opt.sport+' · '+opt.x+' × '+opt.y+(excluded?' · '+excluded+' excluded overall':'');
    const body=race&&!a.values.size&&!raw?txt(420,300,'No measurements in this step',24,muted,600,'middle'):kind==='bars'?bars(a,b,t):kind==='lines'?lines(i,t):kind==='shots'?shots(a,b,raw):heat(a,b,t,yaw,tilt);
    const p=intro?0:frames.length===1?1:(i+raw)/(frames.length-1);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" role="img" aria-label="'+E((title||label)+' · '+time)+'" font-family="system-ui,sans-serif">'+
      box(0,0,840,600,'#ffffff',0)+txt(24,32,clip(title||label,30),21,ink,800)+
      txt(24,61,clip((title?label+' · ':'')+detail,52),15,muted)+
      txt(815,40,clip(time,32),time.length>22?16:time.length>13?23:32,purple,800,'end')+
      txt(815,68,(total?'Cumulative':'Single step')+' · '+(i+1+(kind==='shots'&&raw&&!intro?1:0))+' / '+frames.length,15,muted,600,'end')+
      box(25,88,790,6,'#eae4fb')+box(25,88,790*p,6,purple)+dot(25+790*p,91,7,purple)+body+
      txt(420,551,clip(caption||templates[kind],78),17,ink,650,'middle')+
      txt(420,579,clip([filter,raw&&kind!=='shots'?'Transition between measurements':'',opt.order||'File order · No time scale'].filter(Boolean).join(' · '),94),14,muted,500,'middle')+'</svg>';
  };
}
