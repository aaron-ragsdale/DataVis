import {templates as scoreTemplates,scoreDefaults} from './scores.mjs?v=17';
import {transform,csv,ref,formula} from './prepare.mjs?v=15';
import {kinds,escapeXML as E} from './charts.mjs?v=17';
const $=id=>document.getElementById(id);
const help={
  trim:'Remove spaces around text. “Avery ” and “Avery” will group together.',
  complete:'Remove rows missing this field. A zero still counts as a value.',
  numeric:'Exclude blanks and nonnumeric values in one field. Check the units before combining rows.',
  fill:'Use a replacement only if you know what the missing value means.',
  dedupe:'Compare every column and keep the first identical row. Repeated attempts can be real events.',
  keep:'Match the exact text, including capitalization. Use this to isolate one player or drill.',
  add:'Enter a constant or leave the column blank, then type in the table.',
  rename:'Change a header without changing the values.',
  drop:'Remove one field from the copy. Keep IDs and timestamps if you need them for grouping or ordering.',
  formula:'Calculate one number per row. Use the result in your next formula.',
  summary:'Make a smaller table with one row per group. Averages and totals skip missing numbers.',
  fit:'Fit a straight line to numeric pairs. Add predictions and residuals. The fit describes an association in these rows.'
};
const lessons={
  points:'1. Load Basketball. 2. Apply the formula to score each attempt, including zero for misses. 3. Choose Summarize by group, group by player and average earned_points. Name it points_per_attempt, apply, then visualize.',
  jump:'1. Load Movement. 2. Apply the average of jump_height_cm by session. 3. Visualize to see the session averages as a line. Look for changes across sessions.',
  fit:'1. Load Movement. 2. Fit jump height against session. Look at the slope in cm per session. 3. Visualize the fitted line. Try a histogram of predicted_cm_residual to see how far jumps fell from the line.'
};
export function guide(kind){
  if(kind==='boxScore')return 'Keep game, period, team and player. Enter either attempts with results or totals. Drop subtotal rows. Give each game a unique ID.';
  if(kind==='reach')return 'Keep target_x, target_y, outcome and reaction_ms. Keep misses even when they have no time. Only timed hits contribute to speed.';
  if(kind==='basketball'||kind==='zones')return 'One row per attempt. Keep X, Y and a made/miss field. Match units to the court and keep misses for accuracy.';
  if(kind==='heat'||kind.endsWith('Heat')||['football','soccer','serve','tennis'].includes(kind))return 'Keep two numeric coordinates per event. Remove unusable coordinates and match the units. Repeated locations contribute to density.';
  if(['scatter','trend','bubble'].includes(kind))return 'Use two numeric measurements from the same row. Keep complete pairs. X must vary for regression.'+(kind==='bubble'?' Add a third number for bubble size.':'');
  if(['bar','horizontal','yards','pictogram','pyramid','treemap','pie','donut'].includes(kind))return 'Keep a category like player or drill. Count rows, or add a numeric measure for totals or averages. For slices, use nonnegative parts of one total.';
  if(['line','area','multiLine','stackArea','stream'].includes(kind))return 'Keep session or time and a numeric measurement. Average repeated sessions if needed. For multiple lines, use separate numeric columns on a common scale.';
  if(kind==='histogram'||kind==='box')return 'Keep individual numeric observations. Remove invalid measurements, keep real zeros and outliers. For box plots add a grouping field.';
  if(kind==='gantt')return 'Keep a task, start and end. Use matching numeric units or YYYY-MM-DD dates. End must be on or after start.';
  if(kind==='cloud')return 'Choose a text field. Remove empty responses and repeated boilerplate before counting words.';
  if(kind==='venn')return 'Use two or three membership flags per row. Keep overlaps so intersections are counted.';
  if(kind==='candle')return 'Keep an ordered category, open, close, low and high. Each low and high should bracket the open and close.';
  if(kind==='bullet')return 'Keep a group and two nonnegative numbers, actual and target, in matching units.';
  if(['diverging','waterfall'].includes(kind))return 'Keep one category and a signed change. Use negative numbers for losses. Preserve event order for a waterfall.';
  if(['number','profile','cards'].includes(kind))return 'Use the profile to spot blanks and mixed types. For numeric summaries keep measurements in one unit and exclude total rows.';
  return 'Keep a grouping column and multiple numeric measures. Avoid averaging IDs. Use comparable scales for a radar chart and complete pairs for correlations.';
}

export function setupWorkspace({current,sample,save,download}){
  let draft,history=[],page=0,original,filtered,source;
  const size=15;
  const cols=()=>Object.keys(draft.data[0]);
  const status=(message,error=false)=>{$('prepStatus').textContent=message;$('prepStatus').dataset.error=String(error)};
  const run=fn=>()=>{try{fn()}catch(e){
    status(e.message,true);$('toolError').textContent=e.message;$('toolError').hidden=false;
  }};
  const value=id=>$(id).value;
  function options(id,items,preferred=value(id)){
    const input=$(id);input.replaceChildren();
    for(const [v,label] of items)input.add(new Option(label,v));
    input.value=items.some(([v])=>v===preferred)?preferred:items[0][0];
  }
  options('guideType',Object.entries(kinds));
  $('guideType').onchange=()=>{$('guideText').textContent=guide(value('guideType'))};
  $('recipe').onchange=()=>{$('lesson').textContent=lessons[value('recipe')]};
  $('recipe').onchange();
  function tools(){
    const op=value('operation'),fit=op==='fit',summary=op==='summary';
    $('opHelp').textContent=help[op];
    $('toolError').hidden=true;
    $('columnTypes').hidden=!['formula','add'].includes(op);
    $('useFormula').setAttribute('aria-pressed',String(op==='formula'));
    $('useBlank').setAttribute('aria-pressed',String(op==='add'));
    $('prepApply').textContent=op==='formula'?'Create calculated column':op==='add'?'Create column':'Apply to copy';
    preview();
    $('keyBox').hidden=['formula','add','trim','dedupe'].includes(op);
    $('methodBox').hidden=!summary;
    $('yBox').hidden=!fit&&(!summary||value('prepMethod')==='count');
    $('nameBox').hidden=!['add','rename','fit','formula','summary'].includes(op);
    $('valueBox').hidden=!['add','fill','keep'].includes(op);
    $('mathBox').hidden=op!=='formula';
    $('keyLabel').textContent=fit?'X · Predictor':summary?'Group by':'Column';
    $('yLabel').textContent=fit?'Y · What to predict':'Measurement';
  }
  $('operation').onchange=()=>{
    $('prepName').value=value('operation')==='fit'?'predicted':'';
    $('prepValue').value='';tools();
  };
  $('prepMethod').onchange=tools;
  const equation=()=>value('expression').trim().replace(/^=/,'').replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/');
  function preview(){
    if(!draft||value('operation')!=='formula')return;
    const out=$('calcPreview');
    out.dataset.error='false';
    $('toolError').hidden=true;
    if(!equation()){
      out.textContent='Pick a column or try the example to preview your first three results.';
      return;
    }
    try{
      const calc=formula(equation(),cols());
      const first=page*size;
      const values=draft.data.slice(first,first+3).map((row,i)=>{
        const v=calc(row);
        return 'Row '+(first+i+1)+'    '+(v===''?'Blank · check inputs or division':Number(v.toPrecision(7)));
      });
      out.textContent='Preview · '+(value('prepName').trim()||'New column')+'\n'+values.join('\n');
    }catch(e){
      out.dataset.error='true';out.textContent=e.message;
    }
  }
  function insert(token){
    const text=$('expression');
    text.setRangeText(token,text.selectionStart,text.selectionEnd,'end');
    text.focus();preview();
  }
  $('insertCol').onchange=()=>{
    if(value('insertCol'))insert(ref(value('insertCol')));
    $('insertCol').value='';
  };
  $('mathKeys').onclick=e=>{if(e.target.tagName==='BUTTON')insert(e.target.textContent)};
  $('expression').oninput=$('prepName').oninput=preview;
  $('tryFormula').onclick=()=>{
    $('expression').value=$('tryFormula').dataset.example;
    if(!value('prepName').trim()||cols().includes(value('prepName').trim()))$('prepName').value=$('tryFormula').dataset.field;
    preview();$('expression').focus();
  };
  function startColumn(type,reset){
    if(reset){
      $('expression').value='';$('prepName').value='';$('prepValue').value='';
    }
    $('operation').value=type;tools();
    $('prepName').focus();
    $('operation').scrollIntoView?.({block:'nearest'});
  }
  $('addColumn').onclick=()=>startColumn('formula',value('operation')!=='formula'||cols().includes(value('prepName').trim()));
  $('useFormula').onclick=()=>startColumn('formula',false);
  $('useBlank').onclick=()=>startColumn('add',false);
  function stats(){
    const fields=cols(),data=draft.data;
    $('rowStats').textContent=data.length.toLocaleString()+' rows · '+fields.length+' columns';
    $('prepUndo').disabled=!history.length;
    $('origin').textContent='Working copy of '+draft.origin;
    $('destination').textContent=draft.view?'Opens as '+kinds[draft.view.kind]:'Opens with suggested charts';
    $('prepSubset').hidden=filtered.length===original.length||!filtered.length;
  }
  function columnInfo(key){
    let missing=0,numeric=0;
    for(const r of draft.data){
      const cell=r[key];
      if(!String(cell??'').trim())missing++;
      else if(typeof cell!=='boolean'&&Number.isFinite(+cell))numeric++;
    }
    return (!numeric?'Text':numeric+missing===draft.data.length?'Number':'Mixed')+' · '+missing+' blank';
  }
  function paint(){
    const fields=cols(),data=draft.data;
    const pages=Math.ceil(data.length/size);
    page=Math.max(0,Math.min(page,pages-1));
    const start=page*size,end=Math.min(start+size,data.length);
    $('pageInfo').textContent='Rows '+(start+1)+'–'+end+' of '+data.length;
    $('backPage').disabled=!page;$('nextPage').disabled=page===pages-1;
    const basketball=fields.includes('points')&&fields.includes('Success %');
    const numeric=fields.find(k=>data.slice(0,100).some(row=>String(row[k]??'').trim()&&Number.isFinite(+row[k])));
    const example=basketball?'[points] * [Success %] / 100':numeric?ref(numeric)+' * 2':'10 + 5';
    const exampleButton=$('tryFormula');
    exampleButton.textContent='Try '+example;exampleButton.dataset.example=example;
    const base=basketball?'earned_points':numeric?'double_'+numeric:'example';
    let field=base;
    for(let i=2;fields.includes(field);i++)field=base+'_'+i;
    exampleButton.dataset.field=field;
    const header=fields.map(key=>'<th class="'+(key===draft.added?'added':'')+'" title="'+E(key)+'">'+E(key)+'<small>'+columnInfo(key)+'</small></th>').join('');
    $('sheet').innerHTML='<table><thead><tr><th>Row</th>'+header+'</tr></thead><tbody>'+data.slice(start,end).map((row,i)=>{
      const n=start+i;
      return '<tr><td><button data-remove="'+n+'" aria-label="Delete row '+(n+1)+'">×</button> '+(n+1)+'</td>'+fields.map((k,j)=>
        '<td><input aria-label="'+E(k)+' row '+(n+1)+'" data-row="'+n+'" data-col="'+j+'" value="'+E(row[k]??'')+'"></td>').join('')+'</tr>';
    }).join('')+'</tbody></table>';
    const items=fields.map(k=>[k,k]);
    options('prepKey',items);
    options('prepY',items,fields.includes(value('prepY'))?value('prepY'):fields[1]||fields[0]);
    options('insertCol',[['','Choose a field…'],...items],'');
    stats();tools();
  }
  function remember(){
    history.push({...draft,page,title:value('datasetName')});
    let cells=0;
    for(let i=history.length-1;i>=0;i--){
      const data=history[i].data;
      cells+=data.length*Object.keys(data[0]).length;
      if(i<history.length-1&&(cells>2000000||history.length-i>15)){history.splice(0,i+1);break}
    }
  }
  function change(next,reset=true){
    if(!next.data.length)throw Error('Keep at least one row.');
    if(next.data.length>100000)throw Error('Use up to 100,000 rows.');
    remember();
    if(reset)page=0;
    draft={scoreSport:draft.scoreSport,origin:draft.origin,...next};
    if(draft.view){$('guideType').value=draft.view.kind;$('guideType').onchange()}
    status(next.note);paint();
  }
  $('prepUndo').onclick=()=>{
    if(!history.length)return;
    draft=history.pop();page=draft.page;$('datasetName').value=draft.title;
    paint();status('Undone. '+draft.note);
  };
  $('backPage').onclick=()=>{page--;paint()};
  $('nextPage').onclick=()=>{page++;paint()};
  $('sheet').onclick=e=>{
    const id=e.target.dataset.remove;
    if(id!=null)run(()=>change({data:draft.data.filter((_,i)=>i!==+id),note:'Deleted row '+(+id+1)+'.'},false))();
  };
  $('sheet').onchange=e=>{
    const {row,col}=e.target.dataset;
    if(row==null)return;
    const key=cols()[+col],data=draft.data.slice();
    remember();
    data[row]={...data[row],[key]:e.target.value};
    draft={scoreSport:draft.scoreSport,origin:draft.origin,data,note:'Cell updated. Existing calculations stay fixed.'};
    stats();status(draft.note);
    const heading=$('sheet').querySelectorAll('th small')[+col];
    heading.textContent=columnInfo(key);preview();
  };
  $('addRow').onclick=run(()=>{
    const previous=draft.data.at(-1);
    change({data:[...draft.data,Object.fromEntries(cols().map(k=>[k,['game','quarter','period','half','match','set','team'].includes(k)?previous[k]:'']))],note:'Type in the last row.'},false);
    page=Math.floor((draft.data.length-1)/size);paint();
    $('sheet').querySelector('tbody tr:last-child input').focus();
  });
  $('prepApply').onclick=run(()=>{
    const op=value('operation'),name=value('prepName').trim();
    const result=transform(draft.data,{op,key:value('prepKey'),y:value('prepY'),name,value:value('prepValue'),expr:equation(),method:value('prepMethod')});
    if(op==='summary'&&value('prepKey')==='session'&&result.data.every(r=>Number.isFinite(+r.session))){
      result.view={kind:'line',x:'session',y:name,average:false,group:''};
    }
    if(op==='formula'||op==='add'||op==='fit')result.added=name;
    change(result,op!=='formula'&&op!=='add');
    if(result.added){
      $('prepY').value=name;
      const sheet=$('sheet');sheet.scrollLeft=sheet.scrollWidth;sheet.scrollTop=0;
      sheet.scrollIntoView?.({block:'nearest'});
      if(op==='add')sheet.querySelector('tbody tr:first-child td:last-child input')?.focus();
    }
  });
  $('newScores').onclick=()=>{
    const kind=value('scoreTemplate'),shots=kind==='Basketball shots';
    const fields=shots?['game','quarter','team','player','result','points']:scoreTemplates[kind];
    const data=[Object.fromEntries(fields.map(k=>[k,['game','quarter','half','match','set','period'].includes(k)?1:'']))];
    change({data,origin:kind,scoreSport:shots?'Basketball':kind,note:shots?'Enter Made or Miss and a shot value for each attempt.':'Enter one row per player per period. Use Add row for the next entry. Keep each game ID unique.'});
    $('datasetName').value=kind+' stats';
    $('operation').value='add';$('operation').onchange();
    $('guideType').value='boxScore';$('guideType').onchange();
    $('sheet').scrollIntoView?.({block:'nearest'});
  };
  $('prepNew').onclick=()=>{
    change({data:[{player:'',session:'',score:''}],origin:'Blank table',scoreSport:null,note:'Type into cells, rename headers or add more columns.'});
    $('datasetName').value='My table';$('operation').value='rename';$('operation').onchange();
  };
  $('prepSubset').onclick=()=>change({data:filtered,scoreSport:null,origin:source+' filtered',note:'Started from the chart’s matching rows.'});
  $('startLesson').onclick=()=>{
    const id=value('recipe'),points=id==='points',origin=points?'Basketball':'Movement';
    change({origin,scoreSport:null,data:sample(origin),note:lessons[id]});
    $('datasetName').value={points:'Scoring by player',jump:'Jumps by session',fit:'Jump predictions'}[id];
    $('operation').value=points?'formula':id==='fit'?'fit':'summary';
    $('prepKey').value=points?'player':'session';$('prepY').value=points?'points':'jump_height_cm';
    $('prepMethod').value='mean';
    $('expression').value=points?'[points] * [Success %] / 100':'';
    $('prepName').value={points:'earned_points',jump:'average_cm',fit:'predicted_cm'}[id];
    tools();
  };
  $('prepCsv').onclick=run(()=>download((value('datasetName').trim()||'table')+'.csv',new Blob([csv(draft.data)],{type:'text/csv;charset=utf-8'})));
  function send(box){

    const name=value('datasetName').trim();
    if(!name)throw Error('Give the copy a name.');
    const view=box?{kind:'boxScore',scoreConfig:scoreDefaults(draft.data,draft.scoreSport)}:draft.view;
    save(name,draft.data,view);
    draft=null;history=[];navigate(false);
  }
  $('prepSend').onclick=run(()=>send(false));
  $('buildScores').onclick=run(()=>send(true));
  function openDraft(){
    const info=current();
    filtered=info.filtered;source=info.title;
    if(!draft||original!==info.rows){
      original=info.rows;history=[];page=0;
      draft={data:original,origin:source,note:'Editing a copy. Use Save & visualize before switching datasets.'};
      $('datasetName').value=source+' copy';
      $('operation').value='formula';$('expression').value='';$('operation').onchange();
    }
    const sport=scoreDefaults(info.rows).sport;
    $('scoreTemplate').value=draft.scoreSport||sport;
    $('guideType').value=info.kind;$('guideType').onchange();
    paint();status(draft.note);
  }
  const chartsTitle=document.title;
  function route(editing){
    $('chartsPage').hidden=editing;
    $('prep').hidden=!editing;
    $('prepare').hidden=editing;
    document.title=editing?'Data workspace · DataVis':chartsTitle;
    if(editing)openDraft();
    globalThis.scrollTo?.(0,0);
    $(editing?'prepTitle':'prepare').focus?.({preventScroll:true});
  }
  function navigate(editing){
    const url=editing?'#data':'#charts';
    if(globalThis.location?.hash!==url)globalThis.history?.pushState(null,'',url);
    route(editing);
  }
  $('prepClose').onclick=()=>navigate(false);
  $('prepare').onclick=()=>navigate(true);
  globalThis.addEventListener?.('hashchange',()=>route(location.hash==='#data'));
  return ()=>{if(globalThis.location?.hash==='#data')route(true)};
}
