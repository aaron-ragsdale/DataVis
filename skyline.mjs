// The same projection runs in the built-in studio and the editable sandbox.
export function skyline(rows,key){
  const selected=rows.slice(0,144);
  const values=selected.map(row=>row[key]!=null&&String(row[key]).trim()!==''&&Number.isFinite(+row[key])?+row[key]:null);
  const valid=values.filter(v=>v!==null);
  if(!valid.length)throw Error('Select a numeric column with values in the first 144 rows.');
  const min=Math.min(0,...valid),max=Math.max(...valid),span=max-min||1;
  const n=Math.ceil(Math.sqrt(values.length)),size=354/n;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:3});
  const bars=values.map((v,i)=>({v,i,x:(i%n-(n-1)/2)*size,z:(Math.floor(i/n)-(n-1)/2)*size}));
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const poly=(points,color)=>'<polygon points="'+points.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')+'" fill="'+color+'"/>';
  return function draw(seconds,{yaw=32,tilt=30,spin=true,title='',caption='',filter=''}={}){
    const angle=yaw*Math.PI/180+(spin?seconds*.20:0),c=Math.cos(angle),s=Math.sin(angle);
    const depth=(x,z)=>x*s+z*c,slant=Math.sin(tilt*Math.PI/180);
    const project=(x,z,h)=>[415+x*c-z*s,380+depth(x,z)*slant*.83-h];
    const plane=(x,z,h,w)=>corners.map(([a,b])=>project(x+a*w,z+b*w,h));
    let body=poly(plane(0,0,0,182),'#e2f3f2');
    for(const {x,z,v,i} of [...bars].sort((a,b)=>depth(a.x,a.z)-depth(b.x,b.z))){
      const base=plane(x,z,0,size*.39);
      if(v===null){body+=poly(base,'#c1d0d4');continue}
      const ratio=(v-min)/span,p=Math.min(1,Math.max(0,(seconds-i*.012)/.8));
      const top=plane(x,z,146*ratio*(1-(1-p)**3),size*.39);
      const light=25+ratio*30;
      body+='<g data-tip="Row '+(i+1)+' · '+escape(key)+' '+escape(fmt(v))+'">';
      for(const j of [0,1,2,3].sort((a,b)=>base[a][1]+base[(a+1)%4][1]-base[b][1]-base[(b+1)%4][1])){
        const k=(j+1)%4;
        body+=poly([base[j],base[k],top[k],top[j]],'hsl(170,70%,'+(light-(j%2?12:4))+'%)');
      }
      body+=poly(top,'hsl(170,70%,'+(light+10)+'%)')+'</g>';
    }
    const label=(x,y,text,size,color='#242043',anchor='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-weight="600" font-size="'+size+'" fill="'+color+'">'+escape(text)+'</text>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" role="img" aria-label="3D skyline of '+escape(key)+'" font-family="system-ui,sans-serif"><rect width="840" height="600" fill="white"/>'+
      label(24,36,(title||'3D data skyline').slice(0,34),24)+label(24,64,'Height · '+key.slice(0,38),17,'#08796b')+
      label(816,36,valid.length+' bars',21,'#08796b','end')+label(816,64,'Scale '+fmt(min)+' to '+fmt(max),16,'#504c6e','end')+
      body+label(420,546,(caption||'One column per row · File order').slice(0,78),17,'#242043','middle')+
      label(420,577,['First '+selected.length+' of '+rows.length+' filtered rows',valid.length<selected.length?'Gray = missing':'',filter].filter(Boolean).join(' · ').slice(0,92),14,'#504c6e','middle')+'</svg>';
  };
}
export const starter=skyline.toString()+`

const key = Object.keys(data[0] || {}).find(k =>
  data.slice(0,144).every(r => r[k] != null && String(r[k]).trim() && isFinite(+r[k])))
if (!key) throw Error('Choose a numeric column')
const draw = skyline(data, key)
let yaw = 32, drag = null, start, last
root.style.touchAction = 'none'
root.onpointerdown = e => { drag = e.clientX; root.setPointerCapture(e.pointerId) }
root.onpointermove = e => {
  if (drag === null) return
  yaw += (e.clientX-drag)*.4
  drag = e.clientX
}
root.onpointerup = root.onpointercancel = root.onlostpointercapture = () => drag = null
function frame(t) {
  start ??= t
  if (drag === null) yaw += (t-(last ?? t))*.01
  last = t
  root.innerHTML = draw((t-start)/1000, {yaw, spin:false})
  if (root.isConnected) requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
`;
