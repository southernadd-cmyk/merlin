export const W=15,H=10;
export const grid=Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)}));
export const same=(a,b)=>a.x===b.x&&a.y===b.y;
export const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))+.5*Math.min(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const creatures=[
["Giant Rat",1,0,0,1,3,8,2,100,0],["King Cobra",4,0,0,1,1,6,1,90,1],["Dire Wolf",3,0,0,2,3,7,2,90,-1],["Goblin",2,0,0,4,1,4,4,90,-1],["Orc",2,0,0,1,1,4,4,100,-1],["Lion",6,0,0,4,4,8,3,60,1],["Elf",1,2,6,2,1,5,7,70,2],["Ogre",4,0,0,7,1,3,6,70,-1],["Bear",6,0,0,7,2,6,2,60,1],["Horse",1,0,0,3,4,8,1,90,1],["Unicorn",5,0,0,4,4,9,7,60,2],["Centaur",1,2,4,3,4,5,5,70,1],["Pegasus",2,0,0,4,5,6,7,60,2],["Gryphon",3,0,0,5,5,5,6,60,1],["Bat",1,0,0,1,5,9,4,80,-1],["Red Dragon",7,3,5,9,3,4,5,10,-2],["Golden Dragon",9,5,4,9,3,5,5,10,2],["Skeleton",3,0,0,2,1,3,4,70,-1],["Zombie",1,0,0,1,1,2,3,90,-1]];
const flyers=new Set(["Pegasus","Gryphon","Bat","Red Dragon","Golden Dragon"]);
export const spells=Object.fromEntries(creatures.map(([name,attack,ranged,range,defence,move,maneuver,resist,chance,align])=>[name,{name,kind:"summon",attack,ranged,range,defence,move,maneuver,resist,chance,align,flying:flyers.has(name),undead:["Skeleton","Zombie"].includes(name)}]));
Object.assign(spells,{"Disbelieve":{name:"Disbelieve",kind:"disbelieve",chance:100,align:0},"Magic Bolt":{name:"Magic Bolt",kind:"damage",chance:100,align:0,range:6},"Lightning":{name:"Lightning",kind:"damage",chance:100,align:0,range:4},"Law-1":{name:"Law-1",kind:"self",chance:80,align:2},"Chaos-1":{name:"Chaos-1",kind:"self",chance:80,align:-2}});
const names=["Merlin","Morgana","Mordred","Nimue","Circe","Blaise","Taliesin","Viviane"],starts=[[1,4],[13,4],[7,1],[7,8],[1,1],[13,8],[1,8],[13,1]];
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const die=s=>1+Math.floor(random(s)*10);
export const alive=s=>s.units.filter(u=>!u.dead);
export const at=(s,p)=>alive(s).find(u=>same(u,p));
export const wizard=(s,i)=>alive(s).find(u=>u.wizard&&u.owner===i);
export const getUnit=(s,id)=>alive(s).find(u=>u.id===id);
export const say=(s,m)=>{s.log.push(m);if(s.log.length>100)s.log.shift();return m};
export function createGame(count=4,level=4,seed=Date.now()>>>0){
 const s={version:1,seed:seed>>>0,level,round:1,phase:"cast",alignment:0,players:[],units:[],nextId:1,log:[]};
 const pool=Object.keys(spells).filter(n=>n!=="Disbelieve");
 for(let i=0;i<Math.min(8,Math.max(2,count));i++){
 const hand=Array.from({length:12},()=>pool[Math.floor(random(s)*pool.length)]);
 s.players.push({id:i,name:names[i],hand,alive:true});
 const [x,y]=starts[i];s.units.push({id:s.nextId++,owner:i,name:names[i],wizard:true,x,y,attack:2,defence:3,move:1,maneuver:6,resist:6,ranged:0,range:0,remaining:1});
 }
 say(s,"Round 1. Choose Merlin's spell.");return s;
}
export function chance(s,name){const p=spells[name];return Math.max(10,Math.min(100,p.chance+Math.sign(p.align)*Math.trunc(s.alignment/2)*10))}
export function los(s,a,b){const n=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));for(let i=1;i<n;i++){if(at(s,{x:Math.round(a.x+(b.x-a.x)*i/n),y:Math.round(a.y+(b.y-a.y)*i/n)}))return false}return true}
export function castTargets(s,owner,name){const w=wizard(s,owner),p=spells[name];if(!w||!p)return[];if(p.kind==="self")return [{x:w.x,y:w.y}];if(p.kind==="summon")return grid.filter(t=>!at(s,t)&&distance(w,t)<=1.5);return alive(s).filter(t=>t.owner!==owner&&(p.kind==="disbelieve"?!t.wizard:distance(w,t)<=p.range&&los(s,w,t))).map(({x,y})=>({x,y}))}
function kill(s,u){u.dead=true;if(u.wizard){s.players[u.owner].alive=false;for(const a of alive(s).filter(a=>a.owner===u.owner))a.dead=true;say(s,u.name+" falls. Their creations vanish.")}}
export function terminal(s){const living=s.players.filter(p=>p.alive);if(!s.players[0].alive||living.length===1){s.phase="over";s.winner=living.length===1?living[0].name:null;say(s,s.players[0].alive?"Merlin wins the battle!":"Merlin has fallen.");return true}return false}
export function cast(s,owner,name,t,illusion=false){
 const p=spells[name],w=wizard(s,owner),hand=s.players[owner]?.hand;
 if(!w||!p||!hand||s.phase!=="cast"||name!=="Disbelieve"&&!hand.includes(name)||!castTargets(s,owner,name).some(a=>same(a,t)))return false;
 if(name!=="Disbelieve")hand.splice(hand.indexOf(name),1);
 if(!(illusion&&p.kind==="summon")&&random(s)*100>=chance(s,name)){say(s,w.name+"'s "+name+" fails.");return true}
 if(p.kind==="summon"){s.units.push({...p,id:s.nextId++,owner,x:t.x,y:t.y,illusion:!!illusion,remaining:p.move});say(s,w.name+" summons "+name+".")}
 else if(p.kind==="disbelieve"){const u=at(s,t);if(u.illusion){u.dead=true;say(s,w.name+" exposes "+u.name+" as an illusion.")}else say(s,u.name+" is real.")}
 else if(p.kind==="damage"){const u=at(s,t);if((name==="Lightning"?6:3)+die(s)>u.defence+die(s)){say(s,w.name+" strikes "+u.name+".");kill(s,u)}else say(s,u.name+" survives "+name+".")}
 else say(s,w.name+" casts "+name+".");
 if(p.kind!=="disbelieve")s.alignment=Math.max(-9,Math.min(9,s.alignment+p.align));
 terminal(s);return true
}
function aiCast(s,owner){
 const w=wizard(s,owner);if(!w||s.phase==="over")return;
 const opts=[];for(const name of new Set(["Disbelieve",...s.players[owner].hand])){const p=spells[name];for(const t of castTargets(s,owner,name)){
 const u=at(s,t);let score=random(s)*(9-s.level)*.5;
 if(p.kind==="summon")score+=2+(p.attack+p.defence)*.25+chance(s,name)/100;else if(p.kind==="damage")score+=u.wizard?8:4;else if(p.kind==="disbelieve")score+=u.attack*.35;else score+=.1;
 opts.push({name,t,score,illusion:p.kind==="summon"&&chance(s,name)<50&&random(s)<.6})
 }}
 opts.sort((a,b)=>b.score-a.score);if(opts.length){const o=opts[0];cast(s,owner,o.name,o.t,o.illusion)}
}
export function beginMovement(s){if(s.phase!=="cast")return;for(let i=1;i<s.players.length;i++){aiCast(s,i);if(s.phase==="over")return}for(const u of alive(s)){u.remaining=u.move;u.shot=false}s.phase="move";say(s,"Movement phase. Choose Merlin or a summoned creature.")}
export function legalMoves(s,u){if(!u||u.remaining<=0)return[];return grid.filter(t=>{const d=distance(u,t),v=at(s,t);return d>0&&d<=(u.flying?u.remaining:1.5)&&(!v||v.owner!==u.owner)})}
export function move(s,id,t){const u=getUnit(s,id);if(s.phase!=="move"||!u||!legalMoves(s,u).some(a=>same(a,t)))return false;
 const v=at(s,t);if(v){u.remaining=0;if(v.undead&&!u.undead){say(s,u.name+" cannot strike the undead.");return true}if(u.attack+die(s)>v.defence+die(s)){say(s,u.name+" defeats "+v.name+".");kill(s,v);u.x=t.x;u.y=t.y}else say(s,u.name+" fails to defeat "+v.name+".")}else{u.remaining=u.flying?0:u.remaining-1;u.x=t.x;u.y=t.y;say(s,u.name+" moves to "+cell(t)+".")}terminal(s);return true}
export const shots=(s,u)=>u&&u.ranged&&!u.shot?alive(s).filter(v=>v.owner!==u.owner&&distance(u,v)<=u.range&&los(s,u,v)):[];
export function shoot(s,id,t){const u=getUnit(s,id),v=at(s,t);if(s.phase!=="move"||!u||!v||!shots(s,u).some(a=>a.id===v.id))return false;u.shot=true;u.remaining=0;if(v.undead&&!u.undead){say(s,u.name+" cannot strike the undead.");return true}if(u.ranged+die(s)>v.defence+die(s)){say(s,u.name+" shoots "+v.name+".");kill(s,v)}else say(s,u.name+"'s shot misses.");terminal(s);return true}
export function endRound(s){if(s.phase!=="move")return;for(let i=1;i<s.players.length;i++){for(const u of alive(s).filter(u=>u.owner===i)){while(u.remaining>0&&s.phase==="move"){
 const targets=alive(s).filter(v=>v.owner!==i);if(!targets.length)break;const options=legalMoves(s,u).map(t=>{const v=at(s,t);return {t,score:v?(v.wizard?-20:-8):Math.min(...targets.map(a=>distance(a,t)))+random(s)*.4}}).sort((a,b)=>a.score-b.score);if(!options.length)break;move(s,u.id,options[0].t);
 }if(s.phase==="over")return;const v=shots(s,u)[0];if(v)shoot(s,u.id,v);if(s.phase==="over")return;}}
 s.round++;s.phase="cast";say(s,"Round "+s.round+". Choose Merlin's spell.");}
export const cell=p=>String.fromCharCode(65+p.x)+(p.y+1);
export const alignment=s=>s.alignment===0?"Neutral":s.alignment>0?"Law "+s.alignment:"Chaos "+(-s.alignment);
export function describe(s,p){const u=at(s,p);return cell(p)+": "+(u?s.players[u.owner].name+"'s "+(u.wizard?"wizard":u.name)+(u.owner===0&&u.illusion?", illusion":""):"empty");}
