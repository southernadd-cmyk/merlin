import test from "node:test";
import assert from "node:assert/strict";
import {createScanAnnouncement} from "../scan-announcement.mjs";
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const choice=(id,label=id)=>({id,label});
const setup=(enabled=true)=>{
 const changes=[];let text="";
 const host={get textContent(){return text},set textContent(next){changes.push(next);text=next}};
 const live=createScanAnnouncement(host,enabled);
 return {host,live,changes,highlight:(item,state={},key="main")=>live.highlight(item,state,{key})};
};
const ticket=result=>({finished:Promise.resolve(result)});
test("disabled speech announces exact highlighted labels once, not neutral or parked",()=>{
 const {host,live,changes,highlight}=setup(false);
 highlight(null);assert.equal(host.textContent,"");
 highlight(choice("a","Row 1 · 12 available"));assert.equal(host.textContent,"Row 1 · 12 available");
 highlight(choice("a","Row 1 · 12 available"),{braked:true});
 highlight(choice("a","Row 1 · 12 available"),{braked:false});
 assert.deepEqual(changes,["Row 1 · 12 available"]);
 highlight(choice("a","Column 1 · A1 Merlin"),{},"column");assert.equal(host.textContent,"Column 1 · A1 Merlin");
 highlight(null,{parked:true});assert.equal(host.textContent,"");
 highlight(choice("a","Back"),{suspended:true});assert.equal(host.textContent,"");
 highlight(choice("a","Back"));live.clear();assert.equal(host.textContent,"");
});
test("enabled built-in speech does not duplicate successful or partially spoken labels",async()=>{
 const {host,live,highlight}=setup();
 highlight(choice("a","Spellbook"));
 for(const result of [{reason:"end",started:true},{reason:"error",started:true},{reason:"cancelled",started:false}]){
  const t=ticket(result);assert.equal(live.observe("Spellbook",t),t);await tick();assert.equal(host.textContent,"");
 }
});
test("failed start reports only the current exact label; redraw and re-enable are quiet",async()=>{
 for(const reason of ["disabled","unavailable","error","failed-to-start","timeout"]){
  const {host,live,changes,highlight}=setup();
  // Adapter can request speech before the fresh context paints.
  live.observe("Voice: Device English",ticket({reason,started:false}));
  highlight(choice("voice","Voice: Device English"));await tick();
  assert.equal(host.textContent,"Voice: Device English");
  highlight(choice("voice","Voice: Device English"),{braked:true});
  assert.deepEqual(changes,["Voice: Device English"]);
  live.speechEnabled(false);assert.equal(host.textContent,"Voice: Device English");
  live.speechEnabled(true);assert.equal(host.textContent,"");
  highlight(null);assert.equal(host.textContent,"");
 }
});
test("cancelled, superseded, neutral, and unrelated narration never leak stale text",async()=>{
 const {host,live,highlight}=setup();
 let finish;highlight(choice("a","Back"));live.observe("Back",{finished:new Promise(r=>finish=r)});
 await tick();highlight(null);highlight(choice("a","Back"),{},"other");finish({reason:"error",started:false});await tick();
 assert.equal(host.textContent,"");
 live.observe("Screen title. Screen explanation.",ticket({reason:"error",started:false}));await tick();assert.equal(host.textContent,"");
 live.observe("Back",ticket({reason:"error",started:false}));live.observe("Next screen",ticket({reason:"end",started:true}));await tick();assert.equal(host.textContent,"");
});
test("speech setting changes immediately mirror only the selected option without duplicate updates",()=>{
 const {host,live,changes,highlight}=setup();
 highlight(choice("tts","Text to Speech: On"));assert.equal(host.textContent,"");
 live.speechEnabled(false);assert.equal(host.textContent,"Text to Speech: On");
 highlight(choice("tts","Text to Speech: Off"));assert.equal(host.textContent,"Text to Speech: Off");
 live.speechEnabled(false);assert.equal(changes.length,2);
 live.speechEnabled(true);assert.equal(host.textContent,"");
});
