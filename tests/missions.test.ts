import {test} from 'node:test';import assert from 'node:assert/strict';
import {missionSources,missionChecks,missions,editableFiles} from '../features/practice/missions';
test('four missions have different broken starters and real cumulative acceptance suites',()=>{
 assert.equal(missions.length,4);
 for(let stage=1;stage<=4;stage++){
  const solved=missionSources(stage,true),starter=missionSources(stage,false);
  assert.notDeepEqual(starter,solved);assert.ok(Object.keys(solved).every(k=>k.startsWith('src/')));
  assert.ok(editableFiles(stage).length>0);assert.match(missionChecks(stage),/supertest/);assert.match(missionChecks(stage),/node:test/);
 }
});
