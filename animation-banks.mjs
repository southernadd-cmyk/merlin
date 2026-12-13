import {spriteMap} from "./approved-sprites.mjs";
// Optional authored frame banks. Absent banks preserve approved standing art.
export const frameCounts=Object.freeze({walk:4,fly:4,melee:3,ranged:3,cast:4,death:4});
const banks=new Map();
export function frameIndex(action,progress){const count=frameCounts[action];return count?Math.min(count-1,Math.max(0,Math.floor(progress*count))):0}
export function animationCell(action,dir,progress){return {column:frameIndex(action,progress),row:Math.max(0,Math.min(3,dir|0))}}
export async function loadAnimationBanks(){
 let manifest;try{const response=await fetch(new URL("animation-manifest.json",import.meta.url));if(!response.ok)return 0;manifest=await response.json()}catch{return 0}
 if(manifest.cell!==96||!manifest.banks)return 0;
 await Promise.all(Object.entries(manifest.banks).flatMap(([name,actions])=>!Object.hasOwn(spriteMap,name)?[]:Object.entries(actions).map(async([action,file])=>{
 if(!Object.hasOwn(frameCounts,action)||typeof file!=="string"||!/^anim-[a-z0-9-]+\.png$/.test(file))return;
 const im=new Image();await new Promise(resolve=>{im.onload=()=>{if(im.naturalWidth===96*frameCounts[action]&&im.naturalHeight===384)banks.set(name+":"+action,im);resolve()};im.onerror=resolve;im.src=new URL(file,import.meta.url).href});
 })));return banks.size
}
export function paintAnimation(ctx,name,dir,pose,x=0,y=0,size=96){
 if(!pose)return false;const im=banks.get(name+":"+pose.action);if(!im)return false;
 const {column,row}=animationCell(pose.action,dir,pose.progress);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,column*96,row*96,96,96,x,y,size,size);return true
}
