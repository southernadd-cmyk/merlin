import {chromium} from "playwright";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {frameCounts} from "../animation-banks.mjs";
const root=process.env.MERLIN_TEST_SITE||"_site";
const manifest=JSON.parse(await readFile(root+"/animation-manifest.json","utf8"));
const browser=await chromium.launch({headless:true});
const report=[];
try{
 const page=await browser.newPage();
 for(const [name,actions] of Object.entries(manifest.banks))for(const [action,file] of Object.entries(actions)){
  const png=(await readFile(root+"/"+file)).toString("base64");
  const result=await page.evaluate(async({png,count,cell})=>{
   const im=new Image();im.src="data:image/png;base64,"+png;await im.decode();
   const c=document.createElement("canvas");c.width=im.width;c.height=im.height;
   const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);
   const rows=[];
   for(let row=0;row<4;row++){
    const frames=[],seen=new Map();
    for(let col=0;col<count;col++){
     const data=ctx.getImageData(col*cell,row*cell,cell,cell).data;
     let minX=cell,minY=cell,maxX=-1,maxY=-1,opaque=0,transparent=0,white=0;
     for(let i=0;i<data.length;i+=4){
      if(data[i+3]===0)transparent++;
      if(data[i+3]<32)continue;
      const x=(i/4)%cell,y=Math.floor(i/4/cell);
      opaque++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(data[i]>245&&data[i+1]>245&&data[i+2]>245)white++;
     }
     const key=Array.from(data).join(",");
     const duplicateOf=seen.has(key)?seen.get(key):null;if(duplicateOf===null)seen.set(key,col);
     frames.push({col,opaque,transparent,white,bounds:opaque?[minX,minY,maxX,maxY]:null,duplicateOf,issues:[...(!opaque?["empty"]:[]),...(!transparent?["no-transparent-pixels"]:[]),...(white>cell*cell*.5?["possible-white-background"]:[]),...(opaque&&(minX===0||minY===0||maxX===cell-1||maxY===cell-1)?["touches-frame-edge"]:[]),...(duplicateOf!==null?["duplicate-pose"]:[])]});
    }
    const bottoms=frames.filter(f=>f.bounds).map(f=>f.bounds[3]);
    const drift=bottoms.length?Math.max(...bottoms)-Math.min(...bottoms):0;
    rows.push({row,direction:["front","right","back","left"][row],bottomDrift:drift,alignmentReview:drift>12,frames});
   }
   return {width:im.width,height:im.height,rows};
  },{png,count:frameCounts[action],cell:manifest.cell});
  report.push({name,action,file,...result});
 }
}finally{await browser.close()}
const summary={sheets:report.length,frames:0,issues:{},alignmentRows:0};
for(const sheet of report)for(const row of sheet.rows){if(row.alignmentReview)summary.alignmentRows++;for(const f of row.frames){summary.frames++;for(const issue of f.issues)summary.issues[issue]=(summary.issues[issue]||0)+1}}
await mkdir("artifacts",{recursive:true});
await writeFile("artifacts/animation-pixel-audit.json",JSON.stringify({summary,sheets:report},null,2));
console.log(JSON.stringify(summary,null,2));
for(const s of report){const flagged=s.rows.flatMap(r=>r.frames.filter(f=>f.issues.length).map(f=>r.direction+"/"+f.col+": "+f.issues.join(", ")));if(flagged.length)console.log(s.file+": "+flagged.join("; "));}
if(summary.issues.empty)process.exitCode=1;
