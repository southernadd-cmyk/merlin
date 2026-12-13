// Shared overlay for both Canvas and Three.js. Presentation only.
export function paintAttack(ctx,kind,from,to,progress,size){
 const t=Math.max(0,Math.min(1,progress)),dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 if(kind==="ranged"&&t<.58){const p=Math.min(1,t/.48),x=from[0]+dx*p,y=from[1]+dy*p;ctx.strokeStyle="#2b1c12";ctx.lineWidth=Math.max(3,size*.12);ctx.beginPath();ctx.moveTo(x-ux*size*.42,y-uy*size*.42);ctx.lineTo(x,y);ctx.stroke();ctx.strokeStyle="#fff0ba";ctx.lineWidth=Math.max(2,size*.065);ctx.stroke();ctx.fillStyle="#fff5d2";ctx.beginPath();ctx.moveTo(x+ux*size*.12,y+uy*size*.12);ctx.lineTo(x-ux*size*.12-uy*size*.09,y-uy*size*.12+ux*size*.09);ctx.lineTo(x-ux*size*.12+uy*size*.09,y-uy*size*.12-ux*size*.09);ctx.closePath();ctx.fill()}
 if(kind==="melee"&&t>=.18&&t<.65){const a=Math.atan2(dy,dx),x=to[0]-ux*size*.1,y=to[1]-uy*size*.1;ctx.globalAlpha=Math.min(1,(.65-t)*4);ctx.strokeStyle="#342019";ctx.lineWidth=Math.max(4,size*.16);ctx.beginPath();ctx.arc(x,y,size*.42,a-1.4,a+1.4);ctx.stroke();ctx.strokeStyle="#fff2cc";ctx.lineWidth=Math.max(2,size*.085);ctx.stroke()}
 const impact=kind==="ranged"?.45:.3;if(t>=impact){const p=(t-impact)/(1-impact);ctx.globalAlpha=1-p;for(let i=0;i<7;i++){const a=i*Math.PI*2/7,inner=size*(.13+p*.22),outer=inner+size*.18;ctx.strokeStyle=i%2?"#ffe3a0":"#d9a04a";ctx.lineWidth=Math.max(2,size*.065);ctx.beginPath();ctx.moveTo(to[0]+Math.cos(a)*inner,to[1]+Math.sin(a)*inner);ctx.lineTo(to[0]+Math.cos(a)*outer,to[1]+Math.sin(a)*outer);ctx.stroke()}}
 ctx.restore();
}
