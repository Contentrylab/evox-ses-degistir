// Eklentiyi derler: dist/ses-degistir/ (evoX'a kurulacak klasör) + dist/ses-degistir-<sürüm>.zip
//   npm install && npm run build
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { parsePluginManifest } from '@evoxapp/plugin-sdk';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(dist, 'ses-degistir');

const manifest = parsePluginManifest(JSON.parse(readFileSync(join(root, 'src', 'manifest.json'), 'utf8')));
const runtimeSrc = readFileSync(join(root, 'src', 'runtime.mjs'), 'utf8');
if (!runtimeSrc.includes(`sdkVersion: '${manifest.sdkVersion}'`)) throw new Error('runtime.mjs içindeki sdkVersion manifest ile aynı değil.');

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(out, 'bin'), { recursive: true });

// 1) Windows ses yardımcısı (.NET Framework 4, her Windows 10/11'de hazır)
const csc = join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
if (!existsSync(csc)) throw new Error(`csc.exe bulunamadı: ${csc}`);
execFileSync(csc, ['-nologo', '-optimize+', '-target:exe', '-codepage:65001',
  `-out:${join(out, 'bin', 'ses-cihazi.exe')}`, join(root, 'yardimci', 'ses-cihazi.cs')], { stdio: 'inherit' });

// 2) runtime + SDK tek dosyada (node_modules gerekmez)
await build({
  entryPoints: [join(root, 'src', 'runtime.mjs')],
  outfile: join(out, 'runtime.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  legalComments: 'eof',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});

// 3) manifest + ikon
writeFileSync(join(out, 'manifest.json'), JSON.stringify(JSON.parse(readFileSync(join(root, 'src', 'manifest.json'), 'utf8')), null, 2) + '\n');
cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));
cpSync(join(root, 'plugin-ek'), out, { recursive: true });

// 4) zip (Windows'taki bsdtar)
const zip = join(dist, `ses-degistir-${manifest.version}.zip`);
execFileSync(join(process.env.WINDIR || 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', dist, 'ses-degistir'], { stdio: 'inherit' });
console.log(`Hazır:\n  ${out}\n  ${zip}`);
