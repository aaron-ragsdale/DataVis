import {infer} from './charts.mjs';
export const types={
  table:['Tables','CSV, TSV, JSON','.csv,.tsv,.json'],
  text:['Text','TXT, Markdown','.txt,.md'],
  image:['Pictures','JPG, PNG, WebP','.jpg,.jpeg,.png,.webp,.gif,.bmp'],
  audio:['Audio','MP3, WAV, M4A','.mp3,.wav,.m4a,.ogg,.aac,.flac'],
  video:['Video','MP4, MOV, WebM','.mp4,.mov,.webm,.m4v']
};
export function detectFile(name){
  const ext='.'+name.split('.').pop().toLowerCase();
  for(const [id,entry] of Object.entries(types))if(entry[2].split(',').includes(ext))return id;
  throw Error('Choose a table, text file, picture, audio recording or video.');
}
export function suggest(rows,type='table',sample=''){
  const subset=rows.slice(0,500),cols=Object.keys(rows[0]),has=re=>cols.find(c=>re.test(c.replace(/[_ -]/g,'')));
  const numbers=[],labels=[],flags=[],sentences=[];
  for(const c of cols){
    const vals=subset.map(r=>String(r[c]??'').trim()).filter(Boolean);
    if(!vals.length)continue;
    if(vals.every(v=>/^(1|0|yes|no|true|false)$/i.test(v)))flags.push(c);
    if(vals.filter(v=>Number.isFinite(Number(v))).length>=vals.length*.85)numbers.push(c);
    else {
      labels.push(c);
      if(vals.some(v=>v.split(/\s+/).length>3))sentences.push(c);
    }
  }
  const mappings=infer(subset),ids=[];
  const add=(...a)=>a.forEach(id=>{if(!ids.includes(id))ids.push(id)});
  const category=has(/^(category|label|player|team|name|stroke|type|playtype|task|week|date)$/i)||labels[0]||cols[0];
  const text=has(/^(text|comment|description|notes|transcript|words)$/i)||sentences[0];
  const x=has(/^(x|startx|ballx|landingx|shotx|locx|servex|bouncex|xcoordinate|xcoord|xposition|lon|longitude)$/i);
  const y=has(/^(y|starty|bally|landingy|shoty|locy|servey|bouncey|ycoordinate|ycoord|yposition|lat|latitude)$/i);
  const xy=numbers.includes(x)&&numbers.includes(y);
  const time=has(/^(time|seconds|timeMs|elapsed|frame|week|year|day|index|sample|minute)$/i);
  const sport=sample||(
    has(/tennis|stroke|serve|rally|bouncex/i)?'Tennis':
    has(/basket|shot|points|hoop|made/i)?'Basketball':
    has(/yard|down|football|playtype/i)?'Football':
    has(/soccer|pitch|goal/i)?'Soccer':'');
  const series=numbers.filter(c=>c!==category);
  const first=type==='image'?['bar','donut','treemap','histogram']:type==='text'?['cloud','bar','horizontal','pictogram']:
    type==='audio'||type==='video'?['line','area','histogram','scatter']:[];
  add(...first);
  if(sample==='Performance')add('multiLine','groupBar','radar','combo','cards','correlation','gantt','waterfall','venn','candle');
  if(sample==='Training')add('bar','line','cloud');
  if(xy){
    if(sport==='Tennis')add('tennisHeat','tennis','serve');
    if(sport==='Basketball'){add('basketball','basketHeat');if(mappings.made)add('zones')}
    if(sport==='Football')add('football','fieldHeat');
    if(sport==='Soccer')add('soccer','pitchHeat');
    add('heat','scatter');
  }
  if(sport==='Football'&&has(/yard/i))add('yards');
  const start=has(/^(start|startdate|starttime)$/i),end=has(/^(end|finish|enddate|endtime)$/i);
  if(start&&end){mappings.start=start;mappings.end=end;add('gantt')}
  if(text)add('cloud');
  if(time&&numbers.includes(time)&&numbers.length>=2){
    mappings.x=time;mappings.y=numbers.find(f=>f!==time);
    if(!xy)add('line','area');
  }
  if(series.length>=2&&labels.length&&type==='table')add('groupBar','multiLine');
  if(numbers.length===1&&!labels.length)add('histogram','cards');
  if((labels.length||flags.length)&&!['video','audio'].includes(type))add('bar','pie','donut','horizontal');
  if(numbers.length>=2)add('scatter','correlation');
  if(new Set(subset.map(r=>r[mappings.x])).size>1&&numbers.length>=2)add('trend');
  if(numbers.length>=3)add('bubble');
  if(numbers.length)add('histogram','cards');
  if(numbers.length&&labels.length)add('box');
  if(flags.length>=2)add('venn');
  if(!numbers.length&&!labels.length)add('profile');
  if(xy){mappings.x=x;mappings.y=y}
  else if(numbers.length>1&&(!numbers.includes(mappings.x)||!numbers.includes(mappings.y))){
    mappings.x=numbers[0];mappings.y=numbers[1];
  }
  if(!numbers.includes(mappings.value))mappings.value=numbers[0]||category;
  if(!numbers.length)mappings.metric='count';
  if(text)mappings.text=text;else if(labels.length)mappings.text=labels[0];
  mappings.category=category;
  if(type==='audio'||type==='video'){
    mappings.x='seconds';mappings.y=type==='audio'?'volume':'brightness';mappings.value=mappings.y;
  }
  if(type==='image'){mappings.category='color';mappings.value='brightness'}
  const info={image:'Colors from a small copy of your picture',text:'One row for each word',audio:'Average sound energy in short time windows',video:'Brightness and motion at up to 40 points in your clip'};
  const reason=info[type]||(xy?'Found positions in '+x+' and '+y:(numbers.length+' number column'+(numbers.length===1?'':'s')+' · '+labels.length+' other column'+(labels.length===1?'':'s')));
  return {ids:[...new Set([...ids.slice(0,6),'number','profile'])],mappings,reason,numbers,flags};
}
export function words(raw){
  const tokens=raw.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[];
  if(!tokens.length||tokens.length>100000)throw Error('Pick a text with 1 to 100,000 words.');
  return tokens.map(word=>({word,length:[...word].length}));
}
function pixels(source,width,height){
  const canvas=document.createElement('canvas');
  const ratio=Math.min(1,160/width,160/height);
  canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  return ctx.getImageData(0,0,canvas.width,canvas.height).data;
}
function color(r,g,b){
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
  if(hi<36)return 'Black';
  if(d<26)return lo>215?'White':'Gray';
  const h=((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)+6)%6*60;
  return h<15||h>=345?'Red':h<45?'Orange':h<70?'Yellow':h<165?'Green':h<195?'Cyan':h<255?'Blue':h<295?'Purple':'Pink';
}
export function picture(data){
  const rows=[];
  for(let i=0;i<data.length;i+=4){
    const [r,g,b,a]=data.subarray(i,i+4);
    if(a>0)rows.push({color:color(r,g,b),red:r,green:g,blue:b,brightness:Math.round(.2126*r+.7152*g+.0722*b)});
  }
  if(!rows.length)throw Error('This picture is fully transparent.');
  return rows;
}
export function volume(buffer){
  const rows=[],stride=Math.max(1,Math.ceil(buffer.length/400));
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  for(let i=0;i<buffer.length;i+=stride){
    let energy=0;
    const end=Math.min(i+stride,buffer.length);
    for(const ch of channels)for(let j=i;j<end;j++)energy+=ch[j]*ch[j];
    rows.push({seconds:i/buffer.sampleRate,volume:Math.sqrt(energy/((end-i)*channels.length))});
  }
  return rows;
}
function wait(el,event,action){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(fail,10000);
    function clear(){clearTimeout(timer);el.removeEventListener(event,done);el.removeEventListener('error',fail)}
    function done(){clear();resolve()}
    function fail(){clear();reject(Error('Could not read the clip. Try a short MP4 or WebM.'))}
    el.addEventListener(event,done);el.addEventListener('error',fail);action();
  });
}
async function videoRows(url){
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
  try{
    await wait(v,'loadeddata',()=>v.src=url);
    if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('Choose a clip with a known duration.');
    const n=Math.min(40,Math.max(2,Math.ceil(v.duration*3))),rows=[];
    let prev;
    for(let j=0;j<n;j++){
      const seconds=v.duration*(j+.5)/n;
      await wait(v,'seeked',()=>v.currentTime=seconds);
      const d=pixels(v,v.videoWidth,v.videoHeight);
      let light=0,change=0;
      for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++){
        light+=d[i+c];if(prev)change+=Math.abs(d[i+c]-prev[i+c]);
      }
      const size=d.length*.75;
      rows.push({seconds,brightness:light/size,motion:prev?change/size:null});prev=d;
    }
    return rows;
  }finally{v.removeAttribute('src');v.load()}
}
export async function readMedia(file,type){
  if(type==='text')return words(await file.text());
  if(type==='audio'){
    const ctx=new OfflineAudioContext(1,1,22050);
    return volume(await ctx.decodeAudioData(await file.arrayBuffer()));
  }
  const url=URL.createObjectURL(file);
  try{
    if(type==='video')return await videoRows(url);
    const img=new Image();img.src=url;await img.decode();
    return picture(pixels(img,img.naturalWidth,img.naturalHeight));
  }finally{URL.revokeObjectURL(url)}
}
