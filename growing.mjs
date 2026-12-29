import {escapeXML as E} from './charts.mjs?v=17';
import {parseStep} from './timeline.mjs?v=22';

// Values and historical annotations supplied with growing-3pa.js.
const builtIn = [2.8,2,2.3,2.3,2.4,3.1,3.3,4.7,5,6.6,6.6,7.1,7.6,9,9.9,15.3,16,16.8,12.7,13.2,
  13.7,13.7,14.7,14.7,14.9,15.8,16,16.9,18.1,18.1,18.1,18,18.4,20,21.5,22.4,24.1,27,29,32,34.1,
  34.6,35.2,34.2,35.1,37.6,37].map((v, i) => ({ year: 1979 + i, v }));

const events = [
  [1979, '3-point line arrives'],
  [1994, 'Line moved closer'],
  [1997, 'Line moved back'],
  [2004, "D'Antoni: 7 seconds or less"],
  [2015, 'Curry hits 402 threes']
];

const season=y=>y+'-'+String(y+1).slice(-2);
export const nbaName='NBA 3PA';
export const nbaRows=builtIn.map(({year,v})=>({season:season(year),'3PA':v,milestone:events.find(e=>e[0]===year)?.[1]||''}));
const colors=['#e8590c','#eaa100','#7d958f','#3b6fd4'];
const num=v=>Number(v.toPrecision(5)).toLocaleString('en-US',{maximumSignificantDigits:5});
const cut=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
const text=(x,y,t,size=15,color='#284644',anchor='start',weight=550)=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+color+'">'+E(t)+'</text>';
const line=(x,y,a,b,color,width=1,extra='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
const number=v=>String(v??'').trim()!==''&&Number.isFinite(+v);
export function buildGrowing(rows,{time,value,event,threshold=.5,sharp=1.5,sum=false,nba=false}){
  if(!value||time===value)throw Error('Choose a measurement different from the time column.');
  if(!number(threshold)||!number(sharp)||+threshold<0||+sharp<=+threshold)throw Error('Use a nonnegative change threshold and a larger sharp rise threshold.');
  const grouped=new Map();
  let type,skipped=0;
  rows.forEach((row,i)=>{
    const parsed=time?parseStep(row[time]):['number',i+1];
    if(!parsed||!number(row[value])){skipped++;return}
    const [unit,x]=parsed;
    if(type&&type!==unit)throw Error('Use one time format, such as seasons, years or dates.');
    type=unit;
    const step=grouped.get(x)||{x,name:time?String(row[time]).trim():'Row '+x,amount:0,n:0,notes:new Set()};
    step.amount+=+row[value];step.n++;
    if(event&&String(row[event]??'').trim())step.notes.add(String(row[event]).trim());
    grouped.set(x,step);
  });
  if(!grouped.size)throw Error('No usable points. Choose numeric measurements and a valid time column or file order.');
  if(grouped.size>3000)throw Error('Filter to 3,000 time steps or fewer, or group by a larger time unit.');
  const is3pa=/^(3pa|fg3a)/i.test(value);
  const seasons=type==='season'||(is3pa&&/^(season|year)$/i.test(time));
  const steps=[...grouped.values()].sort((a,b)=>a.x-b.x);
  let lo=0,hi=0;
  for(const s of steps){
    s.v=s.amount/(sum?1:s.n);
    if(!Number.isFinite(s.v))throw Error('Values exceed the chart range.');
    if(seasons&&s.x>=1000&&s.x<10000)s.name=season(s.x);
    s.low=lo=Math.min(lo,s.v);s.high=hi=Math.max(hi,s.v);
  }
  const first=steps[0].x,span=steps.at(-1).x-first;
  const initial=seasons||/^(year|season)$/i.test(time)?5:steps[Math.min(5,steps.length-1)].x-first||1;
  const show=n=>is3pa?n.toFixed(1):num(n);
  const heading=nba?'3-point attempts per team per game':(sum?'Total ':'Average ')+value+' by '+(time||'row');
  const scaleFloor=is3pa?5:Math.max(Math.abs(steps[0].v),Math.abs(steps[1]?.v||0))||1;
  // Measure once per series. Headless SVG consumers may have no canvas.
  const ctx=globalThis.document?.createElement('canvas').getContext?.('2d');
  if(ctx)ctx.font='650 14px system-ui, sans-serif';
  const annotations=steps.filter(s=>s.notes.size).map(step=>{
    const name=cut([...step.notes].join(' · '),32);
    const width=Math.ceil(ctx?ctx.measureText(name).width:name.length*7.8)+4;
    return {x:step.x,name,width};
  });
  function render(position,{title,caption,filter}={}){
    const p=Math.max(0,Math.min(position,steps.length-1)),i=Math.floor(p),a=steps[i],b=steps[i+1]||a;
    const f=p-i,x=a.x+(b.x-a.x)*f,v=a.v+(b.v-a.v)*f;
    const xmax=Math.max(x-first,Math.min(initial,span||initial));
    const L=79,R=787,T=annotations.length?208:122,B=477;
    const bottom=Math.min(a.low,v)*1.1,top=Math.max(a.high,v,bottom===0?scaleFloor:0)*1.15;
    const X=k=>L+(R-L)*(k-first)/xmax,Y=n=>B-(B-T)*(n-bottom)/(top-bottom);
    const label=cut(a.name,16)+' · '+show(a.v);
    let s='<rect width="840" height="600" fill="white"/>'+text(24,37,cut(title||heading,40),(title||heading).length>32?19:22,'#153c39','start',800)+
      text(815,37,cut(label,26),label.length>18?16:20,'#153c39','end',800);
    const keys=['Sharp rise > '+sharp,'Rise > '+threshold,'Within ±'+threshold,'Drop > '+threshold];
    keys.forEach((key,j)=>{const k=26+j*201;s+=line(k,71,k+22,71,colors[j],5)+text(k+30,76,key,14)});
    const rough=(top-bottom)/5,unit=10**Math.floor(Math.log10(rough));
    const tick=unit*([1,2,2.5,5,10].find(t=>t>=rough/unit)||10);
    for(let n=Math.ceil(bottom/tick),limit=0;n*tick<=top&&limit<10;n++,limit++){
      const y=Y(n*tick);
      s+=line(L,y,R,y,n===0?'#9fb9b6':'#dfebe9')+text(L-10,y+5,num(n*tick),13,'#526d69','end');
    }
    let prev=-Infinity;
    for(const step of steps){
      const px=X(step.x);
      if(px>R+1)break;
      if(px-prev<112)continue;
      s+=text(px,B+25,cut(step.name,13),13,'#526d69','middle');prev=px;
    }
    // Keep labels separate from the growing curve. Reserve three lanes and
    // prioritize recent milestones when several annotations are close.
    const lanes=[[],[],[]];
    let labels='';
    for(let j=annotations.length-1;j>=0;j--){
      const step=annotations[j];if(step.x>x)continue;
      const px=X(step.x),{name,width}=step;
      // Prefer the right as soon as the full label fits, then try the left.
      let lane,right;
      for(right of [true,false]){
        const left=right?px+6:px-6-width;
        if(left<14||left+width>825)continue;
        lane=[j%3,(j+1)%3,(j+2)%3].find(k=>lanes[k].every(([l,r])=>left>r+6||left+width+6<l));
        if(lane!=null){lanes[lane].push([left,left+width]);break}
      }
      if(lane==null)continue;
      const y=115+lane*30;
      s+=line(px,y+6,px,B,'#9bb8b3',1.3,'stroke-dasharray="4 5"');
      labels+='<g stroke="white" stroke-width="4" paint-order="stroke">'+text(px+(right?6:-6),y,name,14,'#214945',right?'start':'end',650)+'</g>';
    }
    s+=labels;
    for(let k=0;k<=i&&k<steps.length-1;k++){
      const start=steps[k],end=steps[k+1],delta=end.v-start.v;
      const color=colors[delta>+sharp?0:delta>+threshold?1:delta< -threshold?3:2];
      s+=line(X(start.x),Y(start.v),X(k===i?x:end.x),Y(k===i?v:end.v),color,4.7,'stroke-linecap="round"');
    }
    s+='<circle cx="'+X(x)+'" cy="'+Y(v)+'" r="12" fill="#0d8b7a" opacity=".18"/><circle cx="'+X(x)+'" cy="'+Y(v)+'" r="6.5" fill="#123932" stroke="white" stroke-width="2"/>';
    const detail=[nba?'NBA regular season · Basketball-Reference (supplied series)':heading,filter].filter(Boolean).join(' · ');
    s+=text(420,548,cut(caption||detail,89),15,'#284644','middle')+
      text(420,578,cut([caption&&detail,skipped&&skipped+(skipped===1?' row skipped':' rows skipped')].filter(Boolean).join(' · '),98),13,'#607971','middle');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" role="img" aria-label="'+E((title||heading)+' · '+label)+'" font-family="system-ui,sans-serif">'+s+'</svg>';
  }
  return {steps,render};
}
