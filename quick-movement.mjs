// Presentation only. A player may opt into quick ordinary creature moves;
// risky or special moves continue to require the normal confirmation.
import * as R from "./rules.mjs";
export function quickMoveAllowed(s,u,t,enabled){
 if(!enabled||!u||s.phase!=="move"||u.owner!==0||u.wizard||u.stationary||u.flying||u.engaged||R.riderOf(s,u))return false;
 if(R.distance(u,t)>1.5||R.at(s,t)||R.terrainAt(s,t)||R.corpseAt(s,t))return false;
 if(!R.legalMoves(s,u).some(p=>p.x===t.x&&p.y===t.y))return false;
 return !R.alive(s).some(v=>(v.owner!==u.owner||v.hazard)&&(R.distance(u,v)<=1.5||R.distance(t,v)<=1.5));
}
