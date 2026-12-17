import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('hub display receiver validates messages and leaves local options unchanged',()=>{
 const source=fs.readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
 const block=source.slice(source.indexOf('let hubDisplay=null'),source.indexOf('function load(key)'));
 const parent={},classes={},g={dataset:{},classList:{toggle:(k,v)=>classes[k]=v}};let paints=0;
 const ctx={window:{parent},location:{origin:'https://example.test'},$:()=>g,options:{large:false,contrast:false},current:null,demo:null,game:null,focus:null,boardMode:null,scene:()=>paints++};
 vm.runInNewContext(block+';this.receive=receiveHubDisplay;',ctx);
 const msg={source:parent,origin:ctx.location.origin,data:{type:'switch-hub-display-settings-changed',settings:{highContrast:true,largeText:true,reducedMotion:true,highlight:'pink'}}};
 ctx.receive({...msg,source:{}});ctx.receive({...msg,origin:'https://invalid.test'});ctx.receive({...msg,data:{...msg.data,settings:{...msg.data.settings,highlight:'invalid'}}});assert.equal(paints,0);
 ctx.receive(msg);assert.equal(classes.large,true);assert.equal(classes.contrast,true);assert.equal(g.dataset.hubMotion,'true');assert.equal(g.dataset.hubHighlight,'pink');assert.deepEqual(ctx.options,{large:false,contrast:false});
 ctx.receive({...msg,data:{...msg.data,settings:{highContrast:false,largeText:false,reducedMotion:false,highlight:'cyan'}}});assert.equal(classes.large,false);assert.equal(classes.contrast,false);assert.equal(g.dataset.hubMotion,'false');assert.equal(g.dataset.hubHighlight,'cyan');
});
