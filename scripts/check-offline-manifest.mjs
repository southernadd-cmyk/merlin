import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const root=process.argv[2]||'_site',hash=b=>createHash('sha256').update(b).digest('hex');
const files=async(dir='')=>(await Promise.all((await readdir(join(root,dir),{withFileTypes:true})).map(async ent=>ent.isDirectory()?files(dir+ent.name+'/'):dir+ent.name))).flat();
const m=JSON.parse(await readFile(join(root,'offline-manifest.json')));
assert.equal(m.schemaVersion,1);assert.equal(m.gameId,'merlin');assert.equal(m.entry,'index.html');
const actual=(await files()).filter(f=>!['.nojekyll','offline-manifest.json','offline-worker.js'].includes(f)).sort();
assert.deepEqual(m.files.map(f=>f.path),actual,'manifest lists every staged runtime file and no extra paths');
for(const f of m.files){const b=await readFile(join(root,f.path));assert.equal(f.bytes,b.length,f.path+' bytes');assert.equal(f.sha256,hash(b),f.path+' hash')}
assert.equal(m.totalBytes,m.files.reduce((sum,f)=>sum+f.bytes,0));assert.equal(m.version,hash(JSON.stringify(m.files)));
assert.ok(actual.includes('hub.config.json'));assert.ok(actual.includes('vendor/three-r170/LICENSE'));assert.equal(m.files.find(f=>f.path==='vendor/three-r170/LICENSE').sha256,'4c40a1ef62450b857c3b2aaf294936304cd552d965fbcd9d32d4c5bcf4ba4454');
assert.equal(m.files.find(f=>f.path==='vendor/three-r170/three.module.min.js').sha256,'08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7','exact official Three r170 distribution');
assert.match(await readFile(join(root,'scene.mjs'),'utf8'),/import\("\.\/vendor\/three-r170\/three\.module\.min\.js"\)/);
const animations=JSON.parse(await readFile(join(root,'animation-manifest.json')));for(const bank of Object.values(animations.banks))for(const path of Object.values(bank))assert.ok(actual.includes(path),path+' animation present');
console.log('Verified exact staged Merlin package:',actual.length,m.totalBytes,m.version);
