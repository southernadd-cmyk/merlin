export function attackStyle(kind,name){
 if(kind==="melee"&&name==="Shadow Wood")return "branch";
 if(kind!=="ranged")return kind;
 return ({"Green Dragon":"green-breath","Red Dragon":"red-breath","Golden Dragon":"golden-breath","Manticore":"spine"})[name]||"ranged";
}
export const breathPalette=Object.freeze({"green-breath":["#326527","#a9dd58","#efffb4"],"red-breath":["#9b281b","#ff8133","#fff0a1"],"golden-breath":["#9b6520","#f8cb42","#fff6c0"]});
export function rangedTravel(t){return Math.max(0,Math.min(1,(t-.12)/.36))}
export function branchReach(progress){const t=Math.max(0,Math.min(1,progress));return t<.15?0:t<.36?(t-.15)/.21:t<.52?1:Math.max(0,(.85-t)/.33)}
// Shared overlay for both Canvas and Three.js. Presentation only.
export function paintAttack(ctx,kind,from,to,progress,size){
 const t=Math.max(0,Math.min(1,progress)),dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 if((kind==="ranged"||kind==="spine")&&t>=.12&&t<.58){const p=rangedTravel(t),x=from[0]+dx*p,y=from[1]+dy*p;ctx.strokeStyle="#2b1c12";ctx.lineWidth=Math.max(3,size*.12);ctx.beginPath();ctx.moveTo(x-ux*size*.42,y-uy*size*.42);ctx.lineTo(x,y);ctx.stroke();ctx.strokeStyle=kind==="spine"?"#d8b4ed":"#fff0ba";ctx.lineWidth=Math.max(2,size*.065);ctx.stroke();ctx.fillStyle="#fff5d2";ctx.beginPath();ctx.moveTo(x+ux*size*.12,y+uy*size*.12);ctx.lineTo(x-ux*size*.12-uy*size*.09,y-uy*size*.12+ux*size*.09);ctx.lineTo(x-ux*size*.12+uy*size*.09,y-uy*size*.12-ux*size*.09);ctx.closePath();ctx.fill()}
 if(Object.hasOwn(breathPalette,kind)&&t>=.12&&t<.78){const colors=breathPalette[kind],reach=rangedTravel(t),fade=t<.5?1:Math.max(0,(.78-t)/.28);for(let i=0;i<18;i++){const p=reach*i/17,spread=size*(.05+.23*p),wave=Math.sin(i*2.39+t*19)*spread;const x=from[0]+dx*p-uy*wave,y=from[1]+dy*p+ux*wave;ctx.globalAlpha=fade*(.5+.5*i/17);ctx.fillStyle=colors[i%3];ctx.beginPath();ctx.arc(x,y,Math.max(2,size*(.05+.12*p)),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
 if(kind==="branch"){const reach=branchReach(t);if(reach>0){const x=from[0]+dx*reach,y=from[1]+dy*reach;for(const side of [-1,1]){const bx=from[0]+dx*reach*.48-uy*size*.18*side,by=from[1]+dy*reach*.48+ux*size*.18*side;ctx.beginPath();ctx.moveTo(from[0]-uy*size*.09*side,from[1]+ux*size*.09*side);ctx.lineTo(bx,by);ctx.lineTo(x-uy*size*.09*side,y+ux*size*.09*side);ctx.strokeStyle="#241b2d";ctx.lineWidth=Math.max(3,size*.14);ctx.stroke();ctx.strokeStyle="#695274";ctx.lineWidth=Math.max(2,size*.075);ctx.stroke();ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+dx*.14-uy*size*.17*side,by+dy*.14+ux*size*.17*side);ctx.stroke()}}}
 if(kind==="melee"&&t>=.18&&t<.65){const a=Math.atan2(dy,dx),x=to[0]-ux*size*.1,y=to[1]-uy*size*.1;ctx.globalAlpha=Math.min(1,(.65-t)*4);ctx.strokeStyle="#342019";ctx.lineWidth=Math.max(4,size*.16);ctx.beginPath();ctx.arc(x,y,size*.42,a-1.4,a+1.4);ctx.stroke();ctx.strokeStyle="#fff2cc";ctx.lineWidth=Math.max(2,size*.085);ctx.stroke()}
 const impact=kind==="ranged"||kind==="spine"||Object.hasOwn(breathPalette,kind)?.48:.3;if(t>=impact){const p=(t-impact)/(1-impact);ctx.globalAlpha=1-p;for(let i=0;i<7;i++){const a=i*Math.PI*2/7,inner=size*(.13+p*.22),outer=inner+size*.18;ctx.strokeStyle=i%2?"#ffe3a0":"#d9a04a";ctx.lineWidth=Math.max(2,size*.065);ctx.beginPath();ctx.moveTo(to[0]+Math.cos(a)*inner,to[1]+Math.sin(a)*inner);ctx.lineTo(to[0]+Math.cos(a)*outer,to[1]+Math.sin(a)*outer);ctx.stroke()}}
 ctx.restore();
}
