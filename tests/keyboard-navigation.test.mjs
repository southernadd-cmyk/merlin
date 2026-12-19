import {test} from "node:test";
import assert from "node:assert/strict";
import {keyboardEnabled,boardPage} from "../keyboard-navigation.mjs";
const origin="https://example.test";
const launch=(search,path="/switch/",parentOrigin=origin)=>({location:{search,origin},parent:{location:{origin:parentOrigin,pathname:path}}});
test("keyboard opt-in is unique, exact and limited to the same-origin Switch Hub",()=>{
 assert.equal(keyboardEnabled(launch("?hubKeyboard=1")),true);
 assert.equal(keyboardEnabled(launch("?hubKeyboard=1","/switch/index.html")),true);
 for(const q of ["","?hubKeyboard=0","?hubKeyboard=1&hubKeyboard=1","?hubKeyboard=true"])assert.equal(keyboardEnabled(launch(q)),false);
 for(const path of ["/bennyshub/","/switch/other.html","/switch"])assert.equal(keyboardEnabled(launch("?hubKeyboard=1",path)),false);
 assert.equal(keyboardEnabled(launch("?hubKeyboard=1","/switch/","https://other.test")),false);
 const standalone=launch("?hubKeyboard=1");standalone.parent=standalone;assert.equal(keyboardEnabled(standalone),false);
 const blocked=launch("?hubKeyboard=1");Object.defineProperty(blocked.parent,"location",{get(){throw Error("cross origin")}});assert.equal(keyboardEnabled(blocked),false);
});
test("board pages expose all entries and restore the actual selected row or square",()=>{
 const entries=Array.from({length:15},(_,i)=>({id:"square-"+i}));
 const all=Array.from({length:5},(_,i)=>boardPage(entries,i).items).flat();
 assert.deepEqual(all,entries);
 const restore=boardPage(entries,0,"square-13");
 assert.equal(restore.index,4);assert.equal(restore.pages,5);assert.ok(restore.items.some(a=>a.id==="square-13"));
 assert.equal(boardPage(entries,99).index,4);
 assert.deepEqual(boardPage([],0),{index:0,pages:1,items:[]});
});
