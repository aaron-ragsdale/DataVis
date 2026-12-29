import {escapeXML as E} from './charts.mjs?v=17';

export const sliceModes={pie:'3D pie',donut:'3D donut'};
const colors=['#7146cf','#0ca88b','#f39a32','#3185dc','#e34c7a','#27b5d0','#a24caf','#68718f'];
const fmt=n=>n.toLocaleString('en-US',{maximumSignificantDigits:6});
const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
const text=(x,y,s,size,fill='#2b244e',weight=650,anchor='start')=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+fill+'">'+E(s)+'</text>';
const rect=(x,y,w,h,color,r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>';
const tau=2*Math.PI;
const transitionStart=.66;
export const sliceIndex=p=>Math.floor(p+(1-transitionStart)/2);
const point=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)].map(v=>+v.toFixed(4)).join(' ');
function wedge(a,b,outer,inner){
  const arc=(r,x,y,sweep)=>'A'+r+' '+r+' 0 '+(Math.abs(y-x)>Math.PI?1:0)+' '+sweep+' '+point(r,y);
  const edge=(r,x,y,sweep)=>Math.abs(y-x)>=tau-1e-10?
    arc(r,x,(x+y)/2,sweep)+arc(r,(x+y)/2,y,sweep):arc(r,x,y,sweep);
  return 'M'+point(outer,a)+edge(outer,a,b,1)+(inner?'L'+point(inner,b)+edge(inner,b,a,0):'L0 0')+'Z';
}
// Orthographic projection. Only the near half of the outside wall and the
// far half of a donut's inside wall face the viewer.
function walls(start,end,r,depth,inside){
  const offset=inside?-Math.PI/2:Math.PI/2;
  let path='';
  for(let k=Math.floor((start-offset)/tau);offset+k*tau<end;k++){
    const a=Math.max(start,offset+k*tau),b=Math.min(end,offset+k*tau+Math.PI);
    if(b-a<1e-8)continue;
    const base=t=>[r*Math.sin(t),depth-r*Math.cos(t)].map(v=>+v.toFixed(4)).join(' ');
    path+='M'+point(r,a)+'A'+r+' '+r+' 0 0 1 '+point(r,b)+'L'+base(b)+'A'+r+' '+r+' 0 0 0 '+base(a)+'Z';
  }
  return path;
}
const shade=(hex,factor)=>'#'+hex.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*factor).toString(16).padStart(2,'0')).join('');
function extrude(steps,ring,i,next,group,yaw,tilt){
  const elevation=Math.max(25,Math.min(60,tilt))*Math.PI/180;
  const flatten=Math.sin(elevation),height=Math.cos(elevation);
  const mid=steps[i].mid+next*((steps[i+1]?.mid??steps[i].mid)-steps[i].mid);
  const angle=Math.PI-mid+yaw*Math.PI/180;
  const cx=234,cy=307,inner=ring?92:0;
  let scene='<g data-projection="3d">';
  // A soft contact shadow stays on the table as each wedge rises.
  for(let k=0;k<8;k++){
    scene+='<ellipse cx="'+cx+'" cy="'+(cy+height*58)+'" rx="'+(182+k*3)+'" ry="'+(182*flatten+2*k)+'" fill="#28204a" opacity=".022"/>';
  }
  const parts=steps.map((d,j)=>({
    d,j,m:d.mid+angle,lift:steps.length===1?0:j===i?1-next:j===i+1?next:0
  })).sort((a,b)=>a.lift-b.lift||Math.cos(b.m)-Math.cos(a.m));
  for(const {d,j,m,lift} of parts){
    const a=d.start+angle,b=d.end+angle,outer=181+9*lift;
    const dx=Math.sin(m)*lift*23,dy=-Math.cos(m)*lift*23;
    const z=height*lift*55,depth=(height*46+z*.34)/flatten;
    const x=cx+dx,y=cy+dy*flatten-z;
    const transform='translate('+x+' '+y+') scale(1 '+flatten+')';
    const face=(path,color)=>path?'<path d="'+path+'" fill="'+color+'"/>':'';
    const side=t=>'M'+point(inner,t)+'L'+point(outer,t)+'v'+depth+'l'+
      ((inner-outer)*Math.sin(t))+' '+((outer-inner)*Math.cos(t))+'Z';
    let surfaces='';
    if(inner)surfaces+=face(walls(a,b,inner,depth,true),shade(d.color,.51));
    if(steps.length>1){
      if(Math.sin(a)<0)surfaces+=face(side(a),shade(d.color,.64));
      if(Math.sin(b)>0)surfaces+=face(side(b),shade(d.color,.76));
    }
    surfaces+=face(walls(a,b,outer,depth,false),shade(d.color,.72));
    const top=wedge(a,b,outer,inner);
    surfaces+='<path d="'+top+'" fill="'+d.color+'" stroke="white" stroke-linejoin="round" stroke-width="2.4"/>';
    surfaces+='<path d="'+top+'" fill="white" fill-opacity="'+(.19*(1-lift))+'"/>';
    const r=ring?137:120;
    const label=d.end-d.start>=.53&&lift>.5?
      '<g transform="translate('+(x+r*Math.sin(m))+' '+(y-r*Math.cos(m)*flatten)+')">'+
      rect(-29,-13,58,26,'white',13)+text(0,5,d.pct,14,'#2b244e',750,'middle')+'</g>':'';
    if(lift>0&&Math.cos(m)<0){
      const base='translate('+x+' '+(cy+dy*flatten+height*41)+') scale(1 '+flatten+')';
      scene+='<path d="'+top+'" transform="'+base+'" fill="#2b244e" fill-opacity="'+(.11*lift*-Math.cos(m))+'" pointer-events="none"/>';
    }
    scene+=group(j,'<g transform="'+transform+'">'+surfaces+'</g>'+label);
  }
  return scene+'</g>';
}
export function buildSlices(rows,{kind,category,value='',mean=false,names=new Map()}){
  const grouped=new Map(),counts=new Map();
  let skipped=0;
  for(const row of rows){
    const label=String(row[category]??'').trim()||'(blank)';
    const v=value?row[value]:1;
    if(!String(v??'').trim()||!Number.isFinite(+v)){skipped++;continue}
    if(+v<0)throw Error('Choose a nonnegative measure or count rows. Pie slices cannot show negative values.');
    counts.set(label,(counts.get(label)||0)+1);
    grouped.set(label,(grouped.get(label)||0)+Number(v));
  }
  if(mean&&value)for(const [k,n] of grouped)grouped.set(k,n/counts.get(k));
  let entries=[...grouped].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((s,[,n])=>s+n,0);
  if(!Number.isFinite(total)||!total)throw Error('No positive values to show. Check your filters or count rows.');
  let note=skipped?skipped+' unusable rows skipped':'';
  if(entries.length>8){
    let other='Other';
    while(grouped.has(other))other+=' (combined)';
    const rest=entries.splice(7);
    entries.push([other,rest.reduce((s,[,n])=>s+n,0)]);
    note=[note,rest.length+' smaller categories grouped as '+other].filter(Boolean).join(' · ');
  }
  let angle=0;
  const steps=entries.map(([name,n],i)=>{
    const start=angle;
    angle+=tau*(n/total);
    const share=100*(n/total);
    return {name,n,start,end:angle,mid:(start+angle)/2,color:colors[i],
      pct:share<.1?'<0.1%':Number(share.toFixed(1))+'%'};
  });
  const alias=s=>names.get(s.name)||s.name;
  const ring=kind==='donut';
  const description=(value?(mean?'Average ':'Total ')+value:'Row count')+' by '+category.replaceAll('_',' ');
  function render(p,{title,caption,filter,flat=false,sliceYaw=-22,sliceTilt=38}={}){
    const last=steps.length-1;
    p=Math.min(last,Math.max(0,p));
    const i=Math.floor(p),u=Math.max(0,(p-i-transitionStart)/(1-transitionStart)),next=u*u*(3-2*u);
    const active=sliceIndex(p);
    const focus=steps[active],label=alias(focus);
    let s=rect(0,0,840,600,'white',0)+text(28,40,short(title||description,45),24,'#2b244e',800)+
      text(812,39,'Slice '+(active+1)+' of '+steps.length,17,'#6841be',700,'end')+
      text(28,69,short((title?description+' · ':'')+(mean&&value?'Sum of averages  ':'Total  ')+fmt(total),86),16,'#635f7c')+
      rect(28,86,784,5,'#eee9fc')+rect(28,86,784*(p+1)/steps.length,5,focus.color);
    const cx=238,cy=316;
    const tip=d=>alias(d)+' · '+fmt(d.n)+' · '+d.pct;
    const group=(j,content)=>'<g data-slice="'+j+'" data-tip="'+E(tip(steps[j]))+'" style="cursor:pointer"><title>'+E(tip(steps[j]))+'</title>'+content+'</g>';
    if(!flat)s+=extrude(steps,ring,i,next,group,sliceYaw,sliceTilt);
    else{
      steps.forEach((d,j)=>{
        const amount=steps.length===1?0:j===i?1-next:j===i+1?next:0;
        const dx=Math.sin(d.mid)*amount*17,dy=-Math.cos(d.mid)*amount*17;
        const shape='<path transform="translate('+(cx+dx)+' '+(cy+dy)+')" d="'+wedge(d.start,d.end,174+amount*14,ring?94:0)+'" fill="'+d.color+'" opacity="'+(steps.length===1?1:.62+.38*amount)+'" stroke="white" stroke-width="3"/>';
        const radius=(ring?136:112)+amount*24;
        const tag=d.n/total>=.075?text(cx+radius*Math.sin(d.mid),cy-radius*Math.cos(d.mid)+6,d.pct,17,'#171631',800,'middle'):'';
        s+=group(j,shape+(tag?'<g stroke="white" stroke-width="4" paint-order="stroke" stroke-linejoin="round">'+tag+'</g>':''));
      });
      if(ring)s+=text(cx,cy-9,'Share',16,'#645c7c',600,'middle')+text(cx,cy+31,focus.pct,36,'#2b244e',800,'middle');
    }
    s+=rect(465,118,348,126,'#f6f4ff',16)+rect(481,138,7,25,focus.color,4)+
      text(500,158,short(label,24),label.length>17?18:23,'#2b244e',800)+
      text(482,207,short(fmt(focus.n),16),fmt(focus.n).length>9?19:33,'#2b244e',800)+
      text(795,207,focus.pct,26,'#4d318a',750,'end')+
      text(482,231,short(value||'Rows',27),14,'#675f7e')+text(795,231,'of total',14,'#675f7e',600,'end');
    steps.forEach((d,j)=>{
      const y=276+34*j;
      s+=group(j,rect(465,y-22,348,32,j===active?'#ede8ff':'white',8)+rect(480,y-13,13,13,d.color,4)+
        text(505,y,short(alias(d),flat?21:15),15,'#31284c',j===active?800:500)+
        text(flat?796:730,y,short(fmt(d.n),flat?14:10),15,'#31284c',700,'end')+
        (flat?'':text(796,y,d.pct,14,'#514876',650,'end')));
    });
    s+=text(420,561,short(caption||note,84),16,'#3d3262',650,'middle')+
      text(420,585,short([caption&&note,filter].filter(Boolean).join(' · '),96),13,'#67617c',550,'middle');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" role="group" aria-label="'+E((title||description)+' · '+tip(focus))+'" font-family="system-ui,sans-serif">'+s+'</svg>';
  }
  return {steps,render,note};
}
