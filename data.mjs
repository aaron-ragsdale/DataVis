export function parse(raw,name){
  raw=raw.replace(/^\uFEFF/,'');
  let rows;
  if(/\.json$/i.test(name)){
    let data=JSON.parse(raw);
    if(Array.isArray(data?.rounds)&&data.rounds.some(r=>r?.events?.some?.(e=>e&&'target_x' in e&&'reaction_ms' in e))){
      data=data.rounds.flatMap(r=>Array.isArray(r.events)?r.events.map(e=>({...e,round:r.round,game_mode:e.game_mode??r.mode,aborted:!!r.aborted})):[]);
    }
    if(!Array.isArray(data)||!data.length||data.some(r=>!r||Array.isArray(r)||typeof r!=='object'||Object.values(r).some(v=>v!==null&&typeof v==='object')))throw Error('Choose a JSON array of flat records.');
    const keys=[...new Set(data.flatMap(Object.keys))];
    if(!keys.length||keys.length>250||keys.some(k=>!k.trim()))throw Error('Use 1–250 named fields.');
    rows=data.map(r=>Object.fromEntries(keys.map(k=>[k,Object.hasOwn(r,k)?r[k]:''])));
  }else{
    const sep=/\.tsv$/i.test(name)?'\t':',',records=[];
    let line=[],field='',quoted=false;
    for(let i=0;i<=raw.length;i++){
      const c=raw[i]??'\n';
      if(c==='"'){
        if(quoted&&raw[i+1]==='"'){field+='"';i++}else quoted=!quoted;
      }else if(!quoted&&(c===sep||c==='\r'||c==='\n')){
        line.push(field.trim());field='';
        if(c!==sep){if(line.some(Boolean))records.push(line);line=[]}
      }else field+=c;
    }
    if(quoted)throw Error('Unclosed CSV quote.');
    const cols=records.shift();
    if(!cols?.length||cols.length>250||cols.some(c=>!c)||new Set(cols).size!==cols.length)throw Error('Use 1–250 unique column headers.');
    rows=records.map((r,i)=>{
      if(r.length!==cols.length)throw Error('Column count mismatch in record '+(i+1));
      return Object.fromEntries(cols.map((c,j)=>[c,r[j]]));
    });
  }
  if(!rows.length||rows.length>100000)throw Error('Choose a file with 1–100,000 data rows.');
  return rows;
}
export function sample(name){
  let seed=847;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const around=(m,d)=>+Math.max(.01,Math.min(.99,m+d*(rand()+rand()+rand()-1.5))).toFixed(3);
  if(name==='Performance')return Array.from({length:10},(_,i)=>{
    const open=50+Math.round(rand()*25),close=45+Math.round(rand()*45);
    return {category:'Week '+(i+1),score:close,defense:Math.round(35+rand()*55),passing:Math.round(35+rand()*55),
      target:75,change:close-open,open,close,low:Math.min(open,close)-5,high:Math.max(open,close)+7,
      start:'2026-01-'+String(i*2+1).padStart(2,'0'),end:'2026-01-'+String(i*2+6).padStart(2,'0'),
      shot:i%2,assist:Math.floor(i/2)%2,rebound:Math.floor(i/4)%2};
  });
  return Array.from({length:360},(_,i)=>{
    const team=['North','South'][i%2],player=['Avery','Blair','Casey','Devon','Eli','Finn'][i%6];
    if(name==='Basketball'){
      const rim=rand()<.43,angle=(rand()-.5)*2.8;
      return {player,game:1+Math.floor(i/60),quarter:1+Math.floor(i%60/15),x:around(rim?.15:.105+.49*Math.cos(angle),.11),y:around(rim?.5:.5+.49*Math.sin(angle),.12),result:rand()<(rim?.67:.38)?'Made':'Miss',points:rim?2:3,team};
    }
    if(name==='Football'){
      const play_type=['Rush','Pass','Screen','Option','Pass'][i%5];
      const x=around(.51,.33),y=around(.5,.45),yards=Math.round(34*rand()-9);
      const pass=play_type==='Pass'||play_type==='Screen';
      const end_x=pass?Math.min(.99,Math.max(.01,x+yards/120)):'';
      const end_y=pass?Math.min(.99,Math.max(.01,y+.28*Math.sin(i*1.7))):'';
      return {game:1+Math.floor(i/60),quarter:1+Math.floor(i%60/15),play_type,x,y,yards,team,end_x,end_y,completion:pass?(i%3?'Complete':'Incomplete'):''};
    }
    if(name==='Soccer')return {player,game:1+Math.floor(i/60),half:1+Math.floor(i%60/30),x:around(i%2?.78:.22,.25),y:around(.5,.4),team,action:rand()<.4?'Shot':'Pass'};
    if(name==='Training')return {player,week:i+1,score:Math.round(60+20*Math.sin(i/18)+rand()*15),team,notes:['steady pace strong finish','quick steps good pace','steady recovery','strong start steady pace'][i%4]};
    return {match:1+Math.floor(i/60),set:1+Math.floor(i%60/20),rally:1+Math.floor(i/10),stroke:['Serve','Forehand','Backhand','Volley','Serve','Forehand'][i%6],x:around(i%2?.85:.15,.135),y:around(rand()<.55?.3:.7,.185),speed:Math.round(70+rand()*115),result:i%10===9?'Winner':'Returned',player:['Avery','Blair','Casey','Devon','Eli','Finn'][Math.floor(i/60)%3*2+i%2]};
  });
}
