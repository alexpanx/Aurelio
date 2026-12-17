// Empaqueta src/game.js (con Three.js) y lo incrusta en src/template.html → index.html (un único archivo jugable).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = await build({ entryPoints: ['src/game.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
const js = out.outputFiles[0].text;
if (js.includes('</script')) throw new Error('El bundle contiene </script>');
const html = readFileSync('src/template.html', 'utf8').replace('/*GAME*/', () => js);
writeFileSync('index.html', html);
console.log(`index.html generado (${(html.length / 1024).toFixed(0)} KB)`);
