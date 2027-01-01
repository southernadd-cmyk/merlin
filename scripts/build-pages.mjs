import {execFileSync} from "node:child_process";
import {mkdir,copyFile,cp,readdir,rm} from "node:fs/promises";
import {spriteMap} from "../approved-sprites.mjs";
import {spellArtFiles} from "../approved-spells.mjs";
const destination="_site";
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
for(const entry of await readdir("." ,{withFileTypes:true}))if(entry.isFile()&&!entry.name.startsWith(".")&&(/\.(html|css|svg|mjs|png|woff2?|ttf)$/i.test(entry.name)||entry.name==="LPC-CREDITS.txt"))await copyFile(entry.name,destination+"/"+entry.name);
await cp("shared",destination+"/shared",{recursive:true});
await cp("fonts",destination+"/fonts",{recursive:true});
await cp("vendor/three-r170",destination+"/vendor/three-r170",{recursive:true});
await copyFile("LICENSE",destination+"/LICENSE");
await copyFile("manifest.json",destination+"/manifest.json");
await copyFile("hub.config.json",destination+"/hub.config.json");
await copyFile("spell-art-manifest.json",destination+"/spell-art-manifest.json");
await copyFile("animation-manifest.json",destination+"/animation-manifest.json");
for(const file of spellArtFiles)await copyFile(file,destination+"/"+file);
for(const file of new Set(Object.values(spriteMap).map(x=>x.atlas)))await copyFile(file,destination+"/"+file);
await import("node:fs/promises").then(fs=>fs.writeFile(destination+"/.nojekyll",""));
// The release currently publishes unstamped runtime URLs. Hash the final staged
// files (never source originals) after all copied assets and credits are present.
const runtime=(await readdir(destination)).filter(name=>!name.startsWith("."));
execFileSync(process.execPath,["scripts/generate-offline-manifest.cjs",destination,"merlin",...runtime],{stdio:"inherit"});
await copyFile("offline-worker.js",destination+"/offline-worker.js");
