// UI-only signals: no effects on the deterministic rules or local battle saves.
export function spellSignals(result){
 if(!result||result.owner!==0)return [];
 const unlock=achievementId=>({type:"hub-achievement-unlocked",achievementId});
 const signals=[unlock("apprentice")];
 if(result.kind==="summon"&&!result.illusion){
  signals.push({type:"hub-achievement-progress",eventId:"creature-summoned",occurrenceId:result.name});
  if(["Green Dragon","Red Dragon","Golden Dragon"].includes(result.name))signals.push(unlock("dragon-master"));
 }
 if(result.kind==="raise")signals.push(unlock("necromancer"));
 return signals;
}
export function victorySignals(previousPhase,battle){
 return previousPhase!=="over"&&battle?.phase==="over"&&!battle.demo&&!battle.draw&&battle.players?.[0]?.alive&&battle.players.filter(p=>p.alive).length===1
  ?[{type:"hub-achievement-unlocked",achievementId:"archmage"}]:[];
}
export function publish(signals){
 if(typeof window==="undefined"||window.parent===window)return;
 for(const signal of signals)try{window.parent.postMessage(signal,window.location.origin)}catch{}
}
