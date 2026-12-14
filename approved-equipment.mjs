import {paintAnimation} from "./animation-banks.mjs";
import {paintApproved} from "./approved-sprites.mjs";
export const wizardNames=["Merlin","Morgan le Fay","Nimue","Maugis","Klingsor","Atlantes","Medea","Circe"];
export const saddles={Horse:[48,51],Unicorn:[46,50],Centaur:[38,60],Pegasus:[48,53],Gryphon:[46,55],Manticore:[46,55]};
export function saddleFor(name,dir){const [x,y]=saddles[name]||[48,53];return [dir===1?x-9:dir===3?96-x+9:48,y]}
export function mountedSaddlePose(name,dir,pose){const [x,y]=saddleFor(name,dir),t=Math.max(0,Math.min(1,pose?.progress??0)),wave=Math.sin(Math.PI*t);let dx=0,dy=0,tilt=0;if(pose?.action==="walk"){dy=-2*Math.sin(t*Math.PI*4)**2*wave;tilt=.035*Math.sin(t*Math.PI*4)*wave}else if(pose?.action==="fly"){dy=-4*wave;tilt=.045*Math.sin(t*Math.PI*2)}else if(pose?.action==="melee"){dx=(dir===1?1:dir===3?-1:0)*3*wave;dy=-2*wave;tilt=(dir===3?-1:1)*.08*wave}return {x:x+dx,y:y+dy,tilt}}
export function paintEquipment(p,e={},dir=0,layer="front"){
 const mirror=dir===3; p.save();if(mirror){p.translate(96,0);p.scale(-1,1)}
 const r=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
 if(layer==="back"){
 if(e.wings){for(const sign of [-1,1]){p.save();p.translate(48,0);p.scale(sign,1);for(let i=0;i<7;i++){r(12+i*4,26+i*4,9,34-i*3,"#302b37");r(13+i*4,27+i*4,7,30-i*3,"#e6d6b1");r(14+i*4,28+i*4,3,22-i*2,"#fff4d9")}p.restore()}}
 }else{
 if(e.armour==="Magic Armour"){r(36,52,24,20,"#333b47");r(39,53,18,15,"#a8b6c8");r(40,54,16,3,"#f0e8cd");r(45,58,5,10,"#66798e");r(33,51,8,7,"#c3cfdb");r(56,51,8,7,"#c3cfdb")}
 if(e.armour==="Magic Shield"){r(16,50,20,23,"#282b36");r(19,48,14,27,"#c4a060");r(21,51,10,20,"#526f94");r(24,55,4,12,"#e7d3a0");r(20,59,12,4,"#e7d3a0")}
 if(e.weapon){const h=e.weapon==="Magic Sword"?32:17;r(73,63-h,6,h,"#32313d");r(75,62-h,3,h-1,"#d9e6eb");r(68,62,15,4,"#c6a05b");r(75,66,4,7,"#61412b")}
 if(e.bow){for(let i=0;i<9;i++){const y=36+i*5,x=9+Math.round(Math.sin(i*Math.PI/8)*12);r(x,y,4,6,"#422d25");r(x+1,y,2,5,"#dbb56a")}r(9,38,1,40,"#f0dfb5")}
 if(e.shadow){p.globalCompositeOperation="source-atop";r(0,0,96,96,"#59458466");p.globalCompositeOperation="source-over"}
 }p.restore()
}
export function wizardCanvas(u,dir=0,pose=null){const c=document.createElement("canvas");c.width=c.height=96;const p=c.getContext("2d");const name=u.name||wizardNames[u.owner];if(!paintApproved(p,name,dir))return null;p.clearRect(0,0,96,96);paintEquipment(p,u.equipment,dir,"back");if(!paintAnimation(p,name,dir,pose))paintApproved(p,name,dir);paintEquipment(p,u.equipment,dir);c.dataset.approved="true";return c}
export function approvedMount(mount,rider,dir=0,pose=null){const w=wizardCanvas(rider,dir,pose?.action==="cast"?pose:null);if(!w)return null;const c=document.createElement("canvas");c.width=c.height=144;const p=c.getContext("2d");p.imageSmoothingEnabled=false;if(!paintAnimation(p,mount.name,dir,pose,24,48,96)&&!paintApproved(p,mount.name,dir,24,48,96))return null;const saddle=mountedSaddlePose(mount.name,dir,pose),x=24+saddle.x,y=48+saddle.y;p.fillStyle="#32251c";p.fillRect(x-15,y-4,30,10);p.fillStyle="#a17b4d";p.fillRect(x-12,y-3,24,4);p.fillStyle="#392c26";p.fillRect(x-12,y+4,7,14);p.fillRect(x+5,y+4,7,14);p.save();p.translate(x,y);p.rotate(saddle.tilt);p.drawImage(w,0,0,96,69,-31,-48,62,48);p.restore();c.dataset.approved="true";c.dataset.mounted="true";return c}
