// Une src/core.js, sim.js, render.js y ui.js, los empaqueta con Three.js y los incrusta en src/template.html → index.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const files = ['core.js', 'wolf_data.js', 'wolf.js', 'sim.js', 'render.js', 'ui.js'];
const contents = files.map(f => readFileSync('src/' + f, 'utf8')).join('\n');
const out = await build({ stdin: { contents, resolveDir: 'src', loader: 'js', sourcefile: 'game.js' }, bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, logLevel: 'warning' });
const js = out.outputFiles[0].text;
if (js.includes('</script')) throw new Error('El bundle contiene </script>');
const html = readFileSync('src/template.html', 'utf8').replace('/*GAME*/', () => js);
writeFileSync('index.html', html);
console.log(`index.html generado (${(html.length / 1024).toFixed(0)} KB)`);
