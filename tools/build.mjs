// 打成一个可以直接双击打开的 HTML：node tools/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url), rd = f => readFileSync(new URL(f, root), 'utf8');
const js = (await build({ entryPoints: [new URL('js/main.js', root).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', write: false })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let html = rd('index.html'); const swap = (a, b) => { if (!html.includes(a)) throw new Error('index.html 里找不到 ' + a); html = html.replace(a, () => b); };
swap('<link rel="stylesheet" href="css/style.css">', `<style>${rd('css/style.css')}</style>`); swap(html.match(/<script type="module">[\s\S]*?<\/script>/)?.[0] ?? '没有启动脚本', `<script>${js}</script>`);
mkdirSync(new URL('dist/', root), { recursive: true }); writeFileSync(new URL('dist/补星记.html', root), html); console.log('dist/补星记.html', (html.length / 1024 | 0) + ' KB');
