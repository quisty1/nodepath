import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTree, runtimeIssue } from '../features/practice/runtime';
test('mount preserves multi-file source paths', () => {
  const tree = toTree({'src/main.ts':'hello','package.json':'{}'});
  assert.deepEqual(tree['src'], {directory:{'main.ts':{file:{contents:'hello'}}}});
});
test('imported project cannot escape its root', () => {
  for (const path of ['../escape.ts','/etc/passwd','src/../../escape','__proto__/x','src\\bad.ts']) {
    assert.throws(() => toTree({[path]:'unsafe'}));
  }
});
test('missing isolation produces actionable incompatibility instead of pass', () => {
  assert.match(runtimeIssue({isolated:false,wasm:true,shared:true})!, /отдельной вкладке/);
  assert.equal(runtimeIssue({isolated:true,wasm:true,shared:true}), null);
});
