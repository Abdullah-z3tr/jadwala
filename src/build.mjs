/* npm run build  ->  ../site/index.html, one file with everything inside. SITE_URL=https://... changes the address in the share picture. */
import { build } from 'esbuild'; import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
mkdirSync('.tmp', { recursive: true });
execFileSync(process.execPath, ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'style.css', '-o', '.tmp/style.css'], { stdio: ['ignore', 'ignore', 'inherit'] });
const out = async (entry, o) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, charset: 'utf8', legalComments: 'none', target: ['chrome111', 'safari16.4', 'firefox121'], ...o })).outputFiles[0].text;
const css = await out('.tmp/style.css', { loader: { '.woff2': 'dataurl' }, external: ['img/*'] });
const js = await out('app.jsx', { jsx: 'automatic', format: 'iife', define: { 'process.env.NODE_ENV': '"production"' } });
const sar = readFileSync('../samples/thread.html', 'utf8').match(/<symbol id="sar"[\s\S]*?<\/symbol>/)[0], url = process.env.SITE_URL || 'https://jadwala-sage.vercel.app';
const html = readFileSync('index.html', 'utf8').replace('/*CSS*/', () => css.trim()).replace('/*SAR*/', () => sar).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script').trim())
  .replace('<!--OG-->\n', url ? `<meta property="og:url" content="${url}/">\n<meta property="og:image" content="${url}/icons/share.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n` : '');
writeFileSync('../site/index.html', html); rmSync('.tmp', { recursive: true });
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB, css ${(css.length / 1024).toFixed(0)}, js ${(js.length / 1024).toFixed(0)}`);
