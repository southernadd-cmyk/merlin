import * as R from "../rules.mjs";
export function battle({level=4,seed=1,count=4,isolated=false,safeMode=false}={}){
 const s=R.createGame(count,isolated?8:level,seed,safeMode);
 // Controlled comparison: identical stats, HP, opening deals and benchmark
 // policy across levels; only rival decision profiles vary.
 if(isolated){for(const u of s.units)Object.assign(u,{attack:3,defence:3,maneuver:5,resist:7,hp:1,maxHP:1});for(const p of s.players){p.ability=0;p.aiLevel=p.id===0?4:level}}
 else s.players[0].aiLevel=4;
 const metrics={level,seed,count,isolated,safeMode,casts:0,failures:0,passes:0,attacks:0,moves:0,firstRoundDeaths:0,spells:{},rounds:0,winner:null,draw:false,merlinAlive:true};
 const check=()=>{const units=R.alive(s);if(new Set(units.map(R.cell)).size!==units.length)throw Error("Occupied square collision "+JSON.stringify({level,seed,round:s.round}));if(s.safeMode&&!s.players[0].alive)throw Error("Safe Mode death");if(s.level<7&&s.round===1&&s.players.some(p=>!p.alive))throw Error("Protected first-round death")};
 const phase=kind=>{if(!R.startRivals(s,kind))throw Error("Cannot start "+kind);s.rivalTurn.owner=0;let steps=0;while(s.rivalTurn){if(++steps>5000)throw Error("Phase exceeded event limit "+JSON.stringify({level,seed,kind,round:s.round}));const e=R.advanceRivals(s);if(e){if(e.caption.includes(" casts ")){metrics.casts++;metrics.spells[e.spellEffect]=(metrics.spells[e.spellEffect]||0)+1;if(e.lines.some(l=>l.endsWith(" fails.")))metrics.failures++}if(e.lines.some(l=>l.endsWith(" passes casting.")))metrics.passes++;if(e.attackKind)metrics.attacks++;else if(e.effect==="move")metrics.moves++}check()}};
 while(s.phase!=="over"){if(s.round>R.turnLimit(s))throw Error("Round limit exceeded");phase("cast");if(s.phase==="move")phase("move");if(!metrics.firstRoundRecorded&&(s.round>1||s.phase==="over")){metrics.firstRoundDeaths=s.players.filter(p=>!p.alive).length;metrics.firstRoundRecorded=true}}
 metrics.rounds=s.round;metrics.winner=s.winner;metrics.draw=!!s.draw;metrics.merlinAlive=s.players[0].alive;delete metrics.firstRoundRecorded;return metrics
}
export function aggregate(rows){return Array.from({length:8},(_,i)=>{const level=i+1,a=rows.filter(r=>r.level===level),n=a.length,sum=k=>a.reduce((s,r)=>s+r[k],0);return {level,battles:n,merlinWins:a.filter(r=>r.winner==="Merlin").length,merlinDefeats:a.filter(r=>!r.merlinAlive).length,rivalWins:a.filter(r=>r.winner&&r.winner!=="Merlin").length,draws:a.filter(r=>r.draw).length,merlinSurvivals:a.filter(r=>r.merlinAlive).length,meanRounds:n?+(sum("rounds")/n).toFixed(2):0,casts:sum("casts"),failures:sum("failures"),passes:sum("passes"),attacks:sum("attacks"),moves:sum("moves"),firstRoundDeaths:sum("firstRoundDeaths")}})}
