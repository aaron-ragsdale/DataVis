// Field choices change the chart specification only. Never rewrite the source rows.
const $=id=>document.getElementById(id);
const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const compact=v=>String(v??'').trim();
const usable=v=>compact(v)!==''&&Number.isFinite(+v);
const calculation={count:'Count rows',mean:'Average',sum:'Sum'};
const unit={bar:'bar',horizontal:'bar',yards:'bar',pie:'slice',donut:'slice',treemap:'rectangle',pictogram:'row',pyramid:'level',diverging:'bar'};
export function explain(c,rows){
  const k=c.kind,mark=unit[k],agg=k==='yards'?'mean':c.agg;
  if(mark){
    const action=agg==='count'?'the number of rows':(agg==='sum'?'the sum of ':'the average of ')+c.value;
    return 'Each '+mark+' shows '+action+' for one '+c.category+'.'+
      (agg==='count'?' Choose Sum or Average to use a value column.':'')+
      (['bar','yards','horizontal','treemap','pie','donut'].includes(k)?' Tap a '+mark+' to filter.':'');
  }
  if(k==='basketball'&&c.made)return 'Each shot uses '+c.x+' across and '+c.y+(c.flip?' up. ':' down. ')+c.made+' decides whether it’s a green dot or a red ×. Pick “Use group colors” under Shot result to color by another field.';
  if(k==='zones'||k==='heat'||k.endsWith('Heat'))return 'Each cell groups nearby '+c.x+' and '+c.y+' positions. Color shows '+(k==='zones'?'the share of makes.':'how many rows fall inside.');
  if(k==='line'||k==='area')return (c.average?'One point shows the average of '+c.y+' for each '+c.x:'Rows connect in order of '+c.x+' with '+c.y+' on the vertical axis')+'.';
  if(k==='histogram')return 'Each bar counts rows in a range of '+c.value+'. Change the bin count to make the ranges wider or narrower.';
  if(k==='box')return 'Each box shows the middle half of '+c.value+' for one '+c.category+'. The line inside marks the median.';
  if(k==='cards')return 'These numbers summarize '+c.value+' across the matching rows.';
  if(k==='cloud')return 'Repeated words in '+c.text+' appear larger.';
  if(['multiLine','stackArea','stackBar','groupBar','groupHorizontal','combo','stream','radar'].includes(k))return 'Each '+c.category+' compares '+(c.reduce==='sum'?'totals':'averages')+' for '+c.fields.join(', ')+'.';
  if(k==='gantt')return 'Each '+c.category+' runs from '+c.start+' to '+c.end+'.';
  if(['scatter','bubble','trend','basketball','tennis','football','soccer','serve'].includes(k)){
    const row=rows.find(r=>usable(r[c.x])&&usable(r[c.y]));
    return 'One dot per row.'+(row?' Example → '+c.x+' = '+row[c.x]+', '+c.y+' = '+row[c.y]+'.':'')+(c.group?' Color groups dots by '+c.group+'.':'')+(k==='bubble'?' Size shows '+c.value+'.':'');
  }
  return 'Pick a field to see a few values and change what the chart shows.';
}
export function roleName(k,key,label){
  if(key==='category'&&unit[k])return 'One '+unit[k]+' per';
  if(key==='value')return ({bar:'Bar height',horizontal:'Bar length',pie:'Slice size',donut:'Slice size',treemap:'Area',bubble:'Bubble size',histogram:'Bin values',box:'Distribution',cards:'Summarize',number:'Summarize'})[k]||label;
  if(key==='agg'||key==='reduce')return 'Calculation';
  if(key==='x')return '→ Across (X)';
  if(key==='y')return '↕ Vertical (Y)';
  return label;
}
const filmRoles={
  growing:[['growTime','→ Time'],['growValue','↑ Height'],['growCalc','Repeated times'],['growEvent','Milestones']],
  slices:[['sliceBy','One slice per'],['sliceCalc','Slice size'],['sliceValue','Value']],
  skyline:[['heightKey','Tower height']],
  map:[['mx','→ Across (X)'],['my','↕ Down (Y)']],
  race:[['racer','Group by'],['orderBy','Time steps'],['watch','Measure']]
};
export function filmBindings(mode){
  const pie=['pie','donut'].includes(mode);
  const defs=[...(filmRoles[mode]||filmRoles[pie?'slices':['lines','bars'].includes(mode)?'race':'map'])];
  if(['heat','shots'].includes(mode))defs.push(['orderBy','Time steps']);
  if(mode==='throws')defs.push(['endX','End X'],['endY','End Y']);
  if(['arcs','shots','throws'].includes(mode))defs.push(['verdict','Outcome']);
  if(mode==='rallies')defs.push(['rallyKey','Rally ID']);
  return defs.filter(([id])=>id!=='sliceValue'||$('sliceCalc').value!=='count').map(([id,label])=>{
    const control=$(id);
    return {key:id,label,value:control.value,choices:Array.from(control.options||control.children,o=>[o.value,o.label]),field:id!=='watch'&&!id.endsWith('Calc'),
      change(v){control.value=v;control.onchange()}};
  });
}
export function filmHelp(mode){
  const read=id=>$(id).value;
  if(mode==='growing')return 'The line grows in '+(read('growTime')||'file order')+' steps. Its height shows the '+(read('growCalc')==='sum'?'total':'average')+' of '+read('growValue')+'.'+(read('growEvent')?' '+read('growEvent')+' adds milestone labels.':'');
  if(['pie','donut'].includes(mode))return 'Each slice represents one '+read('sliceBy')+'. Size shows '+(read('sliceCalc')==='count'?'the number of rows':(read('sliceCalc')==='sum'?'the sum of ':'the average of ')+read('sliceValue'))+'.';
  if(mode==='skyline')return 'One tower per row. Its height shows '+read('heightKey')+'.';
  if(mode==='bars'||mode==='lines')return 'Each '+(mode==='bars'?'bar':'line')+' tracks '+(read('racer')||'all rows')+' over '+(read('orderBy')||'file order')+'.';
  return 'Choose which columns position each event on the playing surface.';
}
export function setupBuilder(){
  const fields=$('encodingFields'),panel=$('fieldChooser');
  let selected='',current=[],sample=[];
  function close(){
    selected='';panel.hidden=true;
    for(const b of fields.children)b.setAttribute('aria-expanded','false');
  }
  function open(binding){
    if(selected===binding.key){close();return}
    selected=binding.key;
    for(const b of fields.children)b.setAttribute('aria-expanded',String(b.dataset.key===selected));
    panel.replaceChildren();panel.hidden=false;
    const title=make('div',null,'pickerHead'),exit=make('button','Close');
    exit.onclick=close;title.append(make('strong','Choose for '+binding.label),exit);panel.append(title);
    const list=make('div',null,'fieldOptions');
    for(const [v,name] of binding.choices){
      const b=make('button');b.setAttribute('aria-pressed',String(v===binding.value));
      b.append(make('span',name));
      if(binding.field&&v){
        const vals=sample.map(r=>compact(r[v])).filter(Boolean);
        const examples=[...new Set(vals)].slice(0,3).map(s=>s.length>19?s.slice(0,18)+'…':s);
        b.append(make('small',vals.length?(vals.every(usable)?'123':'Aa')+'  ·  '+examples.join('  ·  '):'No values in preview'));
      }else if(!binding.field){
        const hints={count:'One for each row',sum:'Add the values',mean:'Add and divide by the numeric count'};
        if(Object.hasOwn(hints,v))b.append(make('small',hints[v]));
      }
      b.onclick=()=>{close();binding.change(v);Array.from(fields.children).find(el=>el.dataset.key===binding.key)?.focus({preventScroll:true})};
      list.append(b);
    }
    panel.append(list);
  }
  panel.onkeydown=e=>{if(e.key==='Escape'){const b=Array.from(fields.children).find(el=>el.dataset.key===selected);close();b?.focus()}};
  return function render(bindings,rows,description){
    close();fields.replaceChildren();current=bindings;sample=rows.slice(0,100);
    $('encodings').hidden=!current.length&&$('undoChart').hidden;
    $('encodingHelp').hidden=!current.length;
    $('encodingHelp').textContent=description;
    for(const item of current){
      const b=make('button');
      b.dataset.key=item.key;b.setAttribute('aria-controls','fieldChooser');b.setAttribute('aria-expanded','false');
      const name=item.choices.find(([v])=>v===item.value)?.[1]||item.value||'Choose';
      b.append(make('small',item.label),make('span',name));b.title=item.label+' · '+name;
      b.onclick=()=>open(item);fields.append(b);
    }
  };
}
export function binding(label,key,value,choices,field,change){
  return {key,label,value,field,change,choices:choices.map(v=>Array.isArray(v)?v:[v,!field&&Object.hasOwn(calculation,v)?calculation[v]:v])};
}
