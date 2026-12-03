// main.ts — the entrypoint for this game entry. It hands the game in: it
// copies this repository's game/ and screenshots/ into the output directory
// and writes /output/dossier.json with buildDossier from the vendored
// make.fun library (vendor/makefun-game.ts). Node 22, standard library only.
//
// The game itself is plain static files under game/ (game/index.html plus
// its scripts), served offline by any static HTTP server. This program never
// deletes the output directory itself: it only clears the entries inside it,
// then copies the two folders in and writes the dossier.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
// in all, or a path under game/ over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearInside(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function main() {
  // Preflight: the game page and its screenshots must be in the repository
  // before anything is copied, so a half-built entry fails loudly here.
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    throw new Error('main.ts: game/index.html is missing');
  }
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter(
    (n) => !n.startsWith('.'),
  );
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(
      `main.ts: screenshots/ holds ${shots.length} images, need 3 or 4`,
    );
  }
  mkdirSync(outDir, { recursive: true });
  clearInside(outDir);
  mkdirSync(join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), {
    recursive: true,
  });
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
}

main();
