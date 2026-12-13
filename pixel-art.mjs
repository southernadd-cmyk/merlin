import {wizardBase} from "./lpc-wizards.mjs";
// Original hand-authored pixel silhouettes. No external artwork or image dependencies.
export const creatureNames=["King Cobra","Dire Wolf","Goblin","Crocodile","Faun","Lion","Elf","Orc","Bear","Gorilla","Ogre","Hydra","Giant Rat","Giant","Horse","Unicorn","Centaur","Pegasus","Gryphon","Manticore","Bat","Green Dragon","Red Dragon","Golden Dragon","Harpy","Eagle","Vampire","Ghost","Spectre","Wraith","Skeleton","Zombie"];
const ink="#18201e",bone="#e4dbb7",gold="#efc66d";
const palettes={
"King Cobra":["#668c45","#a8c474","#cfaf72"],"Dire Wolf":["#777d8d","#b1b7bb","#ddd3b6"],Goblin:["#698c44","#a2b862","#ad8454"],Crocodile:["#46694d","#73965f","#c2bc7d"],Faun:["#956d43","#c29265","#e9bb8a"],Lion:["#ad7e3b","#e2b456","#8d532d"],Elf:["#517c54","#8cb578","#e9bf8e"],Orc:["#54714c","#8aa367","#d4bb90"],Bear:["#694a3c","#9e7858","#d4b38a"],Gorilla:["#444d58","#697684","#a7a199"],Ogre:["#82764c","#b7a16a","#d3bd8f"],Hydra:["#427e67","#79b99a","#d9bb67"],"Giant Rat":["#79717a","#b1a3a1","#daac98"],Giant:["#71554a","#ad836c","#e2b897"],Horse:["#936340","#cf9565","#f2cca0"],Unicorn:["#b6c8d1","#f2e9d5","#ebc77b"],Centaur:["#885b40","#c59667","#e3b485"],Pegasus:["#a0b7c3","#e5e5df","#f6e8b9"],Gryphon:["#ac813d","#e0b567","#efe3b6"],Manticore:["#934d4a","#c87d51","#e9ac68"],Bat:["#514363","#82749a","#c19eab"],"Green Dragon":["#356d51","#69b477","#d0cd77"],"Red Dragon":["#953d3e","#d97251","#f5bb65"],"Golden Dragon":["#9c7831","#e3b844","#ffed9a"],Harpy:["#78668b","#aa98b5","#ecc29f"],Eagle:["#805b3e","#c29556","#f6e2a5"],Vampire:["#5a354c","#8c4b69","#e7d5c7"],Ghost:["#799eab","#b8e1df","#edfff5"],Spectre:["#547e88","#8ac2bf","#dcf8e5"],Wraith:["#514d70","#8a83a7","#c8c8ed"],Skeleton:["#9a967b","#e1d8b6","#fff0d0"],Zombie:["#637b63","#a0ab81","#cab898"]};
const wizardStyles=[
["#476c9a","#b3cfe9","#e5dfc9","point","beard"],["#813e65","#d597c4","#382c3d","crown","hair"],["#427f85","#9cddd6","#d0b87e","veil","hair"],["#865c37","#e7b96f","#453c30","hood","beard"],["#473953","#a28bb9","#c6c1ba","hood","beard"],["#966a37","#ead391","#e5dfc9","turban","beard"],["#9a4844","#e5a773","#382a30","crown","hair"],["#5b6e39","#cfda8c","#69433c","veil","hair"]
];
export function paintCreature(ctx,name){
 const [dark,light,accent]=palettes[name]||palettes.Horse;
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const shape=(x,y,w,h,c)=>{r(x+1,y,w-2,h,ink);r(x,y+1,w,h-2,ink);r(x+1,y+1,w-2,h-2,c)};
 const eye=(x,y)=>{r(x,y,2,2,ink);r(x,y,1,1,gold)};
 const feet=(xs,y=24)=>xs.forEach(x=>{r(x,y,3,5,ink);r(x,y,2,4,dark);r(x,y+4,4,1,accent)});
 const beast=(body=[5,15,19,11],head=[19,10,9,11])=>{shape(...body,dark);r(body[0]+2,body[1]+1,body[2]-5,3,light);shape(...head,light);eye(head[0]+head[2]-3,head[1]+3);feet([body[0]+2,body[0]+body[2]-5]);};
 const humanoid=(wide=12)=>{shape(16-wide/2,13,wide,12,dark);r(12,14,8,3,light);shape(11,5,10,9,accent);eye(13,8);eye(18,8);feet([11,18]);r(7,14,4,10,dark);r(21,14,4,10,dark)};
 const wings=(color=dark)=>{for(let i=0;i<5;i++){r(2+i*2,5+i*2,4,13-i,color);r(26-i*2,5+i*2,4,13-i,color)}r(3,6,3,4,light);r(26,6,3,4,light)};
 const sword=()=>{r(26,8,2,14,bone);r(23,20,7,2,gold);r(26,22,2,4,ink)};
 switch(name){
 case "King Cobra":shape(4,23,24,6,dark);shape(9,19,15,6,light);r(19,12,5,12,dark);shape(12,4,16,12,light);r(18,3,6,14,dark);eye(23,7);r(25,11,5,1,"#d87875");break;
 case "Dire Wolf":beast();r(20,5,3,7,dark);r(25,6,3,6,dark);r(25,16,6,5,light);r(1,10,4,10,dark);r(2,10,3,3,light);break;
 case "Goblin":humanoid(10);r(6,6,6,3,light);r(20,6,6,3,light);r(14,12,4,2,ink);r(25,18,3,8,accent);break;
 case "Crocodile":shape(2,19,25,8,dark);shape(20,17,11,6,light);r(20,21,11,1,ink);for(let i=4;i<20;i+=4)r(i,16,3,4,light);r(0,23,7,3,light);feet([8,20]);eye(24,18);break;
 case "Faun":humanoid(10);r(10,2,3,6,bone);r(20,2,3,6,bone);r(10,23,4,6,dark);r(18,23,4,6,dark);r(25,11,2,17,accent);break;
 case "Lion":beast([5,15,19,10],[20,10,9,11]);shape(14,8,12,16,accent);shape(21,12,8,8,light);eye(26,14);r(1,9,3,13,dark);r(0,8,4,4,accent);break;
 case "Elf":humanoid(10);r(8,7,5,2,accent);r(20,7,5,2,accent);r(10,3,12,4,light);r(25,7,2,18,gold);r(27,9,2,14,accent);r(24,8,1,16,bone);break;
 case "Orc":humanoid(14);r(10,11,3,3,bone);r(20,11,3,3,bone);r(8,5,16,3,dark);sword();break;
 case "Bear":beast([3,12,22,15],[20,10,10,12]);shape(19,6,4,5,dark);shape(26,7,4,5,dark);r(26,17,5,4,accent);break;
 case "Gorilla":humanoid(18);shape(3,12,7,15,dark);shape(23,12,7,15,dark);r(12,15,8,6,light);r(13,10,7,3,ink);break;
 case "Ogre":humanoid(18);shape(2,12,7,12,accent);r(26,7,4,20,dark);shape(24,3,7,10,light);r(10,11,3,4,bone);break;
 case "Hydra":shape(6,18,20,9,dark);for(const [x,y] of [[4,5],[13,2],[22,6]]){r(x+2,y+6,4,16,dark);shape(x,y,8,7,light);eye(x+5,y+2)}feet([9,21]);break;
 case "Giant Rat":beast([6,19,18,8],[21,15,8,8]);shape(21,10,5,6,accent);r(0,22,7,2,accent);r(0,18,2,5,accent);r(28,22,3,1,bone);break;
 case "Giant":humanoid(18);r(9,1,14,5,dark);r(9,3,3,5,light);r(24,4,6,20,accent);r(22,3,10,7,dark);r(11,22,4,7,light);break;
 case "Horse":beast([4,14,20,11],[20,7,8,15]);r(21,4,3,6,dark);r(26,4,2,5,dark);r(17,8,5,13,ink);r(1,13,3,12,ink);break;
 case "Unicorn":beast([4,14,20,11],[20,7,8,15]);r(25,1,2,8,gold);r(27,0,1,3,bone);r(17,6,5,15,accent);r(1,11,4,13,light);break;
 case "Centaur":beast([4,17,22,9],[18,13,8,8]);shape(16,7,10,13,dark);shape(17,1,8,8,accent);eye(22,4);r(27,3,2,17,gold);r(29,6,2,11,light);break;
 case "Pegasus":wings(light);beast([4,15,20,10],[20,8,8,13]);r(21,4,3,7,dark);r(26,5,2,6,dark);break;
 case "Gryphon":wings();beast([5,16,19,10],[20,8,9,12]);r(21,7,7,9,bone);r(27,13,5,4,gold);eye(25,10);r(2,13,3,10,dark);break;
 case "Manticore":wings(dark);beast([4,16,20,10],[20,9,9,12]);r(1,9,4,14,accent);r(2,7,8,4,accent);r(8,5,3,7,ink);r(21,11,6,3,accent);break;
 case "Bat":wings();shape(12,12,9,12,dark);r(12,6,3,8,light);r(19,6,3,8,light);eye(14,13);eye(19,13);r(15,19,2,3,bone);break;
 case "Green Dragon":case "Red Dragon":case "Golden Dragon":wings();shape(7,17,18,10,dark);r(9,20,12,4,accent);shape(20,8,10,12,light);eye(26,11);r(20,4,3,6,accent);r(26,3,3,7,accent);r(1,20,8,4,dark);r(1,16,3,7,light);feet([11,22]);if(name==="Red Dragon")r(28,15,4,4,"#ef8a42");if(name==="Golden Dragon")r(10,7,8,3,gold);break;
 case "Harpy":wings();shape(12,13,9,12,dark);shape(12,5,9,9,accent);r(9,4,4,11,light);r(20,4,4,11,light);eye(18,8);feet([12,19]);break;
 case "Eagle":wings();shape(11,14,13,11,dark);shape(19,8,9,10,accent);r(26,12,6,3,gold);eye(23,10);feet([13,20]);break;
 case "Vampire":wings(dark);humanoid(10);r(8,12,5,14,light);r(20,12,5,14,light);r(12,4,10,3,ink);r(13,11,2,3,bone);r(19,11,2,3,bone);break;
 case "Ghost":case "Spectre":case "Wraith":shape(8,4,17,20,dark);r(10,6,13,17,light);shape(12,8,10,8,accent);eye(14,11);eye(19,11);for(let i=0;i<4;i++)r(8+i*5,22,3,6-i%2*3,light);if(name==="Spectre")r(3,11,6,4,accent);if(name==="Wraith"){r(8,3,17,6,ink);sword()}break;
 case "Skeleton":shape(11,4,11,10,light);eye(13,8);eye(19,8);r(14,13,5,3,ink);r(15,15,3,10,bone);for(let i=15;i<23;i+=3)r(10,i,13,2,light);r(8,14,2,10,light);r(23,14,2,10,light);feet([11,18]);sword();break;
 case "Zombie":humanoid(12);r(11,4,11,4,dark);r(5,14,10,4,light);r(21,13,10,4,light);r(12,19,4,4,accent);break;
 default:beast();
 }
}
export function paintWizard(ctx,u){
 const [dark,light,hair,hat,face]=wizardStyles[u.owner%8]||wizardStyles[0];
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const base=wizardBase(ctx,u.owner);
 r(9,13,14,15,ink);r(11,14,10,13,dark);r(8,17,5,11,dark);r(20,17,5,11,dark);r(14,15,3,12,light);r(10,26,13,2,light);if(!base){r(12,6,9,9,["#dfb48a","#70452e","#b58b53","#996238","#efbc98","#70452e","#efbc98","#996238"][u.owner%8]||"#dfb48a");r(14,9,2,2,ink);r(19,9,2,2,ink)}r(9,6,2,8,hair);r(21,6,2,8,hair);if(face==="beard"){r(13,12,8,4,hair);r(15,16,4,4,hair)}else r(10,8,2,13,hair);
 if(hat==="point"){r(7,7,19,3,dark);r(12,4,12,4,dark);r(15,1,7,4,dark);r(10,7,15,1,light)}
 if(hat==="crown"){r(11,4,12,3,gold);r(11,1,3,5,gold);r(16,0,3,6,gold);r(21,1,2,5,gold);r(17,4,2,2,light)}
 if(hat==="hood"||hat==="veil"){r(9,4,15,4,dark);r(8,8,4,10,dark);r(21,7,4,12,dark);r(10,3,12,2,light)}
 if(hat==="turban"){r(10,3,13,5,light);r(13,1,8,4,dark);r(17,3,3,3,gold)}
 r(26,7,2,21,"#b78b57");r(24,4,6,6,light);r(26,5,2,2,"#fff4cf");
 const e=u.equipment||{};if(e.armour){r(11,16,10,8,"#b3c0c7");r(11,16,10,2,"#e9e4c6")}if(e.weapon){r(4,9,2,e.weapon==="Magic Sword"?16:9,bone);r(2,17,6,2,gold)}if(e.bow){r(2,9,2,15,gold);r(4,10,2,12,bone)}if(e.wings){r(2,11,6,13,"#e9e8c8");r(25,12,6,13,"#e9e8c8")}if(e.shadow){ctx.globalCompositeOperation="source-atop";r(0,0,32,32,"#a795d066");ctx.globalCompositeOperation="source-over"}
}
