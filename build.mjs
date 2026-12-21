import { mkdirSync, readFileSync, copyFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const html = readFileSync('index.html', 'utf8');

const files = new Set(['assets/fonts/OFL.txt', 'assets/dhadak-soft.mp3']);
for (const [, file] of html.matchAll(/(?:src|srcset|href)="([^"]+)"/g)) files.add(file);
for (const file of files) {
  if (!statSync(file).size) throw new Error('Empty file: ' + file);
  if (file.endsWith('.js')) new Script(readFileSync(file, 'utf8'), { filename: file });
  if (file.endsWith('.css')) {
    const css = readFileSync(file, 'utf8');
    for (const [, path] of css.matchAll(/url\(["']?([^)"']+)["']?\)/g)) files.add(path);
  }
}

rmSync('dist', { recursive: true, force: true });
for (const file of files) {
  mkdirSync(dirname('dist/' + file), { recursive: true });
  copyFileSync(file, 'dist/' + file);
}
writeFileSync('dist/index.html', html);
console.log('Built static site with', files.size, 'files plus index.html.');
