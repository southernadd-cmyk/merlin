import {battle,aggregate} from "./tournament-lib.mjs";
import {mkdirSync,writeFileSync} from "node:fs";
const seeds=Number(process.argv[2]||20);if(!Number.isInteger(seeds)||seeds<1||seeds>1000)throw Error("Seed count must be 1–1000");
const rows=[];for(const isolated of [false,true])for(let level=1;level<=8;level++)for(let seed=1;seed<=seeds;seed++)rows.push(battle({level,seed,count:4,isolated}));
const report={seeds,normal:aggregate(rows.filter(r=>!r.isolated)),controlled:aggregate(rows.filter(r=>r.isolated)),rows};
mkdirSync("artifacts",{recursive:true});writeFileSync("artifacts/ai-tournament.json",JSON.stringify(report,null,2));console.log(JSON.stringify({normal:report.normal,controlled:report.controlled},null,2));
