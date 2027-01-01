import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile('shared/voice-manager.js','utf8');
const remote={name:'Cloud',lang:'en-GB',localService:false},local={name:'Device',lang:'en-GB',localService:true};
function fixture({offline=true,available=[remote,local],online=true}={}){
 const calls=[],saved={ttsEnabled:true,voiceIndex:0,voiceName:'Cloud',rate:1,pitch:1,volume:1},window={location:{search:offline?'?hubOffline=1':''},navigator:{onLine:online},NarbePlatform:{speech:{getVoices:()=>available,onVoicesChanged(){},cancel(){},speak(text,opts){calls.push(['native',text,opts.voice?.name]);return {started:Promise.resolve(true),finished:Promise.resolve({reason:'end',started:true}),cancel(){}}}},settings:{open:()=>({readCached:()=>saved,save:p=>{calls.push(['save',p]);return p}})}}};
 window.parent={SwitchHubSpeech:{version:1,speak(w,t,done){calls.push(['bridge',t]);queueMicrotask(()=>done('ended'));return true},cancel(){}}};
 vm.runInNewContext(source,{window,console,setTimeout,clearTimeout,URLSearchParams});return {voice:window.NarbeVoiceManager,calls,saved};
}
test('pinned download uses only a local device voice and leaves saved online choice',async()=>{const f=fixture();assert.equal((await f.voice.speak('Spellbook').finished).reason,'end');assert.equal((await f.voice.speak('Help',{force:true}).finished).reason,'end');assert.deepEqual(f.calls,[['native','Spellbook','Device'],['native','Help','Device']]);assert.equal(f.voice.getSettings().voiceName,'Cloud');assert.equal(f.voice.getOfflineVoice().name,'Device')});
test('no local voice finishes immediately, never calls cloud/native or persists a preference',async()=>{for(const init of [{available:[remote]},{offline:false,online:false,available:[remote]}]){const f=fixture(init);const t=f.voice.speak('Wait for speech');assert.equal(await t.started,false);assert.equal((await t.finished).reason,'unavailable');assert.equal((await f.voice.speak('Help',{force:true}).finished).reason,'unavailable');assert.deepEqual(f.calls,[]);assert.equal(f.voice.getSettings().voiceName,'Cloud')}});
test('connected launch still uses shared Hub speech and explicit native Help as before',async()=>{const f=fixture({offline:false});assert.equal((await f.voice.speak('Wizard').finished).reason,'end');await f.voice.speak('Help',{force:true}).finished;assert.deepEqual(f.calls,[['bridge','Wizard'],['native','Help','Cloud']])});
