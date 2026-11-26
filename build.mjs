import { context } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
const build = await context({entryPoints:['src/main.ts'],bundle:true,platform:'node',format:'cjs',target:'es2022',external:['obsidian','electron'],outfile:'main.js',plugins:[{name:'styles',setup(b){b.onEnd(async result=>{if(!result.errors.length) await writeFile('styles.css',(await readFile('node_modules/@xterm/xterm/css/xterm.css','utf8'))+'\n'+(await readFile('src/panel.css','utf8')));});}}]});
if(process.argv.includes('--watch')) await build.watch(); else {try { await build.rebuild(); } finally { await build.dispose(); }}
