const {test}=require('node:test');
const assert=require('node:assert/strict');
const {decodeLaunch}=require('../bridge/protocol.cjs');
const spec={command:'python',args:['-u','C:\\My lessons\\hello & world.py'],cwd:'C:\\My lessons',cols:80,rows:24};
test('preserves paths and arguments without shell interpolation',()=>assert.deepEqual(decodeLaunch(JSON.stringify(spec)),spec));
test('rejects invalid dimensions',()=>assert.throws(()=>decodeLaunch(JSON.stringify({...spec,cols:0}))));
test('rejects non-string arguments',()=>assert.throws(()=>decodeLaunch(JSON.stringify({...spec,args:[1]}))));
test('rejects empty command',()=>assert.throws(()=>decodeLaunch(JSON.stringify({...spec,command:' '}))));
