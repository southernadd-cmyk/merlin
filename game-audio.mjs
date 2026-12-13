// Original retro-inspired cues. No sampled or copied Chaos audio.
// Use the hub's HTML5 SafeAudio path, never AudioContext.
export const modes=["Classic","Fantasy","Off"];
export function soundMode(options){return modes.includes(options.soundMode)?options.soundMode:options.sound===false?"Off":"Classic"}
const cues={select:[ [760,760,.045] ],magic:[[260,1450,.19],[1250,520,.12]],summon:[[440,440,.07],[660,660,.07],[990,990,.11]],fail:[[300,130,.18]],melee:[[220,75,.11],[115,70,.07]],ranged:[[1200,180,.16]],move:[[170,235,.05]],death:[[620,85,.25],[105,50,.15]],win:[[440,440,.09],[550,550,.09],[660,660,.09],[880,880,.19]],lose:[[440,440,.10],[330,330,.10],[165,165,.18]]};
const fantasy={select:"tick",magic:"chime",summon:"bank",fail:"nudge",melee:"bust",ranged:"pop",move:"hover",death:"lose",win:"win",lose:"lose"};
export function cueFor({effect="",spellEffect="",attackKind="",message="",title=""}){
 if(title==="Victory")return "win";if(title==="Defeat"||title==="Draw")return "lose";
 if(/prepares a spell\./i.test(message))return "magic";
 if(!effect&&!spellEffect&&!attackKind)return null;
 if(/\bfails?\b|\bmisses\b|\bresists\b|cannot strike|cannot move/i.test(message))return "fail";
 if(/\bdefeats\b|\bdestroys\b|\bshoots\b|\bperishes\b|\bdies\b/i.test(message))return "death";
 if(spellEffect||effect==="magic")return /summons|illusion|raises/i.test(message)?"summon":"magic";
 if(attackKind||effect==="combat")return attackKind==="ranged"?"ranged":"melee";
 if(effect==="move")return "move";return null;
}
export function classicWav(name){
 const notes=cues[name];if(!notes)return null;
 const rate=22050,count=Math.ceil(rate*(notes.reduce((s,n)=>s+n[2],0)+.015)),bytes=new Uint8Array(44+count*2),v=new DataView(bytes.buffer);
 const str=(o,s)=>{for(let i=0;i<s.length;i++)bytes[o+i]=s.charCodeAt(i)};
 str(0,"RIFF");v.setUint32(4,bytes.length-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,count*2,true);
 let at=0;for(const [f,g,d] of notes){const len=Math.floor(d*rate);let phase=0;for(let i=0;i<len;i++){phase+=(f+(g-f)*i/len)/rate;const envelope=Math.min(1,i/88,(len-i)/220);v.setInt16(44+2*at++,Math.round((phase%1<.5?1:-1)*envelope*7200),true)}}
 return "data:audio/wav;base64,"+btoa(String.fromCharCode(...bytes));
}
export function createGameAudio(safe,options){
 let last=null;const ready=new Set();let pending=null;
 function stop(){if(pending){const p=pending;pending=null;p.finish()}safe.stopAll()}
 function waitForEnd(element){if(!element||typeof element.addEventListener!=="function")return Promise.resolve();return new Promise(resolve=>{let timer;const finish=()=>{clearTimeout(timer);element.removeEventListener("ended",finish);element.removeEventListener("error",finish);element.removeEventListener("pause",finish);if(pending?.finish===finish)pending=null;resolve()};pending={finish};element.addEventListener("ended",finish);element.addEventListener("error",finish);element.addEventListener("pause",finish);timer=setTimeout(()=>{try{element.pause()}catch{}finish()},1000)})}

 function apply(){stop();safe.setEnabled(soundMode(options)!=="Off")}
 function play(cue,key=null){
  const mode=soundMode(options);if(!cue||mode==="Off"||(key!==null&&key===last))return;
  if(key!==null)last=key;
  if(mode==="Classic"){const id="merlin-classic-"+cue;if(!ready.has(id)){const uri=classicWav(cue);if(!uri)return;safe.preload(id,uri);ready.add(id)}return safe.play(id,cue==="select"?.22:.65)}
  else if(fantasy[cue])return safe.play(fantasy[cue],cue==="select"?.22:.55);
 }
 function cycle(){options.soundMode=modes[(modes.indexOf(soundMode(options))+1)%modes.length];options.sound=options.soundMode!=="Off";apply();return options.soundMode}
 apply();return {play,cycle,stop,sequence:(cue,key)=>{stop();return waitForEnd(play(cue,key))},reset:()=>{last=null}};
}
