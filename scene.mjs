import {W,H,alive,cell,exposedCorpses,terrain,riderOf} from "./rules.mjs";
import {paintCreature,paintWizard} from "./pixel-art.mjs";
const colors=["#e5cc77","#bd5355","#8bc6ee","#c7a0e2","#83cb79","#df9456","#d9d9df","#ec8db7"];
const canvas=document.querySelector("#fallback"),host=document.querySelector("#three");
let targets=[],tap=null,project2d=null,lastCue="",lastPositions=new Map(),motion=new Map(),frame=0;let state=null,focus=null,T=null,renderer=null,scene=null,camera=null,actors=null;
function sprite(u){const c=document.createElement("canvas");c.width=32;c.height=32;const p=c.getContext("2d");p.imageSmoothingEnabled=false;const r=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 const coat=colors[u.owner];r(8,27,16,2,"#101a13");if(u.name==="Magic Fire"){r(5,22,22,6,"#a84b21");r(7,14,6,12,"#f08732");r(12,7,6,20,"#f4b344");r(18,12,8,15,"#d56222");r(15,16,4,11,"#fff4b5")}
 else if(u.name==="Gooey Blob"){r(3,21,26,7,"#2f6041");r(6,15,20,11,"#5da750");r(11,10,10,12,"#8ebc5b");r(8,17,5,3,"#b6d784");r(20,21,3,3,"#315943")}
 else if(u.name==="Shadow Wood"||u.name==="Magic Wood"){r(13,13,6,15,"#69492e");r(6,9,21,13,u.name==="Shadow Wood"?"#40334d":"#526c3b");r(10,4,14,12,u.name==="Shadow Wood"?"#60516f":"#7d984f");r(7,13,5,5,"#91a958");if(u.name==="Shadow Wood"){r(11,15,2,2,"#f7c46b");r(20,15,2,2,"#f7c46b")}}
 else if(u.name==="Wall"||u.name==="Magic Castle"||u.name==="Dark Citadel"){const wall=u.name==="Wall",color=u.name==="Dark Citadel"?"#535064":"#a19a7a";r(4,wall?16:9,24,19-(wall?7:0),color);r(4,wall?13:5,5,5,color);r(13,wall?13:5,5,5,color);r(23,wall?13:5,5,5,color);r(4,21,24,2,"#5d5a53");r(10,15,2,6,"#5d5a53");if(!wall){r(13,17,7,11,"#222723");r(21,5,3,5,"#ffe0a0")}}
 else if(u.wizard)paintWizard(p,u);
 else paintCreature(p,u.name);
 const rider=state&&riderOf(state,u);if(rider){r(10,3,10,3,"#261e16");r(13,0,5,5,colors[rider.owner]);r(13,6,5,5,"#e2b58a");r(11,10,9,7,colors[rider.owner]);r(16,10,3,6,"#e5dcc1");r(22,5,2,13,"#d6b677")}return c}
function displayPosition(u){const m=motion.get(u.id);if(!m)return u;const f=Math.min(1,(performance.now()-m.start)/240),e=1-(1-f)*(1-f);return {x:m.x+(u.x-m.x)*e,y:m.y+(u.y-m.y)*e}}
function draw2d(){const ctx=canvas.getContext("2d"),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=false;const scale=Math.min((w-12)/(W+H), (h-12)/((W+H)*.5+1.8)),cx=w/2,cy=h/2+scale*.65;
 const pos=(x,y)=>[cx+(x-y-(W-H)/2)*scale,cy+(x+y-(W+H-2)/2)*scale*.5];project2d={pos,scale};const night=ctx.createRadialGradient(w*.52,h*.49,0,w*.5,h*.5,Math.max(w,h)*.68);night.addColorStop(0,"#263e3f");night.addColorStop(.65,"#16252c");night.addColorStop(1,"#0a121b");ctx.fillStyle=night;ctx.fillRect(0,0,w,h);
 for(let i=0;i<42;i++){const x=(i*173+29)%w,y=(i*83+11)%h;ctx.fillStyle=i%3===0?"#d0cd8644":"#7dbca42b";ctx.fillRect(x,y,2,2);}
 
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [a,b]=pos(x,y);ctx.beginPath();ctx.moveTo(a,b-scale*.5);ctx.lineTo(a+scale,b);ctx.lineTo(a,b+scale*.5);ctx.lineTo(a-scale,b);ctx.closePath();ctx.fillStyle=(x+y)%2?"#526d60":"#607b66";ctx.fill();ctx.strokeStyle="#243c35";ctx.stroke();if((x*13+y*7)%6===0){ctx.fillStyle="#c2d3a34b";ctx.fillRect(a-scale*.16,b-scale*.1,Math.max(1,scale*.10),Math.max(1,scale*.04));}if((x===0||x===W-1)&&(y===0||y===H-1)){ctx.fillStyle="#d9dca0";ctx.fillRect(a-2,b-2,4,4)}if(targets.some(p=>p.x===x&&p.y===y)){ctx.fillStyle="#eadb662b";ctx.fill();ctx.strokeStyle="#cfbd6a";ctx.stroke()}if(focus&&(focus.row===y||focus.x===x&&focus.y===y)){ctx.fillStyle="#f6d96860";ctx.fill();ctx.strokeStyle="#fff7b0";ctx.lineWidth=4;ctx.stroke();ctx.lineWidth=1}}
 if(focus&&Number.isInteger(focus.x)&&document.querySelector("#game")?.dataset.effect==="magic"){const [fx,fy]=pos(focus.x,focus.y);ctx.strokeStyle="#e5c6ff";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(fx,fy,scale*.83,scale*.42,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.fillStyle=i%2?"#c6f1df":"#e6c8ff";ctx.fillRect(fx+Math.cos(a)*scale*.8-2,fy+Math.sin(a)*scale*.4-scale*.3,4,4)}}
 for(const corpse of state?exposedCorpses(state):[]){const [x,y]=pos(corpse.x,corpse.y);ctx.fillStyle="#d0c5aa";ctx.fillRect(x-6,y-3,12,6);ctx.fillStyle="#54483d";ctx.fillRect(x-2,y-5,4,10)}
 for(const u of state?[...terrain(state),...alive(state)].sort((a,b)=>a.x+a.y-b.x-b.y):[]){const d=displayPosition(u),[x,y]=pos(d.x,d.y);ctx.drawImage(sprite(u),x-scale*.75,y-scale*1.55,scale*1.5,scale*1.5);ctx.fillStyle="#0a160d";ctx.fillRect(x-9,y-5,18,15);ctx.fillStyle="#fff";ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.fillText(String(u.owner+1),x,y+7)}
}
function meshBox(w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:1}));m.position.set(x,y,z);scene.add(m);return m}
function fit(){if(!renderer)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const aspect=w/h,half=Math.max(6.8,9.4/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix()}
function disposeActors(){for(const o of actors.children){o.material?.map?.dispose();o.material?.dispose();o.geometry?.dispose()}actors.clear()}
function draw3d(){if(!renderer)return;disposeActors();if(state)for(const u of [...terrain(state),...alive(state)]){const tex=new T.CanvasTexture(sprite(u));tex.magFilter=tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:true}));const d=displayPosition(u);sp.position.set(d.x-(W-1)/2,.7,d.y-(H-1)/2);sp.scale.set(1.45,1.45,1);actors.add(sp);const ring=new T.Mesh(new T.RingGeometry(.31,.42,4),new T.MeshBasicMaterial({color:colors[u.owner],side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(sp.position.x,.12,sp.position.z);actors.add(ring)}
 if(state)for(const corpse of exposedCorpses(state)){const m=new T.Mesh(new T.BoxGeometry(.56,.10,.22),new T.MeshBasicMaterial({color:0xc6bda2}));m.position.set(corpse.x-(W-1)/2,.13,corpse.y-(H-1)/2);actors.add(m)}
 for(const p of targets){const m=new T.Mesh(new T.PlaneGeometry(.83,.83),new T.MeshBasicMaterial({color:0xdfce70,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x-(W-1)/2,.11,p.y-(H-1)/2);actors.add(m)}
 if(focus){const isRow=Number.isInteger(focus.row),w=isRow?W-.08:.94,y=isRow?focus.row:focus.y,x=isRow?(W-1)/2:focus.x;const m=new T.Mesh(new T.BoxGeometry(w,.12,.94),new T.MeshBasicMaterial({color:0xffed65,wireframe:true}));m.position.set(x-(W-1)/2,.18,y-(H-1)/2);actors.add(m);
 const effect=document.querySelector("#game")?.dataset.effect;
 if(!isRow&&effect==="magic"){const ring=new T.Mesh(new T.RingGeometry(.43,.49,16),new T.MeshBasicMaterial({color:0xe5c6ff,side:T.DoubleSide,transparent:true,opacity:.95}));ring.rotation.x=-Math.PI/2;ring.position.set(m.position.x,.23,m.position.z);actors.add(ring);for(let i=0;i<8;i++){const a=i*Math.PI/4;const mote=new T.Mesh(new T.OctahedronGeometry(.055),new T.MeshBasicMaterial({color:i%2?0xc6f1df:0xe6c8ff}));mote.position.set(m.position.x+Math.cos(a)*.55,.37+(i%3)*.21,m.position.z+Math.sin(a)*.55);actors.add(mote)}}
 }fit();renderer.render(scene,camera)}
function updateCue(){
 const el=document.querySelector("#magic-cue"),g=document.querySelector("#game"),kind=g.dataset.effect,key=g.dataset.eventKey;
 if(!kind||!focus||!Number.isInteger(focus.x)){el.hidden=true;return}
 let xy=null;
 if(renderer&&camera){const pt=new T.Vector3(focus.x-(W-1)/2,.24,focus.y-(H-1)/2).project(camera);xy=[(pt.x+1)*host.clientWidth*.5,(1-pt.y)*host.clientHeight*.5]}
 else if(project2d)xy=project2d.pos(focus.x,focus.y);
 if(!xy)return;el.hidden=false;el.dataset.kind=kind;el.style.left=xy[0]+"px";el.style.top=xy[1]+"px";
 if(key!==lastCue){lastCue=key;el.getAnimations().forEach(a=>a.cancel());if(!matchMedia("(prefers-reduced-motion: reduce)").matches)el.animate([{transform:"scale(.65)",opacity:.6},{transform:"scale(1.18)",opacity:.9},{transform:"scale(1)",opacity:.85}],{duration:480,easing:"ease-out"})}
}
function paintFrame(){draw2d();draw3d();updateCue()}
function animateFrame(){frame=0;for(const [id,m] of motion){if(performance.now()-m.start>=240)motion.delete(id)}paintFrame();if(motion.size)frame=requestAnimationFrame(animateFrame)}
export function render(s,p,cells=[]){
 const units=s?alive(s):[],next=new Map(units.map(u=>[u.id,{x:u.x,y:u.y}])),kind=document.querySelector("#game")?.dataset.effect;
 if(state===s&&["move","combat"].includes(kind)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){for(const [id,pt] of next){const old=lastPositions.get(id);if(old&&(old.x!==pt.x||old.y!==pt.y))motion.set(id,{...old,start:performance.now()})}}
 else if(state!==s||!kind)motion.clear();
 lastPositions=next;state=s;focus=p||null;targets=cells;paintFrame();if(motion.size&&!frame)frame=requestAnimationFrame(animateFrame)
}
export function setBoardTap(fn){tap=fn}
document.querySelector("#arena").addEventListener("click",e=>{if(!tap||!targets.length)return;const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;let p=null;if(renderer&&camera){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/bounds.width*2-1,1-y/bounds.height*2),camera);const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.1),new T.Vector3());if(hit)p={x:Math.round(hit.x+(W-1)/2),y:Math.round(hit.z+(H-1)/2)}}else if(project2d){const [ox,oy]=project2d.pos(0,0),dx=(x-ox)/project2d.scale,dy=(y-oy)/project2d.scale;p={x:Math.round(dy+dx/2),y:Math.round(dy-dx/2)}}if(p&&p.x>=0&&p.x<W&&p.y>=0&&p.y<H)tap(p)});
new ResizeObserver(()=>{paintFrame()}).observe(document.querySelector("#arena"));
(async()=>{try{T=await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");renderer=new T.WebGLRenderer({alpha:true,antialias:false});renderer.setPixelRatio(1);renderer.setClearColor(0x101d29,1);host.append(renderer.domElement);scene=new T.Scene();camera=new T.OrthographicCamera(-15,15,10,-10,.1,100);camera.position.set(19,21,19);camera.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xb8d7ff,0x3a453f,1.8));const sun=new T.DirectionalLight(0xffdfae,1.55);sun.position.set(-6,12,5);scene.add(sun);
 meshBox(W+4,.5,H+4,0x293f39,0,-.42,0);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=(x*37+y*17)%5;meshBox(.97,.18,.97,[0x506d5b,0x617968,0x496356,0x597564,0x536f62][v],x-(W-1)/2,-.02,y-(H-1)/2)}
 for(let i=0;i<19;i++){const x=-9+(i%10)*2,z=i<10?-6.5:6.5;const ht=1.3+(i%4)*.23;meshBox(.3,ht,.32,0x685343,x,ht*.5,z);meshBox(1.2,.82,1.15,0x2e554d,x,ht,z);meshBox(.84,.65,.85,0x43695b,x-.12,ht+.52,z);meshBox(.43,.38,.43,0x638779,x+.08,ht+1,z)}
 for(let i=0;i<5;i++)meshBox(.8,.38+(i%3)*.25,.8,0x7b8b86,-8.6,.15,-2+i);
 // Standing rune stones and glowing crystals sit outside the playable cells.
 for(const [x,z] of [[-8.4,-4.7],[8.4,4.7],[8.4,-4.7],[-8.4,4.7]]){meshBox(.72,1.05,.58,0x687d83,x,.42,z);const crystal=new T.Mesh(new T.OctahedronGeometry(.27),new T.MeshBasicMaterial({color:0xb8dcd1}));crystal.position.set(x,1.13,z);scene.add(crystal);const base=new T.Mesh(new T.RingGeometry(.45,.52,12),new T.MeshBasicMaterial({color:0x9cbcb5,side:T.DoubleSide}));base.rotation.x=-Math.PI/2;base.position.set(x,.12,z);scene.add(base)}
 actors=new T.Group();scene.add(actors);draw3d();canvas.style.visibility="hidden";updateCue();
 }catch(e){renderer=null;host.replaceChildren();console.warn("Three.js unavailable; using the playable fallback.",e)}})();
