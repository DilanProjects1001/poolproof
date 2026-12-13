const assert=require('node:assert/strict')
const {valid,table}=require('./model.js')
const example={buys:4,sells:5,buyers:3,sellers:4,unique:5,usd:840,change:21}
assert.ok(valid(example))
for (const row of [null,{...example,unique:8},{...example,buyers:6},{...example,unique:3},{...example,unique:4.2},{...example,sells:-1}])assert.ok(!valid(row))
const item=(address,t,created='2026-12-10T11:00:00Z')=>({address,created,windows:{h1:t,h24:t}})
const d={asOf:'2026-12-11T12:00:00Z',solUsd:60,sol24:10,trending:[item('a',example),item('a',example),item('b',{...example,unique:6,buys:3}),item('c',{...example,buys:10,unique:5},'2026-12-11T11:59:00Z'),item('z',null)]}
const [a,b,c,...others]=table(d,'trending','h1')
assert.equal(others.length,0)
assert.equal(a.both,2);assert.equal(a.buyOnly,1);assert.equal(a.sellOnly,2)
assert.equal(a.native,14)
assert(Math.abs(a.relative-10)<1e-8)
assert.equal(b.swapRank,3);assert.equal(b.walletRank,1);assert.equal(b.move,2)
assert.equal(c.walletRank,a.walletRank);assert.equal(c.relative,null);assert.equal(c.partial,true)
assert.equal(table({...d,sol24:null},'trending','h1')[0].relative,null)
global.window={}
require('./snapshot.js')
let count=0
for(const k of ['trending','fresh'])for(const t of ['m5','h1','h6','h24']){
 const rows=table(window.POOL_DATA,k,t)
 for (const row of rows){
  assert.equal(row.buyOnly+row.both+row.sellOnly,row.unique)
  assert.equal(row.beyond+row.unique,row.swaps)
  assert(row.multiple>=1)
  assert(row.swapRank<=rows.length&&row.walletRank<=rows.length)
  count++
 }
}
assert(count>0)
console.log('Model and snapshot checks passed · '+count+' pool windows')
