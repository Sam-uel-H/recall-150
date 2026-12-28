import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clean,analyze,parseData,backup,put,remove} from '../src/model.ts'
import {mergeProgress} from '../src/sync.ts'
const day='2026-02-12'
const both={lc:{rows:[{slug:'two-sum',date:day},{id:1},{id:1,date:day},{id:20000}]},nc:{rows:[{name:'Two Sum'},{name:'Valid Anagram'}]}}
const merge=(data=clean(),payload=both)=>mergeProgress(data,payload,day).data
test('both providers, same day, repeated launches, and non-list problems',()=>{
  const result=merge()
  assert.equal(result.attempts.length,2)
  assert.deepEqual(merge(result),result)
  const state=analyze(result,day)
  assert.equal(state.completed.length,2)
  assert.equal(state.unrated,2)
  assert.equal(state.newToday,1)
  assert.equal(state.solo,0)
  assert.deepEqual(state.due.map(x=>x.id),[242])
  assert.equal(state.due[0].due,day)
  assert.equal(analyze(result,'2026-02-13').due.length,2)
})
test('a manual rating and notes take priority over automatic imports',()=>{
  const a={id:'user',problem:1,result:'comfortable',date:day,notes:'my work',minutes:17}
  const data=merge(put(clean(),a))
  assert.deepEqual(data.attempts.filter(v=>v.problem===1),[a])
  assert.equal(analyze(data,day).solo,1)
  assert.equal(analyze(data,day).items.find(p=>p.id===1).interval,7)
})
test('unavailable sites never remove records, other sources still work, later review counts once',()=>{
  const before=merge()
  const result=merge(before,{lc:{error:'offline'},nc:{rows:[{name:'Reverse Linked List'}]}})
  assert.equal(result.attempts.length,3)
  assert.equal(merge(result,{lc:{rows:[{id:1,date:'2026-02-01'}]}}).attempts.length,4)
  assert.deepEqual(merge(result,{}),result)
})
test('original date can enrich an undated solve without an extra repetition',()=>{
  const result=merge(merge(clean(),{nc:both.nc}),both)
  assert.equal(result.attempts.length,2)
  assert.equal(result.attempts.find(a=>a.problem===1).date,day)
  assert.deepEqual(merge(result),result)
})
test('deleted imports stay deleted and sync state round trips through backup',()=>{
  const deleted=remove(merge(),'lc-1-'+day)
  const restored=parseData(backup(deleted),day)
  assert.equal(merge(restored).attempts.length,1)
  assert.equal(restored.sync.lc,day)
  assert.throws(()=>parseData(backup({...restored,sync:{profile:{skills:'bad'}}}),day))
})
test('skills are validated and survive incomplete responses',()=>{
  const profile={levels:[2,3,1],submissions:25,languages:[['Python3',6]],skills:[['Array',3]],asOf:day}
  const saved=merge(clean(),{lc:{...both.lc,stats:profile}})
  assert.deepEqual(merge(parseData(backup(saved),day)).sync.profile,profile)
})
