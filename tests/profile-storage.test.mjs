import test from "node:test";
import assert from "node:assert/strict";
import {saveKeys,browserSaveKeys,readSave,writeSave} from "../profile-storage.mjs";
import {readFileSync} from "node:fs";
const origin="https://example.com",a="a".repeat(32),b="b".repeat(32);
const keys=id=>saveKeys("?hubProfile="+id,true,origin,"/switch/",origin);
const legacy=saveKeys("",false,"","",origin);
test("battle and options are isolated by identity and standalone records survive",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 writeSave(storage,legacy.battle,{version:1,legacy:true});
 writeSave(storage,legacy.options,{level:8});
 const p1=keys(a),p2=keys(b);
 assert.equal(p1.battle,"switch-hub-save-v1:"+a+":merlin:battle");
 assert.equal(p1.options,"switch-hub-save-v1:"+a+":merlin:options");
 assert.equal(readSave(storage,p1.battle),null);
 writeSave(storage,p1.battle,{version:1,turn:2});
 writeSave(storage,p1.options,{level:2});
 assert.equal(readSave(storage,p2.battle),null);
 writeSave(storage,p2.battle,{version:1,turn:6});
 writeSave(storage,p2.options,{level:6});
 assert.deepEqual(readSave(storage,p1.battle),{version:1,turn:2});
 assert.deepEqual(readSave(storage,p1.options),{level:2});
 writeSave(storage,p2.battle,null);
 assert.equal(readSave(storage,p2.battle),null);
 assert.deepEqual(readSave(storage,p1.battle),{version:1,turn:2});
 assert.deepEqual(readSave(storage,legacy.battle),{version:1,legacy:true});
 assert.deepEqual(readSave(storage,legacy.options),{level:8});
});
test("invalid context never falls back to shared writes",()=>{
 const invalid=[
 saveKeys("?hubProfile="+a,false,origin,"/switch/",origin),
 saveKeys("?hubProfile="+a,true,"https://elsewhere.example","/switch/",origin),
 saveKeys("?hubProfile="+a,true,origin,"/other/",origin),
 saveKeys("?hubProfile=bad",true,origin,"/switch/",origin),
 saveKeys("?hubProfile="+a+"&hubProfile="+b,true,origin,"/switch/",origin)];
 for(const result of invalid){assert.deepEqual(result,{battle:null,options:null});assert.equal(writeSave({setItem(){throw Error("must not write")}},result.battle,{}),false)}
 assert.deepEqual(browserSaveKeys({location:{search:"?hubProfile="+a,origin},parent:{location:{origin,pathname:"/switch/"}}}),keys(a));
});
test("app routes both saves through adapter and manifest opts in",()=>{
 const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
 assert.match(app,/browserSaveKeys\(window\)/);
 assert.match(app,/readSave\(localStorage,key\)/);
 assert.match(app,/writeSave\(localStorage,key,value\)/);
 assert.doesNotMatch(app,/localStorage\.(getItem|setItem|removeItem)\(/);
 assert.equal(JSON.parse(readFileSync(new URL("../hub.config.json",import.meta.url),"utf8")).profileSaves,1);
});
