// The score sheet keeps game, team and player identities separate. Never sum percentages.
const str=v=>String(v??'').trim();
const clean=v=>str(v).toLowerCase().replace(/[ #_/-]/g,'');
const num=v=>str(v)&&Number.isFinite(+v)?+v:null;
const group=(rows,key)=>{
  const groups=new Map();
  for(const row of rows){
    const id=key(row);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(row);
  }
  return groups;
};
export const sports=['Basketball','Football','Soccer','Tennis','Other'];
export const templates={
  Basketball:['game','quarter','team','player','makes','misses','points','rebounds','assists'],
  Football:['game','quarter','team','player','yards','touchdowns','points'],
  Soccer:['game','half','team','player','goals','shots','assists','saves'],
  Tennis:['match','set','player','winners','aces','double_faults','points_won'],
  Other:['game','period','team','player','points','assists']
};
export function scoreDefaults(rows,sport){
  const fields=Object.keys(rows[0]);
  const find=(...aliases)=>aliases.map(a=>fields.find(k=>clean(k)===a)).find(Boolean)||'';
  if(!sports.includes(sport))sport=find('yards','playtype','touchdowns')?'Football':find('stroke','aces','set')?'Tennis':find('goals','action','saves')?'Soccer':find('fgm','makes','misses','made','shotvalue','rebounds','points','pts')?'Basketball':'Other';
  const court=sport==='Basketball';
  const o={sport,game:find('matchid','match','gameid','game','gamenumber','gameno','session','date'),period:find('quarter','qtr','q','period','half','set','inning'),
    team:find('team','teamname','teamid','club'),player:find('player','playername','name','athlete','playerid','participant'),
    result:find('result','outcome','shotmadeflag','shotresult','makemiss','mademiss','made','success','hit'),
    points:find('points','pts','shotvalue','pointvalue','pointswon','pointsscored','totalpoints','score'),
    makes:find('makes','made','shotsmade','fgm','fieldgoalsmade'),misses:find('misses','missed','miss','shotsmissed','fgmiss'),
    attempts:find('attempts','att','fga','shotsattempted'),event:find('playtype','action','stroke','event','type')};
  const counted=o.makes&&rows.some(r=>num(r[o.makes])>1)||o.misses||o.attempts||o.makes&&o.makes!==o.result;
  o.mode=court&&o.result&&!counted?'shots':'totals';
  if(!court)o.makes=o.misses=o.attempts='';
  const excluded=new Set([o.game,o.period,o.team,o.player,o.points,o.makes,o.misses,o.attempts,o.result,o.event]);
  o.stats=fields.filter(k=>!excluded.has(k)&&!/(%|percent|pct|average|^avg|^id$|id$|^x$|^y$|^end[xy]$|^rally$|^speed$|^time$|^index$|^session$)/.test(clean(k))&&rows.slice(0,200).some(r=>num(r[k])!=null)).slice(0,10);
  return o;
}
const add=(a,b)=>a==null&&b==null?null:(a??0)+(b??0);
const sum=(rs,k)=>k?rs.reduce((s,r)=>add(s,num(r[k])),null):null;
const pct=(m,a)=>m==null||!a?null:+(100*m/a).toFixed(1);
const shot=r=>/^(made|make|hit|1|yes|true|scored|success)$/.test(clean(r))?1:/^(miss|missed|no|false|0|failure)$/.test(clean(r))?0:null;

export function boxScores(rows,o){
  if(!rows.length)throw Error('No matching rows.');
  const {sport,game,team,player,period,points,event,result}=o;
  const shots=o.mode==='shots';
  if(shots&&!result)throw Error('Choose the make / miss column or switch to entered totals.');
  const read=(r,k)=>k?str(r[k]):'';
  const games=group(rows,r=>game?read(r,game)||'Unassigned':'1');
  const summaries=[];
  const knownShotValues=shots&&points&&sport==='Basketball'&&rows.every(r=>shot(r[result])==null||[1,2,3].includes(num(r[points])));
  for(const [id,records] of games){
    const usable=shots?records.filter(r=>shot(r[result])!=null):records;
    const excluded=records.length-usable.length;
    const events=event?[...new Set(usable.map(r=>read(r,event)).filter(Boolean))].slice(0,8):[];
    const periods=period?[...new Set(usable.map(r=>read(r,period)||'?'))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true})):[];
    const key=sport==='Soccer'?'goals':sport==='Football'?'yards':sport==='Tennis'?'winners':'';
    const stats=o.stats.filter(k=>![game,period,player,team,points,event,o.makes,o.misses,o.attempts].includes(k));
    const fallback=stats.find(k=>clean(k)===key)||stats[0];
    const highlight=sport==='Soccer'&&event&&events.some(e=>clean(e)==='shot')?'Shots':sport==='Tennis'&&event&&result?'Winners':null;
    const metric=points?'PTS':shots||o.makes?'Makes':fallback||highlight||'Events';
    const score=rs=>{
      if(!points){
        if(shots)return rs.filter(r=>shot(r[result])).length;
        if(o.makes)return sum(rs,o.makes);
        if(fallback)return sum(rs,fallback);
        if(highlight==='Shots')return rs.filter(r=>clean(r[event])==='shot').length;
        if(highlight==='Winners')return rs.filter(r=>clean(r[result])==='winner').length;
        return rs.length;
      }
      if(!shots)return sum(rs,points);
      let total=0;
      for(const row of rs)if(shot(row[result])){
        const value=num(row[points]);
        if(value==null)return null;
        total+=value;
      }
      return total;
    };
    function totals(rs){
      const v=new Map();
      if(points)v.set('PTS',score(rs));
      if(shots||o.makes||o.misses||o.attempts){
        const m=shots?rs.reduce((n,r)=>n+shot(r[result]),0):sum(rs,o.makes);
        const miss=shots?rs.length-m:sum(rs,o.misses);
        const attempts=shots?rs.length:sum(rs,o.attempts)??(m!=null&&miss!=null?m+miss:null);
        const made=m??(attempts!=null&&miss!=null?attempts-miss:null);
        const missed=miss??(attempts!=null&&made!=null?attempts-made:null);
        if([made,missed,attempts].some(n=>n!=null&&(!Number.isInteger(n)||n<0))||
          (made!=null&&missed!=null&&attempts!=null&&made+missed!==attempts))
          throw Error('Check makes, misses and attempts in game '+id+'. Counts must agree.');
        v.set('Makes',made);v.set('Misses',missed);v.set('Att',attempts);v.set('Shot %',pct(made,attempts));
        if(knownShotValues){
          const threes=rs.filter(r=>num(r[points])===3);
          v.set('3PM',threes.filter(r=>shot(r[result])).length);v.set('3PA',threes.length);
        }
      }
      if(event){
        v.set('Events',rs.length);
        for(const e of events)v.set('# '+e,rs.filter(r=>read(r,event)===e).length);
        if(sport==='Tennis'&&result)v.set('Winners',rs.filter(r=>clean(r[result])==='winner').length);
      }
      for(const field of stats)if(!v.has(field))v.set(field,sum(rs,field));
      if(!v.size)v.set('Events',rs.length);
      return v;
    }
    const teams=[];
    for(const [name,rs] of group(usable,r=>read(r,team)||(team?'Unassigned':'All players'))){
      const split=group(rs,r=>read(r,period)||'?');
      const people=player?[...group(rs,r=>read(r,player)||'Unassigned')].map(([name,a])=>({name,values:totals(a)})):[];
      teams.push({name,people,values:totals(rs),total:score(rs),byPeriod:periods.map(p=>split.has(p)?score(split.get(p)):null)});
    }
    const columns=[...(teams[0]?.values.keys()||[])].filter(k=>teams.some(t=>t.values.get(k)!=null||t.people.some(p=>p.values.get(k)!=null)));
    summaries.push({id,teams,columns,periods,metric,excluded,missingPoints:shots&&points&&usable.some(r=>shot(r[result])&&num(r[points])==null),used:usable.length,sport,period,game,shots,points,player,team});
  }
  return summaries;
}

export function scoreRows(games){
  const stats=[...new Set(games.flatMap(g=>g.columns))];
  return games.flatMap(g=>g.teams.flatMap(t=>(t.people.length?t.people:[t]).map(p=>Object.fromEntries([
    [g.sport==='Tennis'?'match':'game',g.id],...(g.team?[['team',t.name]]:[]),...(g.player?[['player',p.name]]:[]),
    ...stats.map(k=>[k,p.values.get(k)??''])
  ]))));
}

export function scoreSVG(g,o,E){
  if(!g?.used)throw Error('No recognized attempts in this game. Check the result field or choose entered totals.');
  const ink='#28204b',purple='#6742c7',mint='#007568';
  const short=(v,n)=>String(v).length>n?String(v).slice(0,n-1)+'…':String(v);
  const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  const text=(x,y,t,size=15,c=ink,weight=550,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+c+'" text-anchor="'+anchor+'">'+E(t)+'</text>';
  const val=n=>n==null?'–':Number(n.toFixed(2)).toLocaleString('en-US',{maximumFractionDigits:2});
  const title=o.title||g.sport+' box score';
  const game=/^(game|match)\s/i.test(g.id)?g.id:(g.sport==='Tennis'?'Match ':'Game ')+g.id;
  let s=text(24,36,short(title,38),24,ink,800)+text(812,36,short(game,24),19,purple,750,'end');
  const explain=g.missingPoints?'Missing made-shot values · incomplete totals are blank':g.shots?(g.points?'Only makes earn points':'No shot value provided'):g.points?'Entered points summed':'Recorded stats';
  s+=text(24,63,g.used+' rows · '+explain+(g.excluded?' · '+g.excluded+' unknown results excluded':''),14,'#645d80');
  let y=84;
  function row(name,values,style,tip){
    const top=style==='head',total=style==='total',bg=top?'#eee9ff':total?'#dcf7ef':style==='stripe'?'#f7f7fc':'white';
    const width=598/Math.max(1,values.length),size=width<78?13:15;
    const fg=top?purple:total?mint:ink;
    s+='<g data-tip="'+E(tip)+'"><title>'+E(tip)+'</title>'+rect(22,y,796,34,bg,5)+text(34,y+22,short(name,21),15,fg,top||total?750:600);
    values.forEach((v,i)=>{s+=text(217+width*(i+.5),y+22,short(v,Math.floor(width/(size*.59))),size,fg,top||total||i===0?750:500,'middle')});
    s+='</g>';y+=35;
  }
  if(g.periods.length){
    const prefix=/quarter|qtr/i.test(g.period)?'Q':/half/i.test(g.period)?'H':/set/i.test(g.period)?'Set ':'';
    for(let i=0;i<g.periods.length;i+=7){
      const labels=g.periods.slice(i,i+7).map(p=>/^\d+$/.test(p)?prefix+p:p);
      row(g.metric+' by '+g.period,[...labels,'Total'],'head',g.metric+' · '+labels.join(' · '));
      g.teams.forEach((t,j)=>row(t.name,[...t.byPeriod.slice(i,i+7),t.total].map(val),j%2?'stripe':'',t.name+' · '+g.metric+' '+val(t.total)));
    }
    y+=14;
  }
  for(const t of g.teams){
    for(let i=0;i<g.columns.length;i+=7){
      const fields=g.columns.slice(i,i+7);
      row(t.name,fields,'head',t.name+' · '+fields.join(' · '));
      function stats(p,total,j){
        const values=fields.map(f=>val(p.values.get(f)));
        row(total?(g.team?'Team total':'Total'):p.name,values,total?'total':j%2?'stripe':'',p.name+' · '+fields.map((f,k)=>f+' '+values[k]).join(' · '));
      }
      t.people.forEach((p,j)=>stats(p,false,j));stats(t,true);y+=14;
    }
  }
  for(const note of [o.note,o.filterNote].filter(Boolean)){s+=text(24,y+13,short(note,99),13);y+=22}
  const height=y+12;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 '+height+'" role="group" aria-label="'+E(title+' · '+game)+'" font-family="system-ui,sans-serif">'+rect(0,0,840,height,'white')+s+'</svg>';
}
