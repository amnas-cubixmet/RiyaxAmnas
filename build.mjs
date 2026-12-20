import { existsSync, mkdirSync, readFileSync, copyFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
let html = readFileSync('index.html', 'utf8');
const track = html.match(/data-track="([^"]+)"/)[1];
const withMusic = existsSync(track);
if (withMusic) html = html.replace('data-track=', 'src=');

const files = new Set(['assets/fonts/OFL.txt']);
for (const [, file] of html.matchAll(/(?:src|href)="([^"]+)"/g)) files.add(file);
for (const file of files) {
  if (!statSync(file).size) throw new Error('Empty file: ' + file);
  if (file.endsWith('.js')) new Script(readFileSync(file, 'utf8'), { filename: file });
}

// Only publish referenced assets. Unused originals and local test files stay out.
rmSync('dist', { recursive: true, force: true });
for (const file of files) {
  mkdirSync(dirname('dist/' + file), { recursive: true });
  copyFileSync(file, 'dist/' + file);
}
writeFileSync('dist/index.html', html);
console.log('Built static site with', files.size, 'files plus index.html.');
console.log(withMusic ? 'Soundtrack enabled.' : 'No assets/dhadak.mp3 supplied. Soundtrack disabled.');
