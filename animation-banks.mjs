import {spriteMap} from "./approved-sprites.mjs";
// Optional authored frame banks. Absent banks preserve approved standing art.
export const frameCounts=Object.freeze({walk:4,fly:4,melee:3,ranged:3,cast:4,death:4});
const banks=new Map();
export function frameIndex(action,progress){const count=frameCounts[action];return count?Math.min(count-1,Math.max(0,Math.floor(progress*count))):0}
export function animationCell(action,dir,progress){return {column:frameIndex(action,progress),row:Math.max(0,Math.min(3,dir|0))}}
// Request each visible character's animations once, without delaying the menu.
const requested=new Set();
let requestsEnabled=true;
export function setAnimationRequestsEnabled(enabled){requestsEnabled=enabled}
let manifest;
async function loadCharacter(name){
 if(!manifest)manifest=fetch(new URL("animation-manifest.json",import.meta.url))
  .then(response=>response.ok?response.json():null).catch(()=>null);
 const data=await manifest;
 if(data?.cell!==96||!data.banks||!Object.hasOwn(data.banks,name))return;
 for(const [action,file] of Object.entries(data.banks[name]??{})){
  if(!Object.hasOwn(frameCounts,action)||typeof file!=="string"||!/^anim-[a-z0-9-]+\.png$/.test(file))continue;
  const im=new Image();
  im.fetchPriority="low";
  im.onload=()=>{
   if(im.naturalWidth===96*frameCounts[action]&&im.naturalHeight===384)banks.set(name+":"+action,im);
  };
  im.src=new URL(file,import.meta.url).href;
 }
}
export function paintAnimation(ctx,name,dir,pose,x=0,y=0,size=96){
 if(requestsEnabled&&!requested.has(name)&&Object.hasOwn(spriteMap,name)){requested.add(name);void loadCharacter(name)}
 if(!pose)return false;const im=banks.get(name+":"+pose.action);if(!im)return false;
 const {column,row}=animationCell(pose.action,dir,pose.progress);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,column*96,row*96,96,96,x,y,size,size);return true
}
