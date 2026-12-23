import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, buildAssets } from './build';
import { decodePng, encodePng } from './lib/png';

const check = process.argv.includes('--check');
const { outputs } = buildAssets();
const stale: string[] = [];

for (const output of outputs) {
  const target = join(ROOT, output.path);
  if (check) {
    if (!existsSync(target)) {
      stale.push(`${output.path} (tidak ada)`);
    } else if (output.kind === 'text') {
      if (readFileSync(target, 'utf8') !== output.text) stale.push(output.path);
    } else {
      const disk = decodePng(readFileSync(target));
      const same =
        disk.width === output.width &&
        disk.height === output.height &&
        Buffer.compare(Buffer.from(disk.rgba), Buffer.from(output.rgba)) === 0;
      if (!same) stale.push(output.path);
    }
    continue;
  }
  mkdirSync(dirname(target), { recursive: true });
  if (output.kind === 'text') writeFileSync(target, output.text);
  else writeFileSync(target, encodePng(output.width, output.height, output.rgba));
  console.log(`ditulis: ${output.path}`);
}

if (check) {
  if (stale.length > 0) {
    console.error(`Aset kedaluwarsa, jalankan "npm run assets":\n- ${stale.join('\n- ')}`);
    process.exit(1);
  }
  console.log('Semua aset sinkron dengan generator.');
}
