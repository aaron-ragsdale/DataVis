import assert from 'node:assert/strict';
import {buildSlices} from './slices.mjs';
const rows=[{team:'A',score:4},{team:'B',score:3},{team:'A',score:5}];
const names=new Map([['A','<North>']]);
for(const kind of ['pie','donut']){
  const config={kind,category:'team',value:'score',names};
  const {steps,render}=buildSlices(rows,config);
  assert.deepEqual(steps.map(d=>d.n),[9,3]);
  assert.match(render(0),/&lt;North&gt; · 9 · 75%/);
  assert.match(render(1),/B · 3 · 25%/);
  assert.doesNotMatch(render(.78),/NaN|undefined|Infinity/);
  assert.notEqual(render(.7).match(/<path[^>]+>/)[0],render(.9).match(/<path[^>]+>/)[0]);
  assert.equal(buildSlices(rows,{...config,mean:true}).steps[0].n,4.5);
  assert.equal(buildSlices(rows,{...config,value:''}).steps[0].n,2);
  assert.match(buildSlices(rows.slice(0,1),config).render(0),/100%/);
  assert.throws(()=>buildSlices([{team:'A',score:-2}],config));
  assert.throws(()=>buildSlices([],config));
  const many=buildSlices(Array.from({length:12},(_,team)=>({team,score:1})),config);
  assert.equal(many.steps.length,8);
  assert.equal(many.steps.at(-1).n,5);
  assert.equal(many.steps.reduce((a,b)=>a+b.n,0),12);
}
console.log('Slice proportions, transitions, escaping, grouping and invalid values passed');
for(const kind of ['pie','donut']){
  const {render}=buildSlices(rows,{kind,category:'team',value:'score'});
  assert.match(render(0),/data-projection="3d"/);
  assert.notEqual(render(0),render(0,{sliceYaw:45}));
  assert.notEqual(render(0),render(0,{sliceTilt:55}));
  assert.doesNotMatch(render(0,{flat:true}),/data-projection/);
  for(const sliceYaw of [-180,-90,0,90,180]){
    for(const p of [0,.73,.83,.95,1]){
      const frame=render(p,{sliceYaw,sliceTilt:60});
      assert.doesNotMatch(frame,/NaN|undefined|Infinity|rgba\(/);
      assert.match(frame,/A · 9 · 75%/);
    }
  }
}
console.log('Projected slices, camera extremes and flat view passed');
