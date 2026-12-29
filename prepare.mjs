import {paired} from './charts.mjs?v=15';

const blank=v=>v==null||String(v).trim()==='';
const number=v=>blank(v)||typeof v==='boolean'||!Number.isFinite(+v)?NaN:+v;
const fail=message=>{throw Error(message)};
const ref=name=>'['+name.replaceAll(']',']]')+']';
export {ref};

// Parse a small arithmetic language. Uploaded field names and expressions never run as JavaScript.
export function formula(source,cols){
  if(!source.trim()||source.length>600)fail('Enter a formula up to 600 characters.');
  const tokens=[];
  const scan=/\s+|\[(?:[^\]]|\]\])+\]|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[-+*/^()]/iy;
  for(let pos=0;pos<source.length;){
    const t=scan.exec(source)?.[0];
    if(!t)fail('Check the formula at character '+(pos+1)+'. Insert columns with the picker.');
    if(t.trim())tokens.push(t);
    pos=scan.lastIndex;
  }
  let i=0;
  function term(){
    const t=tokens[i++];
    if(t==='-'||t==='+'){
      const child=expression(3);
      return r=>t==='-'?-child(r):child(r);
    }
    if(t?.startsWith('[')){
      const name=t.slice(1,-1).replaceAll(']]',']');
      if(!cols.includes(name))fail('Unknown column '+name);
      return r=>number(r[name]);
    }
    if(Number.isFinite(+t))return ()=>+t;
    const fn=t?.toLowerCase();
    if(t==='('||['sqrt','abs','round','log'].includes(fn)){
      if(t!=='('&&tokens[i++]!=='(')fail('Use parentheses after '+t);
      const child=expression(1);
      if(tokens[i++]!==')')fail('Check your closing parentheses.');
      return t==='('?child:r=>Math[fn](child(r));
    }
    fail('Expected a number, [column] or parentheses.');
  }
  function expression(min){
    let left=term();
    while(true){
      const op=tokens[i],level={'+':1,'-':1,'*':2,'/':2,'^':3}[op];
      if(!(level>=min))return left;
      i++;
      const a=left,b=expression(level+(op==='^'?0:1));
      left=r=>{
        const x=a(r),y=b(r);
        if(!Number.isFinite(x)||!Number.isFinite(y))return NaN;
        return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:op==='/'?(y===0?NaN:x/y):x**y;
      };
    }
  }
  const compute=expression(1);
  if(i!==tokens.length)fail('Check the operator before '+tokens[i]);
  return row=>{const v=compute(row);return Number.isFinite(v)?v:''};
}

export function transform(rows,{op,key,y,name='',value='',method,expr}){
  const cols=Object.keys(rows[0]);
  name=name.trim();
  let data,note='',view;
  function fresh(...fields){
    if(!name||fields.some(f=>cols.includes(f)))fail('Give the new column a unique name.');
    if(cols.length+fields.length-(op==='rename'?1:0)>250)fail('Keep at most 250 columns.');
  }
  if(!['dedupe','formula','add','trim'].includes(op)&&!cols.includes(key))fail('Pick an existing column.');
  switch(op){
    case 'trim':
      data=rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='string'?v.trim():v])));break;
    case 'dedupe':{
      const seen=new Set();
      data=rows.filter(r=>{const id=JSON.stringify(Object.values(r));if(seen.has(id))return false;seen.add(id);return true});break;
    }
    case 'complete':data=rows.filter(r=>!blank(r[key]));break;
    case 'numeric':data=rows.filter(r=>Number.isFinite(number(r[key])));break;
    case 'fill':data=rows.map(r=>blank(r[key])?{...r,[key]:value}:r);break;
    case 'keep':data=rows.filter(r=>String(r[key]??'').trim()===value.trim());break;
    case 'rename':
    case 'drop':
      if(op==='rename')fresh(name);
      else if(cols.length===1)fail('Keep at least one column.');
      data=rows.map(r=>Object.fromEntries(cols.filter(k=>op!=='drop'||k!==key).map(k=>[k===key?name:k,r[k]])));break;
    case 'add':fresh(name);data=rows.map(r=>({...r,[name]:value}));break;
    case 'formula':{
      fresh(name);
      const calc=formula(expr,cols);
      data=rows.map(r=>({...r,[name]:calc(r)}));
      const missing=data.filter(r=>r[name]==='').length;
      if(missing===data.length)fail('No numeric answers. Check the inputs and denominators.');
      note=name+' added. '+missing+' blank results from missing or invalid math.';
      view={kind:'histogram',value:name,title:'Distribution of '+name};
      break;
    }
    case 'summary':{
      if(!name||name===key)fail('Choose a result name different from the group.');
      const groups=new Map();
      let skipped=0;
      for(const r of rows){
        const group=String(r[key]??'').trim(),v=method==='count'?1:number(r[y]);
        if(!group||!Number.isFinite(v)){skipped++;continue}
        const a=groups.get(group)||{sum:0,n:0};
        a.sum+=v;a.n++;groups.set(group,a);
      }
      data=Array.from(groups,([g,a])=>({[key]:g,[name]:method==='mean'?a.sum/a.n:a.sum}));
      note=groups.size+' groups. '+skipped+' rows excluded for missing groups or unusable measurements.';
      view={kind:'bar',category:key,value:name,agg:method==='mean'?'mean':'sum',title:name+' by '+key};
      break;
    }
    case 'fit':{
      const residual=name+'_residual';
      fresh(name,residual);
      if(!cols.includes(y)||key===y)fail('Pick two different columns.');
      const clean=rows.filter(r=>Number.isFinite(number(r[key]))&&Number.isFinite(number(r[y])));
      const {n,slope,mx,my,r}=paired(clean,key,y);
      const intercept=my-slope*mx;
      if(n<2||!Number.isFinite(slope)||!Number.isFinite(intercept))fail('Use at least two complete pairs with different X values.');
      data=rows.map(row=>{
        const x=number(row[key]),actual=number(row[y]),pred=my+slope*(x-mx);
        return {...row,[name]:Number.isFinite(pred)?pred:'',[residual]:Number.isFinite(actual-pred)?actual-pred:''};
      });
      const fmt=v=>+v.toPrecision(5);
      note='Predicted '+y+' = '+fmt(intercept)+(slope<0?' − ':' + ')+fmt(Math.abs(slope))+' × '+key+' · R² '+(r==null?'undefined':fmt(r*r))+' · '+n+' pairs · '+(rows.length-n)+' excluded. Residual = actual − predicted.';
      view={kind:'trend',x:key,y,group:'',title:y+' vs '+key};
      break;
    }
    default:fail('Choose an operation.');
  }
  if(!data.length)fail('That would leave no rows. Check the column or condition.');
  return {data,view,note:note||(rows.length!==data.length?(rows.length-data.length)+' rows removed.':'Updated the working copy.')};
}

export function csv(data){
  const cols=Object.keys(data[0]);
  const encode=v=>{
    let s=String(v??'');
    if(/^\s*[=+@-]/.test(s)&&!Number.isFinite(+s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return [cols.map(encode).join(','),...data.map(row=>cols.map(k=>encode(row[k])).join(','))].join('\r\n');
}
