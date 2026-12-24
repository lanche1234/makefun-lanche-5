// Kitefall Coast hand-in program (Node 22, standard library only).
// Copies the playable game and its screenshots from this repository to the output
// directory, then writes the dossier the judge reads with the kit's own library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repository = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: text_max_bytes shapes the dossier; the rest refuse exactly what
// the gate would refuse (screenshots over 4 or over 256 KiB, game/ over 993 entries
// or 48 MiB, a path under game/ over 1,000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const source = join(repository, name);
  if (!existsSync(source)) return;
  cpSync(source, join(output, name), { recursive: true });
}

mkdirSync(output, { recursive: true });
copyTree('game');
copyTree('screenshots');

if (!existsSync(join(output, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing beside main.ts; nothing was handed in.');
  process.exitCode = 1;
} else {
  try {
    const dossier = buildDossier(output, caps);
    writeFileSync(join(output, 'dossier.json'), dossier);
    console.log(`Kitefall Coast: dossier.json written (${dossier.byteLength} bytes).`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
  }
}
