// Run with Node.js 18+ from the project root. No external dependencies.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {calculate, PRESET, assessment, canonicalValue, heightParts, limits, grantWristRange, grantIndex} = require('node:vm').runInNewContext(
  readFileSync(__dirname + '/model.js', 'utf8') + '\n;({calculate, PRESET, assessment, canonicalValue, heightParts, limits, grantWristRange, grantIndex})'
);
const test = changes => calculate({...PRESET, ...changes});
const sample = test({});
assert.equal(sample.grant.value,9.25);
assert.equal(sample.grant.type,2);
for (const age of [20,39,40,59,60,79,80,100]) {
  for (const [sex,low,high] of [['male',9.6,10.4],['female',10.1,11]]) {
    for (let height=150;height<=200;height+=5) {
      const [first,last]=grantWristRange(height,low,high);
      assert.deepEqual([first-0.1,first,last,last+0.1].map(w=>grantIndex(height,w,sex).type),[0,1,1,2]);
    }
    for (const [height,type] of [[low*16-0.1,2],[low*16,1],[high*16,1],[high*16+0.1,0]]) {
      const r=test({age,sex,height:Number(height.toFixed(1)),wrist:16});
      assert.equal(r.grant.type,type,sex+' '+age+' '+height);
    }
  }
}
assert.equal(test({sex:'female',height:165,wrist:16.5}).grant.type,2);
assert.equal(test({height:185,wrist:19.3}).grant.type,2);
assert.equal(test({height:185,wrist:19.2}).grant.type,1);
assert.equal(test({height:185,wrist:17.7}).grant.type,0);
assert.equal(test({height:185,wrist:17.8}).grant.type,1);
assert.equal(test({height:canonicalValue('height',72,true),wrist:canonicalValue('wrist',7.5,true)}).grant.type,1);
assert.equal(sample.bf.toFixed(1), '28.0');
assert.equal(sample.lean.toFixed(1), '78.5');
assert.deepEqual([sample.summary.low,sample.summary.high,sample.summary.midpoint],[18,21,19.5]);
assert.equal(sample.summary.target.toFixed(1), '97.5');
assert.equal(sample.summary.delta.toFixed(1), '11.5');
assert.deepEqual([sample.calories,sample.protein,sample.fatG,sample.carbG,sample.fiber,sample.water],[2410,141,63,320,34,3.3]);
assert.equal(test({waist:98}).bf, sample.bf);
assert.notEqual(test({abdomen:100}).bf, sample.bf);
assert.equal(test({sex:'female',abdomen:90}).bf, test({sex:'female'}).bf);
assert.notEqual(test({sex:'female',waist:92}).bf, test({sex:'female'}).bf);
assert.equal(test({weight:70,bodyfat:25}).lean,52.5);
assert.equal(test({age:17,bodyfat:25}),null);
assert.equal(test({age:19}),null);
assert.equal(test({age:19,bodyfat:21}),null);
assert.equal(test({age:20}).age,20);
assert.equal(test({age:20.5}),null);
assert.equal(limits('age',true).min,20);
assert.equal(test({age:80,bodyfat:23}).summary,null);
assert.equal(test({bodyfat:18}).summary.status,'healthy');
assert.equal(test({bodyfat:21.9}).summary.status,'healthy');
assert.equal(test({bodyfat:22}).summary.status,'above');
assert.equal(test({bodyfat:17.9}).summary.status,'below');
assert.equal(test({bodyfat:11}).summary.status,'below');
assert.equal(test({bodyfat:10.9}).summary.status,'below');
// Verify all printed ranges and the exact transitions, including fractional readings.
for(const [sex,from,to,expected] of [
  ['male',20,39,['2–5%','6–13%','14–17%','18–19%','20–24%','25%+']],
  ['male',40,59,['2–5%','6–13%','14–17%','18–21%','22–27%','28%+']],
  ['male',60,79,['2–5%','6–13%','14–17%','18–24%','25–29%','30%+']],
  ['female',20,39,['10–13%','14–20%','21–24%','25–32%','33–38%','39%+']],
  ['female',40,59,['10–13%','14–20%','21–24%','25–33%','34–39%','40%+']],
  ['female',60,79,['10–13%','14–20%','21–24%','25–35%','36–41%','42%+']]
]){
  const [low,high]=expected[3].match(/\d+/g).map(Number);
  for(const age of [from,to]){
    for(const [selected,range] of expected.entries()){
      const [min,max]=range.match(/\d+/g).map(Number);
      for(const bodyfat of [min,max===undefined?70:max+.9]){
        const {fatScale,summary}=test({age,sex,bodyfat});
        assert.deepEqual(Array.from(fatScale.rows,row=>row.range),expected);
        assert.deepEqual(Array.from(fatScale.rows,row=>row.selected),expected.map((_,i)=>i===selected));
        assert.equal(summary.midpoint,(low+high)/2);
        assert.equal(summary.status,selected===3?'healthy':selected<3?'below':'above');
      }
    }
  }
}
const belowMinimum=test({sex:'female',bodyfat:9.9}).fatScale;
assert.equal(belowMinimum.rows.length,6);
assert.ok(belowMinimum.belowMinimum&&!belowMinimum.rows.some(row=>row.selected));
for(const [height,abdomen,shown,key] of [[165,102,27.9,'fat_overweight'],[161,101,28,'fat_obesity']]){
  const r=test({height,abdomen});
  assert.equal(r.displayedFat,shown);
  assert.equal(r.fatScale.rows.find(row=>row.selected).key,key);
}
assert.equal(test({bodyfat:0}),null);
assert.equal(test({age:''}),null);
assert.equal(test({goal:'invalid'}),null);
for (const age of [20,44]) for(const sex of ['male','female']){
 const rows = assessment(test({age,sex}),x=>x);
 assert.equal(rows.filter(row=>row.selected).length,1);
}
assert.equal(canonicalValue('weight',150,true),68.0388555);
assert.equal(canonicalValue('height',66,true),167.64);
assert.deepEqual([...heightParts(167.64)],[5,6]);
assert.deepEqual([...heightParts(182.87)],[6,0]);
assert.equal(canonicalValue('waist',30,true),76.2);
assert.equal(canonicalValue('bodyfat',25,true),25);
assert.equal(canonicalValue('weight','',true),'');
assert.equal(canonicalValue('weight',limits('weight',true).min,true),25);
assert.equal(canonicalValue('height',limits('height',true).max,true),250);
assert.equal(test({height:167.64,weight:68.0388555,bodyfat:25}).lean,68.0388555*0.75);
console.log('FFS calculations OK');
