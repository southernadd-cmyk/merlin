import {paintSpellArt} from "./approved-spells.mjs";
// Presentation only: spell shapes do not affect gameplay.
export function spellStyle(name){
 switch(name){
 case "Magic Bolt":return {kind:"bolt",color:"#fff0a0"};
 case "Lightning":return {kind:"lightning",color:"#d5f4ff"};
 case "Dark Power":case "Vengeance":return {kind:"dark",color:"#d1a2ff"};
 case "Justice":case "Decree":return {kind:"law",color:"#ffe69b"};
 case "Magic Fire":return {kind:"fire",color:"#ffb64b"};
 case "Disbelieve":return {kind:"dispel",color:"#c2f3e8"};
 case "Raise Dead":return {kind:"raise",color:"#9ef5b2"};
 case "Subversion":return {kind:"dispel",color:"#eca6ff"};
 default:return {kind:"aura",color:"#e7ccff"};
 }
}
export function paintSpell(ctx,spell,from,to,t,size){
 const {kind,color}=spellStyle(spell),p=Math.min(1,Math.max(0,t)),a=1-p*.85,x=from[0]+(to[0]-from[0])*Math.min(1,p*2),y=from[1]+(to[1]-from[1])*Math.min(1,p*2);
 ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Math.max(2,size*.08);
 const ring=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,Math.max(1,r),0,Math.PI*2);ctx.stroke()};
 if(kind==="bolt"){ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.arc(x,y,size*.15,0,Math.PI*2);ctx.fill()}
 else if(kind==="lightning"){ctx.beginPath();ctx.moveTo(...from);for(let i=1;i<8;i++){let k=i/8;ctx.lineTo(from[0]+(to[0]-from[0])*k+Math.sin(i*8)*size*.18,from[1]+(to[1]-from[1])*k+Math.cos(i*8)*size*.18)}ctx.lineTo(...to);ctx.stroke()}
 else if(kind==="dark"){ctx.fillStyle="#38204f";ctx.beginPath();ctx.arc(...to,size*(.15+.48*p),0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ring(...to,size*(.2+.45*p));for(let i=0;i<6;i++){const a=i*Math.PI/3+p*3;ring(to[0]+Math.cos(a)*size*.32,to[1]+Math.sin(a)*size*.32,size*.075)}}
 else if(kind==="law"){ctx.beginPath();ctx.moveTo(to[0]-size*.2,to[1]-size*.55);ctx.lineTo(...to);ctx.lineTo(to[0]+size*.2,to[1]-size*.55);ctx.stroke();ring(...to,size*(.15+.5*p))}
 else if(kind==="fire"){for(let i=0;i<5;i++){let x=to[0]+(i-2)*size*.12,y=to[1]+size*.2;ctx.beginPath();ctx.moveTo(x-size*.09,y);ctx.lineTo(x+Math.sin(i+p*5)*size*.09,y-size*(.25+.2*p));ctx.lineTo(x+size*.09,y);ctx.closePath();ctx.fill()}}
 else {ring(...to,size*(.15+.48*p));for(let i=0;i<8;i++){const q=i*Math.PI/4+p*2;let d=size*(kind==="raise"?.22:.1+.44*p);ctx.beginPath();ctx.arc(to[0]+Math.cos(q)*d,to[1]+Math.sin(q)*d-(kind==="raise"?p*size*.3:0),size*.045,0,Math.PI*2);ctx.fill()}}
 // Approved icon travels with bolts or appears at the impact/casting point.
 const travel=kind==="bolt"||kind==="lightning",px=travel?x:to[0],py=travel?y:to[1];
 const scale=size*(.48+.38*Math.sin(Math.PI*p));ctx.globalAlpha=Math.sin(Math.PI*p)*.9;
 paintSpellArt(ctx,spell,px-scale/2,py-scale/2,scale);
 ctx.restore();
}
