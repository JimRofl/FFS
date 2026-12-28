// Run with Node.js 18+ from the project root. No external dependencies.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {calculate, PRESET, assessment} = require('node:vm').runInNewContext(
  readFileSync(__dirname + '/model.js', 'utf8') + '\n;({calculate, PRESET, assessment})'
);
const test = changes => calculate({...PRESET, ...changes});
const sample = test({});
assert.equal(sample.bf.toFixed(1), '28.0');
assert.equal(sample.lean.toFixed(1), '78.5');
assert.equal(sample.summary.target.toFixed(1), '97.5');
assert.equal(sample.summary.delta.toFixed(1), '11.5');
assert.deepEqual([sample.calories,sample.protein,sample.fatG,sample.carbG,sample.fiber,sample.water],[2410,141,63,320,34,3.3]);
assert.equal(test({waist:98}).bf, sample.bf);
assert.notEqual(test({abdomen:100}).bf, sample.bf);
assert.equal(test({sex:'female',abdomen:90}).bf, test({sex:'female'}).bf);
assert.notEqual(test({sex:'female',waist:92}).bf, test({sex:'female'}).bf);
assert.equal(test({weight:70,bodyfat:25}).lean,52.5);
assert.equal(test({age:17,bodyfat:25}).calories,null);
assert.equal(test({age:19}).bf,null);
assert.equal(test({age:80,bodyfat:23}).summary,null);
assert.equal(test({bodyfat:18}).summary.status,'healthy');
assert.equal(test({bodyfat:21.9}).summary.status,'healthy');
assert.equal(test({bodyfat:22}).summary.status,'above');
assert.equal(test({bodyfat:17.9}).summary.status,'below');
assert.equal(test({bodyfat:0}),null);
assert.equal(test({age:''}),null);
assert.equal(test({goal:'invalid'}),null);
for (const age of [15,44]) for(const sex of ['male','female']){
 const rows = assessment(test({age,sex}),x=>x);
 assert.equal(rows.filter(row=>row.selected).length,1);
}
console.log('FFS calculations OK');
