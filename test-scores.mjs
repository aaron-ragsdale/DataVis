import assert from 'node:assert/strict';
import {boxScores,scoreDefaults,scoreRows} from './scores.mjs';
import {sample,parse} from './data.mjs';
import {csv} from './prepare.mjs';
import {renderSVG} from './charts.mjs';
import {timeline} from './timeline.mjs';
const build=rows=>boxScores(rows,scoreDefaults(rows));
const shots=sample('Basketball');
assert.ok(!('session' in shots[0]));
const games=build(shots);
assert.equal(games.length,6);
assert.equal(timeline(shots,'quarter').length,24);
assert.equal(timeline(shots,'quarter')[4].name,'Game 2 · Quarter 1');
for(const game of games){
  assert.deepEqual(game.periods,['1','2','3','4']);
  for(const team of game.teams){
    const rows=shots.filter(r=>String(r.game)===game.id&&r.team===team.name);
    const makes=rows.filter(r=>r.result==='Made');
    const pts=makes.reduce((s,r)=>s+r.points,0);
    assert.equal(team.total,pts);
    assert.equal(team.byPeriod.reduce((a,b)=>a+b),pts);
    assert.equal(team.people.reduce((s,p)=>s+p.values.get('PTS'),0),pts);
    assert.equal(team.values.get('Makes'),makes.length);
    assert.equal(team.values.get('Misses'),rows.length-makes.length);
    assert.equal(team.values.get('Shot %'),+(100*makes.length/rows.length).toFixed(1));
  }
}
assert.deepEqual(games[0].teams.map(t=>t.total),[48,44]);
const all=scoreRows(games);
assert.equal(all.length,36);
const again=build(parse(csv(all),'totals.csv'));
assert.deepEqual(again.map(g=>g.teams.map(t=>t.total)),games.map(g=>g.teams.map(t=>t.total)));
const raw=[
 {game:'A',quarter:1,team:'West',player:'M',makes:1,misses:0,points:3},
 {game:'A',quarter:2,team:'West',player:'M',makes:1,misses:8,points:2},
 {game:'A',quarter:2,team:'East',player:'M',makes:0,misses:1,points:0},
 {game:'B',quarter:1,team:'West',player:'M',makes:2,misses:0,points:5}
];
const [a,b]=build(raw);
assert.equal(a.teams[0].people.length,1);
assert.equal(a.teams[0].values.get('Shot %'),20);
assert.deepEqual(a.teams[0].byPeriod,[3,2]);
assert.equal(a.teams[1].total,0);
assert.equal(b.teams[0].total,5);
assert.throws(()=>build([{makes:3,attempts:2,points:6}]));
assert.equal(build([{player:'A',result:'Made',points:''},{player:'A',result:'Miss',points:3}])[0].teams[0].total,null);
assert.equal(build([{result:'Made',points:2},{result:'Miss',points:3},{result:'?',points:2}])[0].excluded,1);
assert.equal(build([{name:'Sky',FGM:4,FGA:10,PTS:9}])[0].teams[0].values.get('Misses'),6);
assert.doesNotMatch(renderSVG([{game:1,player:'<img>',makes:1,misses:0,points:3}],{kind:'boxScore'}),/<img>/);
for(const [sport,field] of [['Football','yards'],['Tennis','Winners'],['Soccer','# Shot']]){
  const rows=sample(sport),scores=build(rows);
  assert.equal(scores.length,6);
  assert.ok(scores[0].columns.includes(field));
  assert.equal(scores[0].columns.includes('PTS'),false);
  assert.match(renderSVG(rows,{kind:'boxScore'}),new RegExp(sport+' box score'));
}
assert.equal(build([{game:1,team:'A',runs:4,hits:6},{game:1,team:'A',runs:2,hits:3}])[0].teams[0].values.get('runs'),6);
console.log('Box scores, game isolation, period splits, shot math, weighted percentages, totals CSV round trip and sport presets passed');
