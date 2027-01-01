import {paintAnimation,setAnimationRequestsEnabled} from "./animation-banks.mjs";
import {travelPose,arrivalPose,fallPose,corpseFallPose,resurrectionPose,actionProgress,deathProfile,creatureFallProgress,disappearancePose,timing} from "./animation-poses.mjs";
import {wizardCanvas,approvedMount} from "./approved-equipment.mjs";
import {loadApproved,paintApproved,directionFor} from "./approved-sprites.mjs";
import {spells} from "./spell-data.mjs";
import {loadSpellArt,paintSpellArt,paintTerrainArt} from "./approved-spells.mjs";
import {paintSpell} from "./spell-effects.mjs";
import {paintAttack,attackStyle} from "./attack-effects.mjs";
import {composeMounted} from "./mounted-art.mjs";
import {paintOwnership,paintOwnershipBadge} from "./ownership-bases.mjs";
import {wizardArtReady} from "./lpc-wizards.mjs";
import {connectedKinds,connectionMask,paintConnections} from "./terrain-connections.mjs";
import {W,H,alive,cell,exposedCorpses,terrain,riderOf} from "./rules.mjs";
import {paintCreature,paintWizard} from "./pixel-art.mjs";
import {boardLayout,squareFromPoint,cameraBounds,coordinateTrack} from "./board-view.mjs";
import {makeDecorations,decorationSlots} from "./lpc-decorations.mjs";
import {makeLpcCreatures} from "./lpc-creatures.mjs";
import {makeMountArt,horseFrame,boarSlot} from "./lpc-mounts.mjs";
import {makeUndeadArt} from "./lpc-undead.mjs";
import {makeAnimalArt} from "./lpc-animals.mjs";
import {makeFantasyArt} from "./fantasy-creatures.mjs";
import {makeWingedArt} from "./winged-creatures.mjs";
import {makeHumanoidArt} from "./lpc-humanoids.mjs";
import {makeSpiritArt} from "./spirit-creatures.mjs";
const humanoids=makeHumanoidArt(()=>paintFrame());
wizardArtReady.then(ok=>{if(ok)paintFrame()});
const spirits=makeSpiritArt(()=>paintFrame());
const winged=makeWingedArt(()=>paintFrame());
const fantasy=makeFantasyArt(()=>paintFrame());
const animals=makeAnimalArt(()=>paintFrame());
const undead=makeUndeadArt(()=>paintFrame());
const mounts=makeMountArt(()=>paintFrame());
const lpcCreatures=makeLpcCreatures(()=>paintFrame());
const lpc=makeDecorations(()=>paintFrame());
const colors=["#e5cc77","#bd5355","#8bc6ee","#c7a0e2","#83cb79","#df9456","#d9d9df","#ec8db7"];
const canvas=document.querySelector("#fallback"),host=document.querySelector("#three"),overlay=document.querySelector("#board-overlay");
let targets=[],tap=null,project2d=null,lastCue="",spellCue=null,attackCue=null,lastPositions=new Map(),deaths=new Map(),motion=new Map(),frame=0;const arrivals=new Map(),resurrections=new Map();let previousCorpses=new Set();let state=null,focus=null,T=null,renderer=null,scene=null,camera=null,actors=null;
export function creatureScale(u){if(u.wizard)return .98;switch(u.name){case "Green Dragon":case "Red Dragon":case "Golden Dragon":return 1.55;case "Giant":case "Ogre":case "Hydra":return 1.25;default:return .98}}
const facing=new Map();
// The title needs only standing wizards; the other atlases are loaded
// after the first menu paint, before a real battle or illustrated spell.
setAnimationRequestsEnabled(false);
export const wizardAtlasReady=loadApproved(()=>{},atlas=>atlas==="wizards.png");
export const approvedArtReady=wizardAtlasReady.then(async wizards=>{
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const results=await Promise.all([loadApproved(()=>{},atlas=>atlas!=="wizards.png"),loadSpellArt()]);
 setAnimationRequestsEnabled(true);paintFrame();return wizards&&results.every(Boolean);
});
export function sprite(u,explicitRider=null){
 const rider=explicitRider||(state&&riderOf(state,u)),m=motion.get(u.id);
 let dir=facing.get(u.id)||0;
 if(m)dir=directionFor(u.x-m.x,u.y-m.y);
 if(attackCue?.origin.id===u.id)dir=directionFor(attackCue.target.x-attackCue.origin.x,attackCue.target.y-attackCue.origin.y);
 if(spellCue&&((u.wizard&&u.x===spellCue.origin.x&&u.y===spellCue.origin.y)||(rider&&rider.x===spellCue.origin.x&&rider.y===spellCue.origin.y))&&(spellCue.target.x!==spellCue.origin.x||spellCue.target.y!==spellCue.origin.y))dir=directionFor(spellCue.target.x-spellCue.origin.x,spellCue.target.y-spellCue.origin.y);
 if(u.id>=0)facing.set(u.id,dir);
 const now=performance.now(),cast=spellCue&&(u.wizard||rider)&&u.x===spellCue.origin.x&&u.y===spellCue.origin.y;
 const pose=attackCue?.origin.id===u.id?{action:attackCue.kind,progress:actionProgress(now,attackCue.start,"attack")}:cast?{action:"cast",progress:actionProgress(now,spellCue.start,"spell")}:m?{action:u.flying?"fly":"walk",progress:actionProgress(now,m.start,"move")}:null;
 if(rider){const mounted=approvedMount(u,rider,dir,pose);if(mounted)return mounted}
 else if(u.wizard){const wizard=wizardCanvas(u,dir,pose);if(wizard)return wizard}
 else{const c=document.createElement("canvas");c.width=c.height=96;if(paintAnimation(c.getContext("2d"),u.name,dir,pose)||paintApproved(c.getContext("2d"),u.name,dir)||paintSpellArt(c.getContext("2d"),u.name,0,0,96)){c.dataset.approved="true";return c}}
 return legacySprite(u,explicitRider);
}
function legacySprite(u,explicitRider=null){const c=document.createElement("canvas");c.width=32;c.height=32;const p=c.getContext("2d");p.imageSmoothingEnabled=false;const r=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 const coat=colors[u.owner];r(8,27,16,2,"#101a13");const m=motion.get(u.id);if(u.name==="Horse"&&mounts.draw(p,horseFrame(m?performance.now()-m.start:null),0,0,32,32,!!m&&u.x<m.x)){}else if(humanoids.draw(p,u.name)){}else if(spirits.draw(p,u.name)){}else if(animals.draw(p,u.name)){}else if(winged.draw(p,u.name)){}else if(fantasy.draw(p,u.name)){}else if(undead.draw(p,u.name)){}else if(lpcCreatures.draw(p,u.name)){}else if(u.name==="Magic Fire"&&lpc.draw(p,3,0,0,32)){}else if(u.name==="Magic Fire"){r(5,22,22,6,"#a84b21");r(7,14,6,12,"#f08732");r(12,7,6,20,"#f4b344");r(18,12,8,15,"#d56222");r(15,16,4,11,"#fff4b5")}
 else if(u.name==="Gooey Blob"){r(3,21,26,7,"#2f6041");r(6,15,20,11,"#5da750");r(11,10,10,12,"#8ebc5b");r(8,17,5,3,"#b6d784");r(20,21,3,3,"#315943")}
 else if(u.name==="Shadow Wood"||u.name==="Magic Wood"){r(13,13,6,15,"#69492e");r(6,9,21,13,u.name==="Shadow Wood"?"#40334d":"#526c3b");r(10,4,14,12,u.name==="Shadow Wood"?"#60516f":"#7d984f");r(7,13,5,5,"#91a958");if(u.name==="Shadow Wood"){r(11,15,2,2,"#f7c46b");r(20,15,2,2,"#f7c46b")}}
 else if(u.name==="Wall"||u.name==="Magic Castle"||u.name==="Dark Citadel"){const wall=u.name==="Wall",color=u.name==="Dark Citadel"?"#535064":"#a19a7a";r(4,wall?16:9,24,19-(wall?7:0),color);r(4,wall?13:5,5,5,color);r(13,wall?13:5,5,5,color);r(23,wall?13:5,5,5,color);r(4,21,24,2,"#5d5a53");r(10,15,2,6,"#5d5a53");if(!wall){r(13,17,7,11,"#222723");r(21,5,3,5,"#ffe0a0")}}
 else if(u.wizard){paintWizard(p,u);mounts.cape(p,u)}
 else paintCreature(p,u.name);
 const rider=explicitRider||(state&&riderOf(state,u));return rider?composeMounted(c,u,rider,{flip:u.name==="Horse"&&!!m&&u.x<m.x}):c}
export function paintLibraryArt(canvas,name){
 const p=spells[name];if(!p)return;
 canvas.hidden=false;const ctx=canvas.getContext("2d");ctx.clearRect(0,0,32,32);
 if(paintSpellArt(ctx,name,0,0,32))return;
 if(["summon","hazard","structure"].includes(p.kind))ctx.drawImage(sprite({name,owner:0,id:-1}),0,0,32,32);
 else paintSpell(ctx,name,[3,4],[17,17],.45,24);
}
export const deathPose=fallPose;
// A persistent corpse uses the approved creature art laid sideways, without an ownership base.
function corpseArt(unit,progress=1,image=null){const c=document.createElement("canvas");c.width=c.height=96;const p=c.getContext("2d");p.imageSmoothingEnabled=false;const source=image||sprite(unit),pose=corpseFallPose(creatureFallProgress(progress,deathProfile(unit,true)));p.translate(48,48);p.rotate(pose.angle);p.scale(pose.compression,1);p.filter="saturate("+pose.saturation+") brightness("+pose.brightness+")";p.drawImage(source,-43,-43,86,86);p.filter="none";return c}
function visibleCorpses(){return state?exposedCorpses(state).map(p=>state.units.findLast(u=>u.dead&&u.corpse&&u.x===p.x&&u.y===p.y)).filter(u=>u&&!deaths.has(u.id)):[]}
function deathArt(d){const c=document.createElement('canvas');c.width=c.height=144;const p=c.getContext('2d');p.imageSmoothingEnabled=false;const pose=disappearancePose((performance.now()-d.start)/timing.death,deathProfile(d.unit,false));const progress=(performance.now()-d.start)/timing.death;p.globalAlpha=pose.opacity;if(paintAnimation(p,d.unit.name,facing.get(d.unit.id)||0,{action:'death',progress},24,21,96))return c;p.translate(72,117-pose.lift);p.rotate(pose.angle);p.scale(pose.scale,pose.height);p.drawImage(d.image,-48,-96,96,96);return c}
function displayPosition(u){if(u.stationary)return u;if(attackCue?.kind==="melee"&&attackCue.origin.id===u.id){const p=actionProgress(performance.now(),attackCue.start,"attack"),a=attackCue.origin,b=attackCue.target;const f=p<.35?p/.35:p<.55?1:Math.max(0,(1-p)/.45);const moved=u.x===b.x&&u.y===b.y;const k=moved?Math.min(1,p/.48):f*.65;return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}}const m=motion.get(u.id);if(!m)return u;const e=travelPose((performance.now()-m.start)/timing.move,!!u.flying).progress;return {x:m.x+(u.x-m.x)*e,y:m.y+(u.y-m.y)*e}}
// The base is part of the actor artwork, never painted over the sprite.
// The cell centre in this texture is (48,64); the original sprite's
// bottom stays at +.49 cells, independent of the creature's size.
export function groundedArt(art,unit,contrast=false,secondary=false,alpha=1,badges=document.querySelector("#game").classList.contains("ownership-badges")){
 const c=document.createElement("canvas");c.width=96;c.height=112;const p=c.getContext("2d");p.imageSmoothingEnabled=false;
 paintOwnership(p,unit.owner,48,64,48,{contrast,secondary,alpha});
 const foreground=()=>paintOwnershipBadge(p,unit.owner,48,64,48,{contrast,secondary,alpha,badges});
 // Keep the owner base intact; a separate skull glyph denotes undead status.
 if(unit.undead){p.save();p.fillStyle=contrast?"#fff":"#e1e6cf";p.strokeStyle="#18231b";p.lineWidth=2;p.beginPath();p.arc(69,75,7,0,Math.PI*2);p.fill();p.stroke();p.fillRect(65,77,8,6);p.fillStyle="#18231b";p.fillRect(65,73,3,3);p.fillRect(70,73,3,3);p.restore()}
 if(connectedKinds.has(unit.name)){const mask=state?connectionMask(unit,[...terrain(state),...alive(state)]):0;
 // Full-cell tiles meet at the grid boundaries; do not overlay the old central sprite.
 if(paintTerrainArt(p,unit.name,mask,24,40,48)){
 const a=arrivals.get(unit.name+":"+unit.x+","+unit.y+":"+unit.owner);
 foreground();
 if(a&&unit.name!=="Wall"){const t=arrivalPose((performance.now()-a)/timing.spread,true);p.globalCompositeOperation="destination-in";p.fillStyle="rgba(0,0,0,"+t.opacity+")";p.fillRect(0,0,96,112);p.globalCompositeOperation="source-over"}
 return c;
 }
 paintConnections(p,unit.name,mask,24,40,48);
 }
 const raised=resurrections.get(unit.id);
 if(raised!==undefined){const pose=resurrectionPose((performance.now()-raised)/timing.death);p.save();p.globalAlpha=pose.glow;p.fillStyle="#a5f2bd";p.beginPath();p.ellipse(48,69,25,12,0,0,Math.PI*2);p.fill();p.restore();p.drawImage(corpseArt(unit,pose.fall,art),22,31+pose.drop,52,52);foreground();return c}
 const approved=art.dataset.approved==="true";
 const size=48*creatureScale(unit)*(approved?(art.dataset.mounted==="true"?1.5:1):art.width/32);
 const m=motion.get(unit.id),pose=m?travelPose((performance.now()-m.start)/timing.move,!!unit.flying):{lift:0,scale:1};
 const a=arrivals.get(unit.name+":"+unit.x+","+unit.y+":"+unit.owner);
 const appear=a?arrivalPose((performance.now()-a)/timing.spread):{opacity:1,scale:1};
 p.save();p.globalAlpha=appear.opacity;p.translate(48,64+48*.37-pose.lift);p.scale(pose.scale*appear.scale,appear.scale/pose.scale);p.translate(-48,-(64+48*.37));
 p.drawImage(art,48-size/2,approved?64+48*.37-size*(art.dataset.mounted==="true"?138/144:90/96):64-size+48*.37,size,size);p.restore();
 foreground();return c;
}
function draw2d(){
 const ctx=canvas.getContext("2d"),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.imageSmoothingEnabled=false;const layout=boardLayout(w,h);project2d=layout;
 const {pos,scale,x0,y0}=layout;
 const contrast=document.querySelector("#game").classList.contains("contrast");ctx.fillStyle=contrast?"#000":"#d2b77f";ctx.fillRect(0,0,w,h);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=x0+x*scale,b=y0+y*scale;ctx.fillStyle=contrast?((x+y)%2?"#193123":"#2b4835"):["#68734b","#72794d","#667149","#7a7f53","#6d744b"][(x*37+y*17)%5];ctx.fillRect(a,b,scale,scale);if((x*13+y*7)%6===0){ctx.fillStyle="#b1ac7450";ctx.fillRect(a+scale*.17,b+scale*.72,Math.max(1,scale*.10),Math.max(1,scale*.04))}}
 for(const corpse of visibleCorpses()){const [x,y]=pos(corpse.x,corpse.y);ctx.drawImage(corpseArt(corpse),x-scale*.55,y-scale*.35,scale*1.1,scale*.7)}
 const units=state?alive(state):[],occupied=new Set(units.map(u=>u.x+","+u.y));for(const u of state?[...terrain(state),...units]:[]){const d=displayPosition(u),[x,y]=pos(d.x,d.y),art=groundedArt(sprite(u),u,contrast,terrain(state).includes(u)&&occupied.has(u.x+","+u.y));ctx.drawImage(art,x-scale,y-scale*64/48,scale*2,scale*112/48)}
 for(const d of deaths.values()){const [x,y]=pos(d.unit.x,d.unit.y),size=scale*creatureScale(d.unit)*1.5;paintOwnership(ctx,d.unit.owner,x,y,scale,{contrast,alpha:Math.max(0,1-(performance.now()-d.start)/timing.death)});if(d.corpse){const p=corpseFallPose(creatureFallProgress((performance.now()-d.start)/timing.death,deathProfile(d.unit,true))).progress,w=size+(scale*1.1-size)*p,h=size+(scale*.7-size)*p,top=y-size*.8125+scale*.49;ctx.drawImage(corpseArt(d.unit,(performance.now()-d.start)/timing.death,d.image),x-w/2,top+(y-scale*.35-top)*p,w,h)}else ctx.drawImage(deathArt(d),x-size/2,y-size*.8125+scale*.49,size,size)}
}
// Original engraved wood-and-brass surround, shared by both renderers.
// Only the gutters are painted; the board and input projection stay untouched.
export function paintBoardSurround(ctx,layout,contrast=false){
 if(contrast)return;
 const {width:w,height:h,x0,y0,scale}=layout,bw=15*scale,bh=10*scale;
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(x0,y0,bw,bh);ctx.clip("evenodd");
 const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#34271c");g.addColorStop(.48,"#4c3927");g.addColorStop(1,"#2c2119");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // Fine uneven engraved grain; deterministic and low contrast.
 for(let i=0;i<240;i++){const y=(i*73+17)%Math.max(1,h),x=(i*137+19)%Math.max(1,w);ctx.strokeStyle=i%3?"#d1a66b16":"#120c0960";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(Math.min(w,x+18+i%91),y+((i%5)-2)*.45);ctx.stroke()}
 ctx.strokeStyle="#ad8953";ctx.lineWidth=1;ctx.strokeRect(3.5,3.5,Math.max(0,w-7),Math.max(0,h-7));ctx.strokeStyle="#100d09";ctx.lineWidth=2;ctx.strokeRect(x0-2,y0-2,bw+4,bh+4);
 ctx.strokeStyle="#c7a56a";ctx.lineWidth=1;ctx.strokeRect(x0-4.5,y0-4.5,bw+9,bh+9);
 // Small corner rivets stay outside the board and coordinate tracks.
 for(const [x,y] of [[8,8],[w-8,8],[8,h-8],[w-8,h-8]]){ctx.fillStyle="#c7a56a";ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill()}
 ctx.restore();
}

function drawOverlay(){
 const w=overlay.clientWidth,h=overlay.clientHeight;if(!w||!h)return;if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
 const ctx=overlay.getContext("2d"),layout=boardLayout(w,h),{x0,y0,scale,pos}=layout;ctx.clearRect(0,0,w,h);paintBoardSurround(ctx,layout,document.querySelector("#game").classList.contains("contrast"));
 const contrast=document.querySelector("#game").classList.contains("contrast");
 if(!contrast&&getComputedStyle(document.querySelector("#illustration")).display==="none"){for(const item of decorationSlots(layout))lpc.draw(ctx,item.index,item.x,item.y,item.size);const boar=boarSlot(layout);if(boar)mounts.draw(ctx,3,boar.x,boar.y,boar.size,boar.size)}
 // Seeded print stipple and grass tufts. Art is deliberately flat, never
 // a terrain obstacle, and is suppressed under units and in high contrast.
 if(!contrast){const occupied=new Set(state?[...alive(state),...terrain(state),...exposedCorpses(state)].map(p=>p.x+","+p.y):[]);
 const hash=(x,y,i)=>{let n=Math.imul(x+29,73856093)^Math.imul(y+43,19349663)^Math.imul(i+11,83492791);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(occupied.has(x+","+y))continue;
 const a=x0+x*scale,b=y0+y*scale;
 ctx.save();ctx.beginPath();ctx.rect(a+1,b+1,Math.max(0,scale-2),Math.max(0,scale-2));ctx.clip();
 for(let i=0;i<62;i++){const px=hash(x,y,i*4),py=hash(x,y,i*4+1),size=.025+hash(x,y,i*4+2)*.105;ctx.fillStyle=["#c7b66a45","#b5aa6338","#3b42263a","#94904a45","#4f542c32"][i%5];ctx.fillRect(a+px*scale,b+py*scale,Math.max(1,scale*size),Math.max(1,scale*size*.65))}
 if(hash(x,y,251)>.63){ctx.lineWidth=Math.max(.6,scale*.018);for(let k=0;k<6;k++){const px=a+scale*(.25+hash(x,y,270+k)*.45),py=b+scale*(.44+hash(x,y,290+k)*.36);ctx.strokeStyle=k%2?"#a3a05b99":"#3e4b2799";ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+scale*(hash(x,y,320+k)-.5)*.15,py-scale*(.05+hash(x,y,330+k)*.13));ctx.stroke()}}
 ctx.restore()}}
 ctx.strokeStyle=contrast?"#fff":"#24291b";ctx.lineWidth=1.2;
 for(let x=0;x<=W;x++){ctx.beginPath();ctx.moveTo(x0+x*scale,y0);ctx.lineTo(x0+x*scale,y0+H*scale);ctx.stroke()}
 for(let y=0;y<=H;y++){ctx.beginPath();ctx.moveTo(x0,y0+y*scale);ctx.lineTo(x0+W*scale,y0+y*scale);ctx.stroke()}
 const {fontSize,columnY,rowX}=coordinateTrack(layout);
 ctx.save();ctx.font=(contrast?"700 ":"700 ")+fontSize+"px "+(contrast?"Arial, sans-serif":"Georgia, serif");ctx.textAlign="center";ctx.textBaseline="middle";
 const engrave=(label,x,y)=>{
  if(contrast){ctx.fillStyle="#fff";ctx.fillText(label,x,y);return}
  // Pale pigment in an incised groove: dark inner upper edge and a narrow
  // lower lip catch the light, without an external drop shadow.
  const depth=Math.max(.65,fontSize*.055);
  ctx.fillStyle="#e6c99a";ctx.fillText(label,x,y+depth);
  ctx.fillStyle="#180f09";ctx.fillText(label,x,y-depth*.65);
  const recess=ctx.createLinearGradient(0,y-fontSize*.48,0,y+fontSize*.48);
  recess.addColorStop(0,"#c4a678");recess.addColorStop(.25,"#f0d9ae");recess.addColorStop(1,"#e8cf9e");
  ctx.fillStyle=recess;ctx.fillText(label,x,y);
 };
 for(let x=0;x<W;x++)engrave(String.fromCharCode(65+x),pos(x,0)[0],columnY);
 for(let y=0;y<H;y++)engrave(String(y+1),rowX,pos(0,y)[1]);
 ctx.restore();
 for(const p of targets){const x=x0+p.x*scale,y=y0+p.y*scale;ctx.strokeStyle="#e4cf7d";ctx.lineWidth=1.5;ctx.strokeRect(x+2,y+2,Math.max(0,scale-4),Math.max(0,scale-4));}
 if(focus){const row=Number.isInteger(focus.row),x=x0+(row?0:focus.x*scale),y=y0+(row?focus.row:focus.y)*scale,ww=row?W*scale:scale;
 if(Number.isFinite(x)&&Number.isFinite(y)){ctx.fillStyle="#ffe98c24";ctx.fillRect(x,y,ww,scale);ctx.strokeStyle=boardHighlight();ctx.lineWidth=Math.max(2,Math.min(4,scale*.12));ctx.strokeRect(x+2,y+2,Math.max(0,ww-4),Math.max(0,scale-4))}}

}
function meshBox(w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));m.position.set(x,y,z);scene.add(m);return m}
function fit(){if(!renderer)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);Object.assign(camera,cameraBounds(boardLayout(w,h)));camera.updateProjectionMatrix()}
function disposeActors(){for(const o of actors.children){o.material?.map?.dispose();o.material?.dispose();o.geometry?.dispose()}actors.clear()}
function draw3d(){if(!renderer)return;const contrast=document.querySelector("#game").classList.contains("contrast");renderer.setClearColor(contrast?0x000000:0xd2b77f,1);disposeActors();const units=state?alive(state):[],occupied=new Set(units.map(u=>u.x+","+u.y));if(state)for(const u of [...terrain(state),...units]){const art=groundedArt(sprite(u),u,contrast,terrain(state).includes(u)&&occupied.has(u.x+","+u.y)),tex=new T.CanvasTexture(art);tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false}));const d=displayPosition(u);sp.position.set(d.x-(W-1)/2,.7,d.y-(H-1)/2-1/6);sp.scale.set(2,112/48,1);sp.renderOrder=terrain(state).includes(u)?1:2;actors.add(sp);}
 for(const d of deaths.values()){const base=document.createElement("canvas");base.width=96;base.height=112;paintOwnership(base.getContext("2d"),d.unit.owner,48,64,48,{contrast,alpha:Math.max(0,1-(performance.now()-d.start)/timing.death)});const bt=new T.CanvasTexture(base);const bs=new T.Sprite(new T.SpriteMaterial({map:bt,transparent:true,depthWrite:false}));bs.position.set(d.unit.x-(W-1)/2,.69,d.unit.y-(H-1)/2-1/6);bs.scale.set(2,112/48,1);bs.renderOrder=1;actors.add(bs);const progress=(performance.now()-d.start)/timing.death,p=d.corpse?corpseFallPose(creatureFallProgress(progress,deathProfile(d.unit,true))).progress:0;const tex=new T.CanvasTexture(d.corpse?corpseArt(d.unit,progress,d.image):deathArt(d));tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));const size=creatureScale(d.unit)*1.5;sp.position.set(d.unit.x-(W-1)/2,.72-.56*p,d.unit.y-(H-1)/2);sp.scale.set(size+(1.1-size)*p,size+(.7-size)*p,1);sp.renderOrder=3;actors.add(sp)}
 for(const corpse of visibleCorpses()){const tex=new T.CanvasTexture(corpseArt(corpse));tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sp.position.set(corpse.x-(W-1)/2,.16,corpse.y-(H-1)/2);sp.scale.set(1.1,.7,1);sp.renderOrder=0;actors.add(sp)}
 for(const p of targets){const m=new T.Mesh(new T.PlaneGeometry(.83,.83),new T.MeshBasicMaterial({color:0xdfce70,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x-(W-1)/2,.11,p.y-(H-1)/2);actors.add(m)}
 if(focus){const isRow=Number.isInteger(focus.row),w=isRow?W-.08:.94,y=isRow?focus.row:focus.y,x=isRow?(W-1)/2:focus.x;const m=new T.Mesh(new T.BoxGeometry(w,.12,.94),new T.MeshBasicMaterial({color:0xffed65,wireframe:true}));m.position.set(x-(W-1)/2,.18,y-(H-1)/2);actors.add(m);
 const effect=document.querySelector("#game")?.dataset.effect;
 if(!isRow&&effect==="magic"){const ring=new T.Mesh(new T.RingGeometry(.43,.49,16),new T.MeshBasicMaterial({color:0xe5c6ff,side:T.DoubleSide,transparent:true,opacity:.95}));ring.rotation.x=-Math.PI/2;ring.position.set(m.position.x,.23,m.position.z);actors.add(ring);for(let i=0;i<8;i++){const a=i*Math.PI/4;const mote=new T.Mesh(new T.OctahedronGeometry(.055),new T.MeshBasicMaterial({color:i%2?0xc6f1df:0xe6c8ff}));mote.position.set(m.position.x+Math.cos(a)*.55,.37+(i%3)*.21,m.position.z+Math.sin(a)*.55);actors.add(mote)}}
 }fit();renderer.render(scene,camera)}
function reducedMotion(){return document.querySelector("#game")?.dataset.hubMotion==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches}
function boardHighlight(){return ({yellow:"#ffff00",cyan:"#00ffff",white:"#ffffff",pink:"#ff80cf"})[document.querySelector("#game")?.dataset.hubHighlight]||"#fff4a5"}
function updateCue(){
 const el=document.querySelector("#magic-cue"),g=document.querySelector("#game"),kind=g.dataset.effect,key=g.dataset.eventKey;
 if(!kind||!focus||!Number.isInteger(focus.x)){el.hidden=true;spellCue=null;attackCue=null;return}
 const layout=boardLayout(canvas.clientWidth,canvas.clientHeight),xy=layout.pos(focus.x,focus.y),size=layout.scale*.9;el.hidden=false;el.dataset.kind=kind;el.style.left=xy[0]+"px";el.style.top=xy[1]+"px";el.style.width=size+"px";el.style.height=size+"px";el.style.marginLeft=-size/2+"px";el.style.marginTop=-size/2+"px";
 if(key!==lastCue){lastCue=key;attackCue=null;spellCue=null;const name=g.dataset.spellEffect;const attackKind=g.dataset.attackKind;if(kind==="combat"&&attackKind&&!reducedMotion()){let origin;try{origin=JSON.parse(g.dataset.effectOrigin)}catch{}if(origin&&Number.isInteger(origin.x)&&Number.isInteger(origin.y)){attackCue={kind:attackKind,origin,target:{x:focus.x,y:focus.y},start:performance.now()};if(!frame)frame=requestAnimationFrame(animateFrame)}}if(name&&!reducedMotion()){let origin=focus;try{origin=JSON.parse(g.dataset.effectOrigin)||focus}catch{}spellCue={name,origin:{x:origin.x,y:origin.y},target:{x:focus.x,y:focus.y},start:performance.now()};if(!frame)frame=requestAnimationFrame(animateFrame)}el.getAnimations().forEach(a=>a.cancel());if(!reducedMotion())el.animate([{transform:"scale(.65)",opacity:.6},{transform:"scale(1.18)",opacity:.9},{transform:"scale(1)",opacity:.85}],{duration:480,easing:"ease-out"})}
}
function paintFrame(){updateCue();draw2d();draw3d();drawOverlay();if(spellCue){const ctx=overlay.getContext("2d"),layout=boardLayout(overlay.clientWidth,overlay.clientHeight);paintSpell(ctx,spellCue.name,layout.pos(spellCue.origin.x,spellCue.origin.y),layout.pos(spellCue.target.x,spellCue.target.y),actionProgress(performance.now(),spellCue.start,"spell"),layout.scale)}if(attackCue){const ctx=overlay.getContext("2d"),l=boardLayout(overlay.clientWidth,overlay.clientHeight);paintAttack(ctx,attackStyle(attackCue.kind,state?.units.find(u=>u.id===attackCue.origin.id)?.name),l.pos(attackCue.origin.x,attackCue.origin.y),l.pos(attackCue.target.x,attackCue.target.y),actionProgress(performance.now(),attackCue.start,"attack"),l.scale)}}
function animateFrame(){frame=0;for(const [id,start] of resurrections)if(performance.now()-start>=timing.death)resurrections.delete(id);for(const [key,start] of arrivals)if(performance.now()-start>=timing.spread)arrivals.delete(key);if(attackCue&&performance.now()-attackCue.start>=timing.attack)attackCue=null;if(spellCue&&performance.now()-spellCue.start>=timing.spell)spellCue=null;for(const [id,m] of motion){if(performance.now()-m.start>=timing.move)motion.delete(id)}for(const [id,d] of deaths)if(performance.now()-d.start>=timing.death)deaths.delete(id);paintFrame();if((motion.size||deaths.size||arrivals.size||resurrections.size||spellCue||attackCue)&&!frame)frame=requestAnimationFrame(animateFrame)}
let previousArtKeys=new Set();
export function render(s,p,cells=[]){
 if(reducedMotion()){motion.clear();deaths.clear();arrivals.clear();resurrections.clear();spellCue=null;attackCue=null;if(frame){cancelAnimationFrame(frame);frame=0}document.querySelector("#magic-cue")?.getAnimations().forEach(a=>a.cancel())}
 const keys=new Set(s?[...alive(s),...terrain(s)].map(u=>u.name+":"+u.x+","+u.y+":"+u.owner):[]);
 if(state!==s||reducedMotion())arrivals.clear();else if(document.querySelector("#game")?.dataset.effect==="magic"){for(const k of keys)if(!previousArtKeys.has(k))arrivals.set(k,performance.now())}
 previousArtKeys=keys;
 if(state!==s||reducedMotion())resurrections.clear();else if(document.querySelector("#game")?.dataset.spellEffect==="Raise Dead"){for(const u of alive(s))if(u.undead&&previousCorpses.has(u.id))resurrections.set(u.id,performance.now())}
 previousCorpses=new Set(s?s.units.filter(u=>u.dead&&u.corpse).map(u=>u.id):[]);
 const units=s?alive(s):[],next=new Map(units.map(u=>[u.id,{...u,equipment:{...u.equipment}}])),kind=document.querySelector("#game")?.dataset.effect;
 if(state===s&&["move","combat"].includes(kind)&&!reducedMotion()){for(const [id,pt] of next){const old=lastPositions.get(id);if(old&&(old.x!==pt.x||old.y!==pt.y))motion.set(id,{...old,start:performance.now()})}}
 else if(state!==s||!kind)motion.clear();
 if(state!==s||reducedMotion())deaths.clear();else if(state===s){for(const [id,old] of lastPositions)if(!next.has(id)&&s.units.some(u=>u.id===id&&u.dead))deaths.set(id,{unit:old,image:sprite(old),corpse:!!s.units.find(u=>u.id===id)?.corpse,start:performance.now()});for(const id of next.keys())deaths.delete(id)}
 if(state!==s)facing.clear();lastPositions=next;state=s;focus=p||null;targets=cells;paintFrame();if((motion.size||deaths.size||arrivals.size||resurrections.size)&&!frame)frame=requestAnimationFrame(animateFrame)
}
export function setBoardTap(fn){tap=fn}
document.querySelector("#arena").addEventListener("click",e=>{if(!tap||!targets.length)return;const b=canvas.getBoundingClientRect(),p=squareFromPoint(boardLayout(b.width,b.height),e.clientX-b.left,e.clientY-b.top);if(p)tap(p)});
new ResizeObserver(()=>{paintFrame()}).observe(document.querySelector("#arena"));
(async()=>{try{T=await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");renderer=new T.WebGLRenderer({alpha:true,antialias:false});renderer.setPixelRatio(1);renderer.setClearColor(0xe7cc98,1);host.append(renderer.domElement);scene=new T.Scene();camera=new T.OrthographicCamera(-15,15,10,-10,.1,100);camera.position.set(0,25,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xffe9cb,0x596047,1.3));const sun=new T.DirectionalLight(0xffe8c4,1.05);sun.position.set(-6,12,5);scene.add(sun);
 meshBox(W,.5,H,0x4c5336,0,-.42,0);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=(x*37+y*17)%5;meshBox(.97,.18,.97,[0x68734b,0x72794d,0x667149,0x7a7f53,0x6d744b][v],x-(W-1)/2,-.02,y-(H-1)/2)}
 // Keep decorative objects on the peripheral overlay, never in coordinate gutters.
 actors=new T.Group();scene.add(actors);draw3d();canvas.style.visibility="hidden";drawOverlay();updateCue();
 }catch(e){renderer=null;host.replaceChildren();canvas.style.visibility="visible";draw2d();drawOverlay();console.warn("Three.js unavailable; using the playable fallback.",e)}})();
