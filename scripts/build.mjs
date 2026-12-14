import {execFileSync} from 'node:child_process';
import {mkdirSync,copyFileSync,rmSync} from 'node:fs';
const tsc=process.platform==='win32'?'tsc.cmd':'tsc';
for(const [format,mode] of [['esm','ES2022'],['cjs','commonjs']]) {
  const args=['src/engine.ts','--target','ES2022','--module',mode,'--strict','--outDir',`.build/${format}`];
  if(format==='esm')args.push('--declaration');
  execFileSync(tsc,args,{stdio:'inherit',shell:process.platform==='win32'});
}
mkdirSync('dist',{recursive:true});
copyFileSync('.build/esm/engine.js','dist/engine.mjs');
copyFileSync('.build/esm/engine.d.ts','dist/engine.d.ts');
copyFileSync('.build/cjs/engine.js','dist/engine.cjs');
rmSync('.build',{recursive:true,force:true});
